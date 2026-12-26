import { execFile } from 'node:child_process'
import { readFile, readdir, readlink, realpath, rm, unlink } from 'node:fs/promises'
import { basename, join, relative, sep } from 'node:path'
import { API_METHODS, LIMITS } from '../shared/protocol.js'
import { groupGitFiles, parseGitStatus } from '../shared/git-status.js'
import { normalizeEol, countLineChanges } from '../shared/text.js'
import { languageForPath } from '../shared/language.js'
import { isGitPath, isIgnoredDirectory } from '../shared/ignore.js'
import { ApiError, badRequest, conflict, readJsonBody, validationFailed } from './wire.js'
import { normalizeWorkspacePath } from './paths.js'
import { resolveWorkspaceGuard } from './workspace.js'
import { decodeTextBytes, explainFileError } from './files.js'

const BASE_ENV = {
  ...process.env,
  GIT_TERMINAL_PROMPT: '0',
  LC_ALL: 'C',
  GIT_OPTIONAL_LOCKS: '0'
}

function rawGit(repoRoot, args, { timeoutMs = LIMITS.GIT_LOCAL_TIMEOUT_MS, signal } = {}) {
  return new Promise((resolve) => {
    execFile(
      'git',
      args,
      {
        cwd: repoRoot,
        env: BASE_ENV,
        timeout: timeoutMs,
        maxBuffer: LIMITS.GIT_OUTPUT_BYTES,
        encoding: 'buffer',
        windowsHide: true,
        killSignal: 'SIGKILL',
        signal
      },
      (error, stdout, stderr) => {
        resolve({ error, stdout: stdout ?? Buffer.alloc(0), stderr: stderr ?? Buffer.alloc(0) })
      }
    )
  })
}

function isFatalGitError(error) {
  if (error === undefined || error === null) return false
  if (error.code === 'ENOENT') return true
  if (error.killed || error.signal) return true
  if (error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') return true
  if (error.name === 'AbortError') return true
  return false
}

function gitFailure(error, stderr) {
  if (error === undefined || error === null) {
    return new ApiError(422, 'git-failed', 'Git could not complete this action.')
  }
  if (error.code === 'ENOENT') {
    return new ApiError(500, 'git-not-found', 'Git is not installed or is not available on the host.')
  }
  if (error.name === 'AbortError') {
    return new ApiError(499, 'internal-error', 'The Git operation was cancelled.')
  }
  if (error.killed || error.signal) {
    return new ApiError(500, 'git-failed', 'Git took too long and was stopped.')
  }
  if (error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
    return new ApiError(500, 'git-failed', 'Git produced too much output and was stopped.')
  }
  const text = (stderr ?? Buffer.alloc(0)).toString('utf8').toLowerCase()
  if (text.includes('not a git repository')) {
    return new ApiError(422, 'git-unavailable', 'This folder is not a Git repository.')
  }
  if (
    text.includes('no upstream') ||
    text.includes('has no upstream branch') ||
    text.includes('no tracking information') ||
    text.includes('no configured push destination')
  ) {
    return new ApiError(422, 'git-no-upstream', 'This branch has no upstream branch. Set an upstream, then try again.')
  }
  if (
    text.includes('not possible to fast-forward') ||
    text.includes('diverging branches') ||
    text.includes('need to specify how to reconcile')
  ) {
    return new ApiError(
      422,
      'git-failed',
      'The branch cannot be pulled with fast-forward only. Reconcile the divergence first.'
    )
  }
  if (
    text.includes('could not read username') ||
    text.includes('authentication failed') ||
    text.includes('permission denied') ||
    text.includes('terminal prompts disabled') ||
    text.includes('could not read from remote repository') ||
    text.includes('repository not found') ||
    text.includes('host key verification failed') ||
    text.includes('unable to access') ||
    text.includes('could not resolve host') ||
    text.includes('network is unreachable') ||
    text.includes('connection refused') ||
    text.includes('timed out')
  ) {
    return new ApiError(
      422,
      'git-failed',
      'Git could not authenticate with or reach the remote. Check your Git credentials, SSH access and network, then try again.'
    )
  }
  if (text.includes('nothing to commit') || text.includes('no changes added to commit')) {
    return new ApiError(422, 'git-failed', 'There are no staged changes to commit.')
  }
  if (text.includes('already exists')) {
    return new ApiError(409, 'git-failed', 'A branch with that name already exists.')
  }
  if (
    text.includes('invalid reference') ||
    text.includes('no such branch') ||
    (text.includes('pathspec') && text.includes('did not match'))
  ) {
    return new ApiError(404, 'not-found', 'The requested branch or file was not found.')
  }
  return new ApiError(
    422,
    'git-failed',
    'Git could not complete this action. Check the repository state and try again.'
  )
}

async function runGit(repoRoot, args, options = {}) {
  const result = await rawGit(repoRoot, args, options)
  if (result.error) throw gitFailure(result.error, result.stderr)
  return result
}

function gitText(result) {
  return result.stdout.toString('utf8').trim()
}

function sanitizeGitOutput(buffer) {
  const escape = String.fromCharCode(27)
  const ansi = new RegExp(escape + '\\[[0-9;]*m', 'g')
  const text = buffer.toString('utf8').replace(ansi, '')
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .filter(
      (line) =>
        !/^(Enumerating|Counting|Compressing|Receiving|Resolving|Writing) objects/.test(line) &&
        !/^remote: (Enumerating|Counting|Compressing|Receiving|Resolving|Writing) objects/.test(line)
    )
    .map((line) => {
      const safe = line
        .replace(/(?:https?|ssh|git):\/\/[^\s]+/g, '[remote]')
        .replace(/[A-Za-z0-9._-]+@[A-Za-z0-9.-]+:[^\s]+/g, '[remote]')
      if (/^(To|From) /.test(safe)) return safe.split(' ')[0] + ' [remote]'
      return safe.slice(0, 300)
    })
  return lines.slice(0, 30).join('\n')
}

function inside(root, target) {
  const rel = relative(root, target)
  return rel === '' || (rel !== '..' && !rel.startsWith('..' + sep) && !rel.startsWith('/'))
}

function posixRelative(from, to) {
  return relative(from, to).split(sep).join('/')
}

function workspaceToRepo(repo, workspaceRelative) {
  const normalized = normalizeWorkspacePath(workspaceRelative, { allowRoot: false })
  if (repo.mode === 'workspace') return normalized
  if (repo.mode === 'outer') {
    return repo.workspacePrefix === '' ? normalized : repo.workspacePrefix + '/' + normalized
  }
  const prefix = repo.rootRel === '' ? '' : repo.rootRel + '/'
  if (prefix === '') return normalized
  if (!normalized.startsWith(prefix)) {
    throw validationFailed('The requested file is outside the selected repository.')
  }
  return normalized.slice(prefix.length)
}

function repoToWorkspace(repo, repoRelative) {
  const normalized = repoRelative.split(sep).join('/')
  if (repo.mode === 'workspace') return normalized
  if (repo.mode === 'outer') {
    if (repo.workspacePrefix === '') return normalized
    if (!normalized.startsWith(repo.workspacePrefix + '/')) return null
    return normalized.slice(repo.workspacePrefix.length + 1)
  }
  return repo.rootRel === '' ? normalized : repo.rootRel + '/' + normalized
}

function makeRepo(workspaceRoot, repoRoot, allRepos) {
  const root = repoRoot
  const rootRel = posixRelative(workspaceRoot, root)
  let mode = 'nested'
  let workspacePrefix = ''
  if (root === workspaceRoot) {
    mode = 'workspace'
  } else if (inside(root, workspaceRoot)) {
    mode = 'outer'
    workspacePrefix = posixRelative(root, workspaceRoot)
  } else if (!inside(workspaceRoot, root)) {
    return null
  }
  const repo = {
    root,
    rootRel,
    name: basename(root) || root,
    mode,
    workspacePrefix
  }
  if (allRepos !== undefined) repo.allRepos = allRepos
  return repo
}

async function candidateRepo(workspaceRoot, candidate, signal) {
  const result = await rawGit(candidate, ['rev-parse', '--show-toplevel'], {
    signal
  })
  if (result.error) return null
  const value = gitText(result)
  if (value.length === 0) return null
  let root
  try {
    root = await realpath(value)
  } catch {
    return null
  }
  return root
}

async function discoverNested(workspaceRoot, signal) {
  const found = []
  async function scan(directory, rel, depth) {
    if (signal?.aborted) return
    if (depth > 2) return
    let entries
    try {
      entries = await readdir(directory, { withFileTypes: true })
    } catch {
      return
    }
    if (depth > 0 && entries.some((entry) => entry.name === '.git')) {
      found.push(directory)
    }
    if (depth === 2) return
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.isSymbolicLink()) continue
      if (entry.name === '.git' || isIgnoredDirectory(entry.name)) continue
      const childRel = rel === '' ? entry.name : rel + '/' + entry.name
      await scan(join(directory, entry.name), childRel, depth + 1)
    }
  }
  await scan(workspaceRoot, '', 0)
  return found
}

async function getRepos(ctx, sessionId, signal) {
  const workspace = await resolveWorkspaceGuard(ctx, sessionId)
  const guard = workspace.guard
  const map = new Map()
  const primaryResult = await rawGit(workspace.root, ['rev-parse', '--show-toplevel'], {
    signal
  })
  if (primaryResult.error) {
    if (isFatalGitError(primaryResult.error)) throw gitFailure(primaryResult.error, primaryResult.stderr)
    if (primaryResult.error.code === 'ENOENT') throw gitFailure(primaryResult.error, primaryResult.stderr)
  } else {
    const primary = gitText(primaryResult)
    if (primary.length > 0) {
      let root
      try {
        root = await realpath(primary)
      } catch {
        root = primary
      }
      const repo = makeRepo(workspace.root, root)
      if (repo !== null) map.set(repo.root, repo)
    }
  }
  if (!isFatalGitError(primaryResult.error)) {
    const nested = await discoverNested(workspace.root, signal)
    for (const candidate of nested) {
      const root = await candidateRepo(workspace.root, candidate, signal)
      if (root === null || map.has(root)) continue
      const repo = makeRepo(workspace.root, root)
      if (repo !== null) map.set(repo.root, repo)
    }
  }
  const repos = [...map.values()]
  for (const repo of repos) repo.allRepos = repos
  repos.sort((left, right) => {
    const order = { workspace: 0, outer: 1, nested: 2 }
    return (
      order[left.mode] - order[right.mode] ||
      left.name.localeCompare(right.name) ||
      left.rootRel.localeCompare(right.rootRel)
    )
  })
  const selected =
    repos.find((repo) => repo.mode === 'workspace') ?? repos.find((repo) => repo.mode === 'outer') ?? repos[0] ?? null
  return { workspace, guard, repos, selected }
}

function isInOtherRepo(workspaceRelative, current, allRepos) {
  for (const repo of allRepos) {
    if (repo === current || repo.mode !== 'nested') continue
    if (workspaceRelative === repo.rootRel || workspaceRelative.startsWith(repo.rootRel + '/')) {
      return true
    }
  }
  return false
}

function mapFiles(repo, files) {
  const mapped = []
  for (const file of files) {
    const path = repoToWorkspace(repo, file.path)
    if (path === null) continue
    if (isInOtherRepo(path, repo, repo.allRepos ?? [])) continue
    let origPath = null
    if (file.origPath !== null && file.origPath !== undefined) {
      const mappedOrig = repoToWorkspace(repo, file.origPath)
      if (mappedOrig !== null && !isInOtherRepo(mappedOrig, repo, repo.allRepos ?? [])) {
        origPath = mappedOrig
      } else {
        continue
      }
    }
    mapped.push({
      path,
      origPath,
      indexStatus: file.indexStatus,
      worktreeStatus: file.worktreeStatus,
      untracked: file.untracked,
      conflict: file.conflict
    })
  }
  return mapped
}

async function repoStatus(repo, signal) {
  const result = await runGit(repo.root, ['status', '--porcelain=v2', '--branch', '-z', '--untracked-files=all'], {
    signal
  })
  const parsed = parseGitStatus(result.stdout)
  return {
    repo,
    parsed,
    files: mapFiles(repo, parsed.files)
  }
}

function publicStatus(repo, parsed, files) {
  const branch = parsed.branch
  return {
    rootRel: repo.rootRel,
    name: repo.name,
    branch: branch.name,
    detached: branch.detached,
    unborn: branch.unborn,
    upstream: branch.upstream,
    ahead: branch.ahead,
    behind: branch.behind,
    oid: branch.oid,
    files
  }
}

async function requireRepo(ctx, sessionId, repoRootRel, signal) {
  const state = await getRepos(ctx, sessionId, signal)
  if (state.repos.length === 0) {
    throw new ApiError(422, 'git-unavailable', 'This workspace is not a Git repository.')
  }
  let repo = state.selected
  if (repoRootRel !== undefined && repoRootRel !== null) {
    if (typeof repoRootRel !== 'string') throw badRequest('The repository identifier must be a string.')
    repo = state.repos.find((candidate) => candidate.rootRel === repoRootRel) ?? null
    if (repo === null) {
      throw validationFailed('The selected repository is no longer available. Refresh Source Control.')
    }
  }
  if (repo === null) throw new ApiError(422, 'git-unavailable', 'This workspace is not a Git repository.')
  return { state, repo }
}

async function resolveCommit(repo, commit, signal) {
  if (typeof commit !== 'string' || !/^[0-9a-fA-F]{7,64}$/.test(commit)) {
    throw validationFailed('A valid commit id is required.')
  }
  const result = await runGit(repo.root, ['rev-parse', '--verify', commit + '^{commit}'], { signal })
  return gitText(result)
}

async function commitParents(repo, commit, signal) {
  const result = await runGit(repo.root, ['rev-list', '--parents', '-n', '1', commit], { signal })
  const values = gitText(result).split(' ').filter(Boolean)
  return values.slice(1)
}

function hexFromBlobError(error) {
  return isFatalGitError(error)
}

async function blobAt(repo, spec, signal) {
  if (spec === null) return { missing: true, size: 0, bytes: null, truncated: false }
  const sizeResult = await rawGit(repo.root, ['cat-file', '-s', spec], { signal })
  if (sizeResult.error) {
    if (hexFromBlobError(sizeResult.error)) throw gitFailure(sizeResult.error, sizeResult.stderr)
    return { missing: true, size: 0, bytes: null, truncated: false }
  }
  const size = Number(gitText(sizeResult))
  if (!Number.isFinite(size) || size < 0) return { missing: true, size: 0, bytes: null, truncated: false }
  if (size > LIMITS.DIFF_BYTES) return { missing: false, size, bytes: null, truncated: true }
  const contentResult = await rawGit(repo.root, ['cat-file', 'blob', spec], { signal })
  if (contentResult.error) {
    if (hexFromBlobError(contentResult.error)) throw gitFailure(contentResult.error, contentResult.stderr)
    return { missing: true, size: 0, bytes: null, truncated: false }
  }
  return { missing: false, size, bytes: contentResult.stdout, truncated: false }
}

async function workingBlob(guard, workspaceRelative, signal) {
  try {
    const resolved = await guard.existing(workspaceRelative, { allowRoot: false })
    if (resolved.info.isSymbolicLink()) {
      const link = await readlink(resolved.path)
      const bytes = Buffer.from(link, 'utf8')
      return { missing: false, size: bytes.length, bytes, truncated: false }
    }
    if (!resolved.info.isFile()) return { missing: true, size: 0, bytes: null, truncated: false }
    if (resolved.info.size > LIMITS.DIFF_BYTES) {
      return { missing: false, size: resolved.info.size, bytes: null, truncated: true }
    }
    const bytes = await readFile(resolved.realPath, { signal })
    return { missing: false, size: bytes.length, bytes, truncated: false }
  } catch (error) {
    if (error !== null && typeof error === 'object' && (error.code === 'not-found' || error.code === 'ENOENT')) {
      return { missing: true, size: 0, bytes: null, truncated: false }
    }
    if (error instanceof ApiError && (error.code === 'not-found' || error.code === 'path-outside-workspace')) {
      if (error.code === 'path-outside-workspace') return { missing: true, size: 0, bytes: null, truncated: false }
      return { missing: true, size: 0, bytes: null, truncated: false }
    }
    throw error
  }
}

function describeBlob(blob, label) {
  if (blob.missing) {
    return { label, missing: true, size: 0, binary: false, truncated: false, text: '' }
  }
  if (blob.truncated) {
    return { label, missing: false, size: blob.size, binary: false, truncated: true }
  }
  const decoded = decodeTextBytes(blob.bytes, { truncated: false })
  if (decoded.binary) {
    return {
      label,
      missing: false,
      size: blob.size,
      binary: true,
      truncated: false,
      reason: decoded.reason
    }
  }
  return {
    label,
    missing: false,
    size: blob.size,
    binary: false,
    truncated: false,
    text: normalizeEol(decoded.text)
  }
}

function finishDiff({ path, oldPath, mode, oldBlob, newBlob, oldLabel, newLabel, note, language }) {
  const oldSide = describeBlob(oldBlob, oldLabel)
  const newSide = describeBlob(newBlob, newLabel)
  const binary = oldSide.binary || newSide.binary
  const truncated = oldSide.truncated || newSide.truncated
  if (binary || truncated) {
    delete oldSide.text
    delete newSide.text
  }
  const result = {
    path,
    mode,
    old: oldSide,
    new: newSide,
    binary,
    truncated,
    language: language ?? languageForPath(path)
  }
  if (oldPath !== null && oldPath !== undefined) result.oldPath = oldPath
  if (note !== undefined) result.note = note
  if (!binary && !truncated && typeof oldSide.text === 'string' && typeof newSide.text === 'string') {
    const counts = countLineChanges(oldSide.text, newSide.text)
    if (counts !== undefined) {
      result.added = counts.added
      result.removed = counts.removed
    }
  }
  return result
}

function requireString(value, message) {
  if (typeof value !== 'string') throw badRequest(message)
  return value
}

function pathInput(value, field) {
  if (typeof value !== 'string') throw badRequest(field + ' path is required.')
  const normalized = normalizeWorkspacePath(value, { allowRoot: false })
  if (isGitPath(normalized)) throw validationFailed('Paths inside .git are not supported.')
  return normalized
}

function requirePathList(body) {
  if (!Array.isArray(body.paths) || body.paths.length === 0) {
    throw validationFailed('Select at least one file.')
  }
  if (body.paths.length > 10000) throw validationFailed('Too many files were selected.')
  return body.paths.map((value) => pathInput(value, 'Every'))
}

async function branchNameValid(repo, name, signal) {
  if (typeof name !== 'string' || name.length === 0 || name.length > 255) {
    throw validationFailed('Enter a valid branch name.')
  }
  if (
    name.startsWith('-') ||
    name.includes('..') ||
    name.includes('@{') ||
    name.startsWith('/') ||
    name.endsWith('/') ||
    name.endsWith('.') ||
    name.includes('//') ||
    /[\s~^:?*[\\]/.test(name) ||
    name.split('/').some((part) => part === '' || part === '.' || part === '..' || part.endsWith('.lock'))
  ) {
    throw validationFailed('The branch name is not valid.')
  }
  for (let index = 0; index < name.length; index += 1) {
    const code = name.charCodeAt(index)
    if (code < 0x20 || code === 0x7f) throw validationFailed('The branch name is not valid.')
  }
  const result = await rawGit(repo.root, ['check-ref-format', '--branch', name], { signal })
  if (result.error) {
    if (isFatalGitError(result.error)) throw gitFailure(result.error, result.stderr)
    throw validationFailed('The branch name is not valid.')
  }
}

async function assertClean(repo, signal) {
  const state = await repoStatus(repo, signal)
  if (state.parsed.files.length > 0) {
    throw new ApiError(
      409,
      'git-dirty-working-tree',
      'The working tree has uncommitted changes. Commit, discard or stash them before switching branches.'
    )
  }
  return state
}

function pathsFromStatusForRepo(repo, state, paths) {
  const known = new Map()
  for (const file of state.files) known.set(file.path, file)
  const selected = []
  for (const path of paths) {
    const file = known.get(path)
    if (file === undefined) throw validationFailed('The file has no uncommitted changes.')
    selected.push(file)
  }
  return selected
}

async function statusOnlyRepo(repo, signal) {
  const result = await repoStatus(repo, signal)
  return publicStatus(repo, result.parsed, result.files)
}

function parseCommitFields(token) {
  const fields = token.split('\0')
  return {
    sha: fields[0] ?? '',
    shortSha: fields[1] ?? '',
    author: fields[2] ?? '',
    date: fields[3] ?? '',
    refs: fields[4] ?? '',
    summary: fields[5] ?? '',
    body: fields[6] ?? ''
  }
}

async function logEntries(repo, skip, limit, signal) {
  const format = '%H%x00%h%x00%an%x00%aI%x00%D%x00%s%x00%b%x1e'
  const result = await runGit(
    repo.root,
    ['log', '--format=' + format, '--skip=' + String(skip), '-n', String(limit + 1)],
    { signal }
  )
  const text = result.stdout.toString('utf8')
  const records = text
    .split('\x1e')
    .map((record) => record.replace(/^\n+/, ''))
    .filter((record) => record.trim().length > 0)
  const hasMore = records.length > limit
  const commits = records.slice(0, limit).map(parseCommitFields)
  return { commits, hasMore }
}

async function changedFiles(repo, commit, parents, signal) {
  let result
  if (parents.length === 0) {
    result = await runGit(
      repo.root,
      ['diff-tree', '--root', '--no-commit-id', '--name-status', '-r', '-M', '-z', commit],
      { signal }
    )
  } else {
    result = await runGit(repo.root, ['diff', '--name-status', '-z', '-M', parents[0], commit], { signal })
  }
  const tokens = result.stdout.toString('utf8').split('\0')
  const files = []
  let index = 0
  while (index < tokens.length) {
    const status = tokens[index]
    index += 1
    if (status === '') continue
    if (status.startsWith('R') || status.startsWith('C')) {
      const oldPath = tokens[index] ?? ''
      const newPath = tokens[index + 1] ?? ''
      index += 2
      const path = repoToWorkspace(repo, newPath)
      if (path === null) continue
      if (isInOtherRepo(path, repo, repo.allRepos ?? [])) continue
      const oldMapped = repoToWorkspace(repo, oldPath)
      const oldWs = oldMapped !== null && !isInOtherRepo(oldMapped, repo, repo.allRepos ?? []) ? oldMapped : null
      files.push({ path, oldPath: oldWs, status: status[0] })
    } else {
      const filePath = tokens[index] ?? ''
      index += 1
      const path = repoToWorkspace(repo, filePath)
      if (path === null) continue
      if (isInOtherRepo(path, repo, repo.allRepos ?? [])) continue
      files.push({ path, oldPath: null, status: status[0] })
    }
  }
  return files
}

function publicBranches(output) {
  const lines = output.split(/\r?\n/).filter((line) => line.length > 0)
  const branches = lines.map((line) => {
    const fields = line.split('\0')
    return {
      name: fields[0] ?? '',
      current: fields[1] === '*',
      upstream: fields[2] ?? '',
      sha: fields[3] ?? ''
    }
  })
  const current = branches.find((branch) => branch.current)?.name ?? null
  return { current, branches }
}

export function createGitHandlers(ctx) {
  async function status(request) {
    const body = await readJsonBody(request)
    const state = await getRepos(ctx, body.sessionId, request.signal)
    if (state.repos.length === 0) return { repos: [], selected: null }
    const results = []
    for (const repo of state.repos) {
      try {
        const current = await repoStatus(repo, request.signal)
        results.push(publicStatus(repo, current.parsed, current.files))
      } catch (error) {
        if (error instanceof ApiError && error.code === 'git-unavailable') continue
        throw error
      }
    }
    const selected = state.selected === null ? null : state.selected.rootRel
    return { repos: results, selected }
  }

  async function diff(request) {
    const body = await readJsonBody(request)
    const mode = body.mode
    if (mode !== 'unstaged' && mode !== 'staged' && mode !== 'commit') {
      throw validationFailed('The diff mode is not supported.')
    }
    const { repo } = await requireRepo(ctx, body.sessionId, body.repoRootRel, request.signal)
    const workspace = await resolveWorkspaceGuard(ctx, body.sessionId)
    const path = pathInput(body.path, 'File')
    const oldPath =
      body.oldPath === undefined || body.oldPath === null ? null : pathInput(body.oldPath, 'Original file')
    if (oldPath !== null) assertGitPathExact(oldPath)
    const repoPath = workspaceToRepo(repo, path)
    const oldRepoPath = oldPath === null ? null : workspaceToRepo(repo, oldPath)
    let oldBlob
    let newBlob
    let oldLabel
    let newLabel
    let note
    if (mode === 'staged') {
      oldBlob = await blobAt(repo, 'HEAD:' + (oldRepoPath ?? repoPath), request.signal)
      newBlob = await blobAt(repo, ':' + repoPath, request.signal)
      oldLabel = 'HEAD'
      newLabel = 'Index'
    } else if (mode === 'unstaged') {
      oldBlob = await blobAt(repo, ':' + (oldRepoPath ?? repoPath), request.signal)
      newBlob = await workingBlob(workspace.guard, path, request.signal)
      oldLabel = 'Index'
      newLabel = 'Working Tree'
    } else {
      const commit = await resolveCommit(repo, body.commit, request.signal)
      const parents = await commitParents(repo, commit, request.signal)
      oldBlob =
        parents.length === 0
          ? { missing: true, size: 0, bytes: null, truncated: false }
          : await blobAt(repo, parents[0] + ':' + (oldRepoPath ?? repoPath), request.signal)
      newBlob = await blobAt(repo, commit + ':' + repoPath, request.signal)
      oldLabel = 'Parent'
      newLabel = 'Commit'
      if (parents.length > 1) note = 'Merge commit; this diff is against the first parent.'
      return finishDiff({
        path,
        oldPath,
        mode,
        oldBlob,
        newBlob,
        oldLabel,
        newLabel,
        note
      })
    }
    return finishDiff({ path, oldPath, mode, oldBlob, newBlob, oldLabel, newLabel })
  }

  async function stage(request) {
    const body = await readJsonBody(request)
    const state = await getRepos(ctx, body.sessionId, request.signal)
    const repo = selectedRepo(state, body.repoRootRel)
    const current = await repoStatus(repo, request.signal)
    const paths = requirePathList(body)
    pathsFromStatusForRepo(repo, current, paths)
    const repoPaths = paths.map((path) => workspaceToRepo(repo, path))
    await runGit(repo.root, ['add', '--', ...repoPaths], { signal: request.signal })
    return { repoRootRel: repo.rootRel, status: await statusOnlyRepo(repo, request.signal) }
  }

  async function unstage(request) {
    const body = await readJsonBody(request)
    const state = await getRepos(ctx, body.sessionId, request.signal)
    const repo = selectedRepo(state, body.repoRootRel)
    const current = await repoStatus(repo, request.signal)
    const paths = requirePathList(body)
    const files = pathsFromStatusForRepo(repo, current, paths)
    const requested = new Set(files.map((file) => file.path))
    for (const file of files) {
      if (file.indexStatus === null) throw validationFailed('The file has no staged changes.')
    }
    const repoPaths = [...requested].map((path) => workspaceToRepo(repo, path))
    await runGit(repo.root, ['reset', '-q', 'HEAD', '--', ...repoPaths], { signal: request.signal })
    return { repoRootRel: repo.rootRel, status: await statusOnlyRepo(repo, request.signal) }
  }

  async function discard(request) {
    const body = await readJsonBody(request)
    const state = await getRepos(ctx, body.sessionId, request.signal)
    const repo = selectedRepo(state, body.repoRootRel)
    const current = await repoStatus(repo, request.signal)
    const paths = requirePathList(body)
    const files = pathsFromStatusForRepo(repo, current, paths)
    const trackedPaths = []
    for (const file of files) {
      if (file.conflict) throw conflict('Resolve the conflict before discarding this file.')
      if (file.indexStatus !== null) {
        throw validationFailed('Unstage this file before discarding its staged changes.')
      }
      if (!file.untracked) trackedPaths.push(file.path)
    }
    if (trackedPaths.length > 0) {
      const repoPaths = trackedPaths.map((path) => workspaceToRepo(repo, path))
      await runGit(repo.root, ['restore', '--worktree', '--', ...repoPaths], { signal: request.signal })
    }
    for (const file of files) {
      if (!file.untracked) continue
      const guard = state.guard
      const relative = pathInput(file.path, 'File')
      const resolved = await guard.writable(relative)
      try {
        if (resolved.info.isDirectory()) await rm(resolved.path, { recursive: true, force: false })
        else await unlink(resolved.path)
      } catch (error) {
        throw explainFileError(error)
      }
    }
    return { repoRootRel: repo.rootRel, status: await statusOnlyRepo(repo, request.signal) }
  }

  async function commit(request) {
    const body = await readJsonBody(request)
    const message = requireString(body.message, 'Commit message is required.')
    const trimmed = message.trim()
    if (trimmed.length === 0) throw validationFailed('Enter a commit message.')
    if (trimmed.length > LIMITS.COMMIT_MESSAGE_LENGTH) throw validationFailed('The commit message is too long.')
    const state = await getRepos(ctx, body.sessionId, request.signal)
    const repo = selectedRepo(state, body.repoRootRel)
    const current = await repoStatus(repo, request.signal)
    const grouped = groupGitFiles(mapFiles(repo, current.parsed.files))
    if (grouped.staged.length === 0) throw validationFailed('There are no staged changes to commit.')
    for (const file of current.parsed.files) {
      if (file.indexStatus === null) continue
      const mapped = repoToWorkspace(repo, file.path)
      if (mapped === null || isInOtherRepo(mapped, repo, repo.allRepos ?? [])) {
        throw conflict(
          'There are staged changes outside this workspace. Commit or discard them in their own workspace first.'
        )
      }
    }
    await runGit(repo.root, ['commit', '-m', message], { signal: request.signal })
    const shaResult = await runGit(repo.root, ['rev-parse', 'HEAD'], { signal: request.signal })
    return {
      repoRootRel: repo.rootRel,
      sha: gitText(shaResult),
      status: await statusOnlyRepo(repo, request.signal)
    }
  }

  async function log(request) {
    const body = await readJsonBody(request)
    const state = await getRepos(ctx, body.sessionId, request.signal)
    if (state.repos.length === 0) return { commits: [], nextCursor: null }
    const repo = selectedRepo(state, body.repoRootRel)
    const headCheck = await rawGit(repo.root, ['rev-parse', '--verify', 'HEAD'], { signal: request.signal })
    if (headCheck.error) {
      if (isFatalGitError(headCheck.error)) throw gitFailure(headCheck.error, headCheck.stderr)
      return { commits: [], nextCursor: null }
    }
    let limit = LIMITS.GIT_LOG_PAGE_SIZE
    if (body.limit !== undefined) {
      if (typeof body.limit !== 'number' || !Number.isFinite(body.limit))
        throw badRequest('The log limit must be a number.')
      limit = Math.max(1, Math.min(100, Math.trunc(body.limit)))
    }
    let skip = 0
    if (body.cursor !== undefined && body.cursor !== null && body.cursor !== '') {
      if (typeof body.cursor !== 'string' || !/^\d+$/.test(body.cursor)) {
        throw validationFailed('The log cursor is not valid.')
      }
      skip = Number(body.cursor)
      if (!Number.isSafeInteger(skip) || skip < 0) throw validationFailed('The log cursor is not valid.')
    }
    const result = await logEntries(repo, skip, limit, request.signal)
    return {
      commits: result.commits,
      nextCursor: result.hasMore ? String(skip + limit) : null
    }
  }

  async function show(request) {
    const body = await readJsonBody(request)
    const state = await getRepos(ctx, body.sessionId, request.signal)
    if (state.repos.length === 0) throw new ApiError(422, 'git-unavailable', 'This workspace is not a Git repository.')
    const repo = selectedRepo(state, body.repoRootRel)
    const commit = await resolveCommit(repo, body.commit, request.signal)
    const parents = await commitParents(repo, commit, request.signal)
    const metaResult = await runGit(
      repo.root,
      ['show', '-s', '--format=%H%x00%h%x00%an%x00%aI%x00%D%x00%s%x00%b', commit],
      { signal: request.signal }
    )
    const meta = parseCommitFields(metaResult.stdout.toString('utf8'))
    const files = await changedFiles(repo, commit, parents, request.signal)
    const result = {
      repoRootRel: repo.rootRel,
      commit: { ...meta, parents, merge: parents.length > 1 },
      files
    }
    if (parents.length > 1) result.note = 'Merge commit; changed files are compared with the first parent.'
    return result
  }

  async function branches(request) {
    const body = await readJsonBody(request)
    const state = await getRepos(ctx, body.sessionId, request.signal)
    if (state.repos.length === 0) throw new ApiError(422, 'git-unavailable', 'This workspace is not a Git repository.')
    const repo = selectedRepo(state, body.repoRootRel)
    const result = await runGit(
      repo.root,
      ['branch', '--format=%(refname:short)%00%(HEAD)%00%(upstream:short)%00%(objectname:short)'],
      { signal: request.signal }
    )
    const branchInfo = publicBranches(result.stdout.toString('utf8'))
    return { repoRootRel: repo.rootRel, ...branchInfo }
  }

  async function branchCreate(request) {
    const body = await readJsonBody(request)
    const name = requireString(body.name, 'Branch name is required.')
    const state = await getRepos(ctx, body.sessionId, request.signal)
    const repo = selectedRepo(state, body.repoRootRel)
    await branchNameValid(repo, name, request.signal)
    await assertClean(repo, request.signal)
    await runGit(repo.root, ['switch', '-c', name], { signal: request.signal })
    return { repoRootRel: repo.rootRel, branch: name, status: await statusOnlyRepo(repo, request.signal) }
  }

  async function branchSwitch(request) {
    const body = await readJsonBody(request)
    const name = requireString(body.name, 'Branch name is required.')
    const state = await getRepos(ctx, body.sessionId, request.signal)
    const repo = selectedRepo(state, body.repoRootRel)
    await branchNameValid(repo, name, request.signal)
    await assertClean(repo, request.signal)
    await runGit(repo.root, ['switch', name], { signal: request.signal })
    return { repoRootRel: repo.rootRel, branch: name, status: await statusOnlyRepo(repo, request.signal) }
  }

  async function sync(request, kind) {
    const body = await readJsonBody(request)
    const state = await getRepos(ctx, body.sessionId, request.signal)
    const repo = selectedRepo(state, body.repoRootRel)
    let args
    let timeoutMs = LIMITS.GIT_NETWORK_TIMEOUT_MS
    if (kind === 'fetch') args = ['fetch']
    else if (kind === 'pull') args = ['pull', '--ff-only']
    else args = ['push']
    const result = await runGit(repo.root, args, { timeoutMs, signal: request.signal })
    const summary = sanitizeGitOutput(Buffer.concat([result.stdout, result.stderr]))
    return {
      repoRootRel: repo.rootRel,
      summary,
      status: await statusOnlyRepo(repo, request.signal)
    }
  }

  function selectedRepo(state, rootRel) {
    if (state.repos.length === 0) {
      throw new ApiError(422, 'git-unavailable', 'This workspace is not a Git repository.')
    }
    if (rootRel === undefined || rootRel === null) {
      if (state.selected === null) throw new ApiError(422, 'git-unavailable', 'This workspace is not a Git repository.')
      return state.selected
    }
    if (typeof rootRel !== 'string') throw badRequest('The repository identifier must be a string.')
    const repo = state.repos.find((candidate) => candidate.rootRel === rootRel)
    if (repo === undefined)
      throw validationFailed('The selected repository is no longer available. Refresh Source Control.')
    return repo
  }

  function assertGitPathExact(path) {
    if (isGitPath(path)) throw validationFailed('Paths inside .git are not supported.')
  }

  return {
    [API_METHODS.gitStatus]: status,
    [API_METHODS.gitDiff]: diff,
    [API_METHODS.gitStage]: stage,
    [API_METHODS.gitUnstage]: unstage,
    [API_METHODS.gitDiscard]: discard,
    [API_METHODS.gitCommit]: commit,
    [API_METHODS.gitLog]: log,
    [API_METHODS.gitShow]: show,
    [API_METHODS.gitBranches]: branches,
    [API_METHODS.gitBranchCreate]: branchCreate,
    [API_METHODS.gitBranchSwitch]: branchSwitch,
    [API_METHODS.gitFetch]: (request) => sync(request, 'fetch'),
    [API_METHODS.gitPull]: (request) => sync(request, 'pull'),
    [API_METHODS.gitPush]: (request) => sync(request, 'push')
  }
}
