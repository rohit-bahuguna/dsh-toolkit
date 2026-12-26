import { chmod, lstat, mkdir, open, readdir, readFile, realpath, rename, rm, stat, unlink } from 'node:fs/promises'
import { dirname, join, relative, sep } from 'node:path'
import { dirname as posixDirname } from 'node:path/posix'
import { randomBytes } from 'node:crypto'
import { LIMITS, API_METHODS } from '../shared/protocol.js'
import { isGitPath, isIgnoredDirectory } from '../shared/ignore.js'
import { revisionOf } from '../shared/revisions.js'
import { detectEol, normalizeEol, applyEol } from '../shared/text.js'
import {
  ApiError,
  alreadyExists,
  badRequest,
  conflict,
  isDirectory,
  notDirectory,
  notFound,
  pathInvalid,
  permissionDenied,
  readJsonBody,
  validationFailed
} from './wire.js'
import { normalizeWorkspacePath } from './paths.js'
import { resolveWorkspaceGuard } from './workspace.js'
import { walkFiles } from './walk.js'

const BINARY_BYTES = new Set([0])

function str(value) {
  return typeof value === 'string' ? value : ''
}

function assertNotGitPath(relativePath) {
  if (isGitPath(relativePath)) throw pathInvalid('Paths inside .git are not available through the workbench.')
}

function hasBom(bytes) {
  return bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf
}

function containsNul(bytes) {
  for (const byte of bytes) if (BINARY_BYTES.has(byte)) return true
  return false
}

function decodeTextBytes(bytes, { truncated = false } = {}) {
  const bom = hasBom(bytes)
  let body = bom ? bytes.subarray(3) : bytes
  if (containsNul(body)) return { binary: true, reason: 'binary', bom }
  const decoder = new TextDecoder('utf-8', { fatal: true })
  if (truncated) {
    for (let drop = 0; drop <= 3 && body.length >= drop; drop += 1) {
      try {
        const text = decoder.decode(body.subarray(0, body.length - drop))
        return { binary: false, text, bom }
      } catch {
        /* try a shorter prefix when the read ended inside a code point */
      }
    }
  } else {
    try {
      return { binary: false, text: decoder.decode(body), bom }
    } catch {
      /* fall through to unsupported-encoding */
    }
  }
  return { binary: true, reason: 'unsupported-encoding', bom }
}

async function readFilePrefix(filePath, maxBytes) {
  const handle = await open(filePath, 'r')
  try {
    const buffer = Buffer.alloc(maxBytes)
    const { bytesRead } = await handle.read(buffer, 0, maxBytes, 0)
    return buffer.subarray(0, bytesRead)
  } finally {
    await handle.close()
  }
}

function encodeForSave(content, { eol, bom }) {
  const text = applyEol(content, eol)
  const body = Buffer.from(text, 'utf8')
  if (!bom) return body
  return Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), body])
}

async function atomicWrite(target, bytes, mode) {
  const tempPath = join(dirname(target), '.dsh-code-' + randomBytes(8).toString('hex') + '.tmp')
  let handle
  try {
    handle = await open(tempPath, 'wx', mode)
    await handle.writeFile(bytes)
    await handle.sync().catch(() => {})
    await handle.close()
    handle = undefined
    await chmod(tempPath, mode)
    await rename(tempPath, target)
  } catch (error) {
    if (handle !== undefined) await handle.close().catch(() => {})
    await unlink(tempPath).catch(() => {})
    throw error
  }
}

function statMode(info) {
  return info.mode & 0o777
}

async function symlinkComponents(guard, relativePath) {
  try {
    await guard.assertNoSymlinkComponents(relativePath)
    return false
  } catch (error) {
    if (error instanceof ApiError && error.code === 'path-invalid') return true
    throw error
  }
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length)
  let next = 0
  async function run() {
    for (;;) {
      const index = next
      next += 1
      if (index >= items.length) return
      results[index] = await worker(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
  return results
}

async function describeEntry(guard, parentReal, relativeDirectory, dirent) {
  const name = dirent.name
  const relativePath = relativeDirectory === '' ? name : relativeDirectory + '/' + name
  if (name === '.git') return null
  const fullPath = join(parentReal, name)
  if (dirent.isDirectory() && isIgnoredDirectory(name)) return null
  let info
  try {
    info = await lstat(fullPath)
  } catch (error) {
    const code = error !== null && typeof error === 'object' ? error.code : undefined
    if (code === 'ENOENT') return null
    if (code === 'EACCES' || code === 'EPERM') {
      return {
        name,
        path: relativePath,
        type: dirent.isDirectory() ? 'dir' : 'file',
        unreadable: true
      }
    }
    throw error
  }
  if (info.isSymbolicLink()) {
    let targetReal
    try {
      targetReal = await realpath(fullPath)
    } catch {
      return { name, path: relativePath, type: 'symlink', broken: true }
    }
    if (!relativePathInside(guard.root, targetReal)) {
      return { name, path: relativePath, type: 'symlink', escaped: true }
    }
    let targetInfo
    try {
      targetInfo = await stat(targetReal)
    } catch {
      return { name, path: relativePath, type: 'symlink', broken: true }
    }
    if (targetInfo.isDirectory() && isIgnoredDirectory(name)) return null
    const entry = {
      name,
      path: relativePath,
      type: 'symlink',
      targetType: targetInfo.isDirectory() ? 'dir' : 'file',
      escaped: false
    }
    if (targetInfo.isFile()) entry.size = targetInfo.size
    return entry
  }
  if (info.isDirectory()) return { name, path: relativePath, type: 'dir' }
  if (info.isFile()) {
    return { name, path: relativePath, type: 'file', size: info.size }
  }
  return { name, path: relativePath, type: 'file', size: info.size }
}

function relativePathInside(root, target) {
  const rel = relative(root, target)
  return rel === '' || (rel !== '..' && !rel.startsWith('..' + sep) && !rel.startsWith('/'))
}

function rank(entry) {
  if (entry.type === 'dir' || entry.targetType === 'dir') return 0
  return 1
}

function compareEntries(left, right) {
  return (
    rank(left) - rank(right) || left.name.localeCompare(right.name, undefined, { numeric: true, sensitivity: 'base' })
  )
}

export function createFilesHandlers(ctx) {
  async function listFiles(request) {
    const body = await readJsonBody(request)
    const relative = str(body.path)
    if (body.path !== undefined && typeof body.path !== 'string') throw badRequest('The folder path must be a string.')
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    assertNotGitPath(relative || '')
    const guard = workspace.guard
    const resolved = await guard.existing(relative, { allowRoot: true })
    const targetInfo = resolved.info.isSymbolicLink() ? await stat(resolved.realPath) : resolved.info
    if (!targetInfo.isDirectory()) throw notDirectory('This is not a folder.')
    let dirents
    try {
      dirents = await readdir(resolved.realPath, { withFileTypes: true })
    } catch (error) {
      throw explainFileError(error)
    }
    const described = await mapLimit(dirents, 32, (dirent) =>
      describeEntry(guard, resolved.realPath, resolved.relative, dirent)
    )
    const entries = described.filter((entry) => entry !== null).sort(compareEntries)
    const truncated = entries.length > LIMITS.LIST_ENTRIES
    return { path: resolved.relative, entries: entries.slice(0, LIMITS.LIST_ENTRIES), truncated }
  }

  async function readFileInfo(request) {
    const body = await readJsonBody(request)
    if (typeof body.path !== 'string') throw badRequest('A file path is required.')
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    const guard = workspace.guard
    const relative = normalizeWorkspacePath(body.path, { allowRoot: true })
    assertNotGitPath(relative)
    const resolved = await guard.existing(relative, { allowRoot: true })
    const targetInfo = resolved.info.isSymbolicLink() ? await stat(resolved.realPath) : resolved.info
    if (targetInfo.isDirectory()) throw isDirectory('This is a folder, not a file.')
    if (!targetInfo.isFile()) throw validationFailed('This item is not a regular file.')
    const symlinkPath = (await symlinkComponents(guard, relative)) || resolved.info.isSymbolicLink()
    const tooLarge = targetInfo.size > LIMITS.TEXT_BYTES
    const maxRead = tooLarge ? LIMITS.TEXT_TRUNCATED_BYTES : Math.max(targetInfo.size, 0)
    let bytes
    try {
      bytes = await readFilePrefix(resolved.realPath, maxRead)
    } catch (error) {
      throw explainFileError(error)
    }
    const decoded = decodeTextBytes(bytes, { truncated: tooLarge })
    const revision = revisionOf(bytes)
    let reason
    if (decoded.binary) reason = decoded.reason
    else if (tooLarge) reason = 'too-large'
    else if (symlinkPath) reason = 'symbolic-link'
    const result = {
      path: resolved.relative,
      revision,
      size: targetInfo.size,
      mtimeMs: targetInfo.mtimeMs,
      binary: decoded.binary,
      tooLarge,
      truncated: tooLarge,
      encoding: 'utf-8',
      eol: 'lf',
      eolMixed: false,
      bom: decoded.bom,
      readOnly: decoded.binary || tooLarge || symlinkPath
    }
    if (!decoded.binary) {
      const eolInfo = detectEol(decoded.text)
      result.eol = eolInfo.eol
      result.eolMixed = eolInfo.mixed
      result.content = normalizeEol(decoded.text)
    }
    if (reason !== undefined) result.reason = reason
    return result
  }

  async function saveFile(request) {
    const body = await readJsonBody(request)
    if (typeof body.path !== 'string') throw badRequest('A file path is required.')
    if (typeof body.content !== 'string') throw badRequest('File content is required.')
    if (typeof body.revision !== 'string' || body.revision.length === 0) {
      throw badRequest('A file revision is required to save.')
    }
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    const guard = workspace.guard
    const relative = normalizeWorkspacePath(body.path, { allowRoot: false })
    assertNotGitPath(relative)
    const resolved = await guard.writable(relative)
    if (resolved.info.isDirectory()) throw isDirectory('This is a folder, not a file.')
    if (!resolved.info.isFile()) throw validationFailed('This item is not a regular file.')
    if (body.content.includes(String.fromCharCode(0))) {
      throw badRequest('NUL bytes are not allowed in text files.')
    }
    if (Buffer.byteLength(body.content, 'utf8') > LIMITS.TEXT_BYTES) {
      throw new ApiError(413, 'file-too-large', 'The file is too large to edit. The limit is 2 MiB.')
    }
    if (resolved.info.size > LIMITS.TEXT_BYTES) {
      throw new ApiError(413, 'file-too-large', 'The file is too large to edit. The limit is 2 MiB.')
    }
    const currentBytes = await readFile(resolved.realPath)
    if (currentBytes.length > LIMITS.TEXT_BYTES) {
      throw new ApiError(413, 'file-too-large', 'The file is too large to edit. The limit is 2 MiB.')
    }
    const decoded = decodeTextBytes(currentBytes, { truncated: false })
    if (decoded.binary) {
      throw new ApiError(
        422,
        decoded.reason === 'unsupported-encoding' ? 'unsupported-encoding' : 'binary-file',
        decoded.reason === 'unsupported-encoding'
          ? 'This file is not valid UTF-8 text and cannot be saved as text.'
          : 'Binary files cannot be saved as text.'
      )
    }
    if (revisionOf(currentBytes) !== body.revision) {
      throw conflict('The file changed on disk since it was loaded. Reload it or confirm an overwrite.')
    }
    const eolInfo = detectEol(decoded.text)
    const bytes = encodeForSave(body.content, { eol: eolInfo.eol, bom: decoded.bom })
    if (bytes.length > LIMITS.TEXT_BYTES) {
      throw new ApiError(413, 'file-too-large', 'The file is too large to edit. The limit is 2 MiB.')
    }
    try {
      await atomicWrite(resolved.path, bytes, statMode(resolved.info))
    } catch (error) {
      throw explainFileError(error)
    }
    const newInfo = await stat(resolved.path).catch(() => resolved.info)
    return {
      path: resolved.relative,
      revision: revisionOf(bytes),
      size: bytes.length,
      mtimeMs: newInfo.mtimeMs
    }
  }

  async function createFile(request) {
    const body = await readJsonBody(request)
    if (typeof body.path !== 'string') throw badRequest('A file path is required.')
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    const guard = workspace.guard
    const relative = normalizeWorkspacePath(body.path, { allowRoot: false })
    assertNotGitPath(relative)
    const target = await guard.createTarget(relative)
    try {
      await mkdir(dirname(target.path), { recursive: true })
      const handle = await open(target.path, 'wx', 0o644)
      await handle.close()
    } catch (error) {
      throw explainFileError(error)
    }
    const info = await stat(target.path)
    return { path: target.relative, type: 'file', size: info.size, mtimeMs: info.mtimeMs }
  }

  async function createFolder(request) {
    const body = await readJsonBody(request)
    if (typeof body.path !== 'string') throw badRequest('A folder path is required.')
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    const guard = workspace.guard
    const relative = normalizeWorkspacePath(body.path, { allowRoot: false })
    assertNotGitPath(relative)
    const target = await guard.createTarget(relative)
    try {
      await mkdir(dirname(target.path), { recursive: true })
      await mkdir(target.path)
    } catch (error) {
      throw explainFileError(error)
    }
    return { path: target.relative, type: 'dir' }
  }

  async function renameEntry(request) {
    const body = await readJsonBody(request)
    if (typeof body.from !== 'string' || typeof body.to !== 'string') {
      throw badRequest('Source and destination paths are required.')
    }
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    const guard = workspace.guard
    const fromRelative = normalizeWorkspacePath(body.from, { allowRoot: false })
    const toRelative = normalizeWorkspacePath(body.to, { allowRoot: false })
    assertNotGitPath(fromRelative)
    assertNotGitPath(toRelative)
    const source = await guard.writable(fromRelative)
    const target = await guard.createTarget(toRelative)
    const parentRelative = posixDirname(toRelative)
    if (parentRelative !== '.') {
      const parent = await guard.existing(parentRelative, { allowRoot: true })
      const parentInfo = parent.info.isSymbolicLink() ? await stat(parent.realPath) : parent.info
      if (!parentInfo.isDirectory()) throw notDirectory('The destination folder does not exist.')
    }
    try {
      await rename(source.path, target.path)
    } catch (error) {
      throw explainFileError(error)
    }
    return { from: source.relative, to: target.relative }
  }

  async function deleteEntry(request) {
    const body = await readJsonBody(request)
    if (typeof body.path !== 'string') throw badRequest('A file path is required.')
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    const guard = workspace.guard
    const relative = normalizeWorkspacePath(body.path, { allowRoot: false })
    assertNotGitPath(relative)
    const resolved = await guard.writable(relative)
    try {
      if (resolved.info.isDirectory()) await rm(resolved.path, { recursive: true, force: false })
      else await unlink(resolved.path)
    } catch (error) {
      throw explainFileError(error)
    }
    return { path: resolved.relative, type: resolved.info.isDirectory() ? 'dir' : 'file' }
  }

  async function findFiles(request) {
    const body = await readJsonBody(request)
    const query = typeof body.query === 'string' ? body.query.trim().toLowerCase() : ''
    let limit = LIMITS.SEARCH_FIND_LIMIT
    if (body.limit !== undefined) {
      if (typeof body.limit !== 'number' || !Number.isFinite(body.limit)) {
        throw badRequest('The limit must be a number.')
      }
      limit = Math.max(1, Math.min(1000, Math.trunc(body.limit)))
    }
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    const guard = workspace.guard
    const state = { scanned: 0, truncated: false }
    const files = []
    for await (const file of walkFiles(guard, {
      signal: request.signal,
      maxScan: LIMITS.FIND_SCAN_LIMIT,
      state
    })) {
      if (query !== '' && !file.relative.toLowerCase().includes(query)) continue
      files.push({ path: file.relative })
      if (files.length >= limit) {
        state.truncated = true
        break
      }
    }
    return { files, truncated: state.truncated }
  }

  return {
    [API_METHODS.fsList]: listFiles,
    [API_METHODS.fsRead]: readFileInfo,
    [API_METHODS.fsSave]: saveFile,
    [API_METHODS.fsCreate]: createFile,
    [API_METHODS.fsMkdir]: createFolder,
    [API_METHODS.fsRename]: renameEntry,
    [API_METHODS.fsDelete]: deleteEntry,
    [API_METHODS.fsFind]: findFiles
  }
}

function explainFileError(error) {
  if (error instanceof ApiError) return error
  const code = error !== null && typeof error === 'object' ? error.code : undefined
  if (code === 'ENOENT') return notFound('The file or folder was not found.')
  if (code === 'EACCES' || code === 'EPERM') return permissionDenied('Permission denied.')
  if (code === 'EEXIST') return alreadyExists()
  if (code === 'EISDIR') return isDirectory()
  if (code === 'ENOTDIR') return notDirectory()
  return error
}

export { decodeTextBytes, encodeForSave, atomicWrite, readFilePrefix, assertNotGitPath, explainFileError, hasBom }
