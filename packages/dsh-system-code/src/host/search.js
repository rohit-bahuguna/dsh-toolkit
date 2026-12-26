import { readFile, stat } from 'node:fs/promises'
import { API_METHODS, LIMITS } from '../shared/protocol.js'
import { revisionOf } from '../shared/revisions.js'
import { detectEol, normalizeEol } from '../shared/text.js'
import { ApiError, badRequest, conflict, readJsonBody, validationFailed } from './wire.js'
import { resolveWorkspaceGuard } from './workspace.js'
import { walkFiles } from './walk.js'
import { atomicWrite, assertNotGitPath, decodeTextBytes, encodeForSave, explainFileError } from './files.js'

const PREVIEW_LENGTH = 300

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function globToRegExp(raw) {
  let pattern = raw.replace(/\\/g, '/')
  if (!pattern.includes('/')) pattern = '**/' + pattern
  let expression = '^'
  for (let index = 0; index < pattern.length; index += 1) {
    const character = pattern[index]
    if (character === '*') {
      if (pattern[index + 1] === '*') {
        if (pattern[index + 2] === '/') {
          expression += '(?:.*/)?'
          index += 2
        } else {
          expression += '.*'
          index += 1
        }
      } else {
        expression += '[^/]*'
      }
    } else if (character === '?') {
      expression += '[^/]'
    } else {
      expression += escapeRegExp(character)
    }
  }
  expression += '$'
  return new RegExp(expression, 'i')
}

function compileGlobList(value) {
  if (value === undefined) return []
  if (typeof value !== 'string') throw badRequest('Include and exclude filters must be text.')
  return value
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map(globToRegExp)
}

function compileQuery(body) {
  if (typeof body.query !== 'string' || body.query.length === 0) {
    throw validationFailed('Enter a search query.')
  }
  if (body.query.length > LIMITS.SEARCH_QUERY_LENGTH) {
    throw validationFailed('The search query is too long.')
  }
  const caseSensitive = body.caseSensitive === true
  const wholeWord = body.wholeWord === true
  const useRegex = body.regex === true
  const flags = 'g' + (caseSensitive ? '' : 'i')
  let source
  if (useRegex) {
    source = wholeWord ? '(?:' + body.query + ')' : body.query
    if (wholeWord) source = '\\b' + source + '\\b'
    try {
      new RegExp(source, flags)
    } catch {
      throw validationFailed('The search pattern is not a valid regular expression.')
    }
  } else {
    const escaped = escapeRegExp(body.query)
    source = wholeWord ? '\\b' + escaped + '\\b' : escaped
  }
  const regex = new RegExp(source, flags)
  const probe = new RegExp(source, flags.replace('g', ''))
  if (probe.test('')) {
    throw validationFailed('The search pattern must not match empty text.')
  }
  return {
    regex,
    flags,
    useRegex,
    includes: compileGlobList(body.include),
    excludes: compileGlobList(body.exclude)
  }
}

function pathMatches(relative, includes, excludes) {
  if (includes.length > 0 && !includes.some((pattern) => pattern.test(relative))) return false
  if (excludes.some((pattern) => pattern.test(relative))) return false
  return true
}

function previewLine(line, index) {
  if (line.length <= PREVIEW_LENGTH) return line
  const start = Math.max(0, Math.min(index - 80, line.length - PREVIEW_LENGTH))
  const end = Math.min(line.length, start + PREVIEW_LENGTH)
  return (start > 0 ? '...' : '') + line.slice(start, end) + (end < line.length ? '...' : '')
}

function findInText(text, compiled, relativePath, state) {
  const lines = normalizeEol(text).split('\n')
  const matches = []
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex]
    if (line.length > LIMITS.SEARCH_LINE_LENGTH) continue
    compiled.regex.lastIndex = 0
    let match
    while ((match = compiled.regex.exec(line)) !== null) {
      if (match[0].length === 0) {
        compiled.regex.lastIndex += 1
        if (compiled.regex.lastIndex > line.length) break
        continue
      }
      if (state.matchCount >= LIMITS.SEARCH_MATCHES) {
        state.truncated = true
        return matches
      }
      state.matchCount += 1
      matches.push({
        path: relativePath,
        line: lineIndex + 1,
        column: match.index + 1,
        length: match[0].length,
        preview: previewLine(line, match.index)
      })
      if (compiled.regex.lastIndex === match.index) compiled.regex.lastIndex += 1
    }
  }
  return matches
}

function replaceInLine(line, compiled, replacement) {
  if (line.length > LIMITS.SEARCH_LINE_LENGTH) return line
  compiled.regex.lastIndex = 0
  if (compiled.useRegex) return line.replace(compiled.regex, replacement)
  return line.replace(compiled.regex, () => replacement)
}

function replaceInText(text, compiled, replacement) {
  const lines = normalizeEol(text).split('\n')
  let replacements = 0
  const updated = lines.map((line) => {
    const before = compiled.regex.source
    let count = 0
    const probe = new RegExp(before, compiled.flags)
    let match
    while ((match = probe.exec(line)) !== null) {
      if (match[0].length === 0) {
        probe.lastIndex += 1
        if (probe.lastIndex > line.length) break
        continue
      }
      count += 1
    }
    if (count === 0) return line
    replacements += count
    return replaceInLine(line, compiled, replacement)
  })
  return { text: updated.join('\n'), replacements }
}

function validReplacement(value) {
  if (typeof value !== 'string') throw badRequest('A replacement string is required.')
  if (value.length > LIMITS.SEARCH_QUERY_LENGTH) throw validationFailed('The replacement is too long.')
  return value
}

function validateRevisions(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw badRequest('Search revisions must be an object.')
  }
  const revisions = new Map()
  for (const [path, revision] of Object.entries(value)) {
    if (typeof path !== 'string' || typeof revision !== 'string' || revision.length === 0) {
      throw badRequest('Search revisions must map file paths to revision strings.')
    }
    assertNotGitPath(path)
    revisions.set(path, revision)
  }
  return revisions
}

export function createSearchHandlers(ctx) {
  async function query(request) {
    const body = await readJsonBody(request)
    const compiled = compileQuery(body)
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    const guard = workspace.guard
    const state = { matchCount: 0, truncated: false }
    const matches = []
    const files = []
    for await (const file of walkFiles(guard, {
      signal: request.signal,
      maxScan: LIMITS.FIND_SCAN_LIMIT,
      state
    })) {
      if (request.signal.aborted) break
      if (!pathMatches(file.relative, compiled.includes, compiled.excludes)) continue
      let info
      try {
        info = await stat(file.realPath)
      } catch {
        continue
      }
      if (!info.isFile() || info.size === 0 || info.size > LIMITS.SEARCH_FILE_BYTES) continue
      let bytes
      try {
        bytes = await readFile(file.realPath)
      } catch {
        continue
      }
      const decoded = decodeTextBytes(bytes, { truncated: false })
      if (decoded.binary) continue
      const fileMatches = findInText(decoded.text, compiled, file.relative, state)
      if (fileMatches.length === 0) continue
      matches.push(...fileMatches)
      files.push({ path: file.relative, revision: revisionOf(bytes) })
      if (files.length >= LIMITS.SEARCH_FILES) {
        state.truncated = true
        break
      }
      if (state.matchCount >= LIMITS.SEARCH_MATCHES) {
        state.truncated = true
        break
      }
    }
    return { matches, files, truncated: state.truncated }
  }

  async function replace(request) {
    const body = await readJsonBody(request)
    const compiled = compileQuery(body)
    const replacement = validReplacement(body.replacement)
    const revisions = validateRevisions(body.revisions)
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    const guard = workspace.guard
    const prepared = []
    let totalReplacements = 0
    let filesMatched = 0
    for await (const file of walkFiles(guard, {
      signal: request.signal,
      maxScan: LIMITS.FIND_SCAN_LIMIT
    })) {
      if (request.signal.aborted) break
      if (!pathMatches(file.relative, compiled.includes, compiled.excludes)) continue
      let info
      try {
        info = await stat(file.realPath)
      } catch {
        continue
      }
      if (!info.isFile() || info.size === 0 || info.size > LIMITS.SEARCH_FILE_BYTES) continue
      let bytes
      try {
        bytes = await readFile(file.realPath)
      } catch {
        continue
      }
      const decoded = decodeTextBytes(bytes, { truncated: false })
      if (decoded.binary) continue
      const matches = findInText(decoded.text, compiled, file.relative, { matchCount: 0, truncated: false })
      if (matches.length === 0) continue
      filesMatched += 1
      if (filesMatched > LIMITS.SEARCH_FILES)
        throw conflict('The replace would touch too many files. Narrow the search first.')
      const expected = revisions.get(file.relative)
      if (expected === undefined || expected !== revisionOf(bytes)) {
        throw conflict('Some files changed on disk. Run the search again before replacing.')
      }
      const replaced = replaceInText(decoded.text, compiled, replacement)
      if (replaced.replacements === 0) continue
      const eol = detectEol(decoded.text)
      const newBytes = encodeForSave(replaced.text, { eol: eol.eol, bom: decoded.bom })
      if (newBytes.length > LIMITS.TEXT_BYTES) {
        throw new ApiError(
          413,
          'file-too-large',
          'The replacement would make a file larger than 2 MiB: ' + file.relative
        )
      }
      let resolved
      try {
        resolved = await guard.writable(file.relative)
      } catch (error) {
        throw explainFileError(error)
      }
      prepared.push({
        path: file.relative,
        target: resolved.path,
        bytes: newBytes,
        mode: resolved.info.mode & 0o777,
        replacements: replaced.replacements
      })
      totalReplacements += replaced.replacements
    }
    if (request.signal.aborted) throw new Error('Search replace aborted.')
    const written = []
    for (const item of prepared) {
      try {
        await atomicWrite(item.target, item.bytes, item.mode)
      } catch (error) {
        throw explainFileError(error)
      }
      written.push({
        path: item.path,
        revision: revisionOf(item.bytes),
        replacements: item.replacements
      })
    }
    return { files: written, totalReplacements }
  }

  return {
    [API_METHODS.searchQuery]: query,
    [API_METHODS.searchReplace]: replace
  }
}
