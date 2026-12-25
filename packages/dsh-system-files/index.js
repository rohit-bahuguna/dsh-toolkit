/**
 * Host half of the system file manager.
 *
 * The browser talks to this file through the shared authenticated `/api`
 * fetch channel only. Connection admits those routes for the owner peer, so
 * this module deliberately owns no authentication state. All reads and writes
 * below use Node's filesystem APIs with the permissions of the Harness process.
 */
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { constants as fsConstants, createReadStream, createWriteStream } from 'node:fs'
import {
  access,
  lstat,
  mkdir,
  open,
  readdir,
  readlink,
  realpath,
  rename as renamePath,
  rm,
  stat,
  unlink,
  writeFile
} from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, extname, isAbsolute, join, parse, resolve, sep } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'

/** API namespace below `/api`. */
const API_PREFIX = '/api/file-manager'
/** Directory listing cap; the response reports when more children exist. */
const MAX_LIST_ENTRIES = 2000
/** Largest UTF-8 text page returned for a preview or opened in the editor. */
const MAX_TEXT_BYTES = 2 * 1024 * 1024
/** Largest write accepted from the browser editor. */
const MAX_WRITE_BYTES = 16 * 1024 * 1024
/** Largest one-file upload accepted through the streaming route. */
const MAX_UPLOAD_BYTES = 1024 * 1024 * 1024

const JSON_HEADERS = Object.freeze({ 'cache-control': 'no-store' })
const FILE_HEADERS = Object.freeze({
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "sandbox; default-src 'none'"
})

/** MIME types for preview and download responses; unknown types stay octet-stream. */
const MIME_TYPES = Object.freeze({
  '.7z': 'application/x-7z-compressed',
  '.aac': 'audio/aac',
  '.avi': 'video/x-msvideo',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.bz2': 'application/x-bzip2',
  '.c': 'text/x-c',
  '.conf': 'text/plain',
  '.cpp': 'text/x-c++src',
  '.css': 'text/css',
  '.csv': 'text/csv',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.eml': 'message/rfc822',
  '.env': 'text/plain',
  '.flac': 'audio/flac',
  '.gif': 'image/gif',
  '.go': 'text/x-go',
  '.gz': 'application/gzip',
  '.htm': 'text/html',
  '.html': 'text/html',
  '.ico': 'image/x-icon',
  '.ini': 'text/plain',
  '.jar': 'application/java-archive',
  '.java': 'text/x-java-source',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.jsx': 'text/plain',
  '.log': 'text/plain',
  '.m4a': 'audio/mp4',
  '.md': 'text/markdown',
  '.mdx': 'text/markdown',
  '.mkv': 'video/x-matroska',
  '.mjs': 'text/javascript',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.mpeg': 'video/mpeg',
  '.odp': 'application/vnd.oasis.opendocument.presentation',
  '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
  '.odt': 'application/vnd.oasis.opendocument.text',
  '.ogg': 'audio/ogg',
  '.ogv': 'video/ogg',
  '.pdf': 'application/pdf',
  '.php': 'text/x-php',
  '.png': 'image/png',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.py': 'text/x-python',
  '.rar': 'application/vnd.rar',
  '.rb': 'text/x-ruby',
  '.rs': 'text/x-rust',
  '.rtf': 'text/rtf',
  '.sh': 'text/x-shellscript',
  '.svg': 'image/svg+xml',
  '.tar': 'application/x-tar',
  '.toml': 'text/plain',
  '.ts': 'text/plain',
  '.tsx': 'text/plain',
  '.txt': 'text/plain',
  '.wav': 'audio/wav',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.xml': 'application/xml',
  '.xz': 'application/x-xz',
  '.yaml': 'text/yaml',
  '.yml': 'text/yaml',
  '.zip': 'application/zip'
})

/** One typed failure the route mapper knows how to turn into JSON. */
class FileManagerError extends Error {
  constructor(status, code, message, options) {
    super(message, options)
    this.name = 'FileManagerError'
    this.status = status
    this.code = code
  }
}

function sendJson(value, status = 200) {
  return Response.json(value, { status, headers: JSON_HEADERS })
}

function sendFailure(error) {
  return sendJson({ ok: false, error: { code: error.code, message: error.message } }, error.status)
}

function badRequest(message) {
  return new FileManagerError(400, 'bad-request', message)
}

function notFound(target, cause) {
  return new FileManagerError(404, 'not-found', `No such file or folder: ${target}`, { cause })
}

function permissionDenied(target, cause) {
  return new FileManagerError(403, 'permission-denied', `Permission denied: ${target}`, { cause })
}

function conflict(message) {
  return new FileManagerError(409, 'already-exists', message)
}

/** Map an OS failure to a stable local error response without exposing a stack. */
function explainError(error, target) {
  if (error instanceof FileManagerError) return error
  const code = error !== null && typeof error === 'object' ? error.code : undefined
  const message = error instanceof Error ? error.message : String(error)
  switch (code) {
    case 'ENOENT':
      return notFound(target, error)
    case 'EACCES':
    case 'EPERM':
      return permissionDenied(target, error)
    case 'ENOTDIR':
      return new FileManagerError(400, 'not-a-directory', `Not a folder: ${target}`, { cause: error })
    case 'EISDIR':
      return new FileManagerError(400, 'is-a-directory', `This is a folder, not a file: ${target}`, { cause: error })
    case 'EEXIST':
      return conflict('An item with this name already exists.')
    case 'ENOTEMPTY':
      return conflict('The folder is not empty.')
    case 'ENOSPC':
      return new FileManagerError(507, 'disk-full', 'There is no space left on the device.', { cause: error })
    case 'EROFS':
      return new FileManagerError(403, 'read-only', 'The filesystem is read-only.', { cause: error })
    case 'EINVAL':
      return badRequest('The name or path is not valid.')
    case 'EMFILE':
    case 'ENFILE':
      return new FileManagerError(503, 'too-many-files', 'The host has too many open files. Try again.', {
        cause: error
      })
    default:
      return new FileManagerError(500, 'internal', message, { cause: error })
  }
}

function permissionString(mode) {
  return (mode & 0o7777).toString(8).padStart(4, '0')
}

function mimeTypeFor(name) {
  return MIME_TYPES[extname(name).toLowerCase()] ?? 'application/octet-stream'
}

function previewKindFor(mime) {
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('audio/')) return 'audio'
  if (mime.startsWith('video/')) return 'video'
  if (mime === 'application/pdf') return 'pdf'
  return 'binary'
}

/** A readable Content-Disposition value for both ASCII and Unicode names. */
function contentDisposition(filename, disposition) {
  const fallback = (filename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_') || 'download').slice(0, 150)
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  )
  return `${disposition}; filename="${fallback}"; filename*=UTF-8''${encoded}`
}

function resolvePath(value, fallback) {
  if (value === undefined || value === null) {
    if (fallback !== undefined) return fallback
    throw badRequest('A folder or file path is required.')
  }
  if (typeof value !== 'string') throw badRequest('The path must be a string.')
  let input = value
  if (input === '') throw badRequest('The path must not be empty.')
  if (input.includes('\0')) throw badRequest('The path contains a NUL byte.')
  if (input === '~') input = homedir()
  else if (input.startsWith('~/')) input = join(homedir(), input.slice(2))
  if (!isAbsolute(input)) throw badRequest('The path must be absolute, or start with ~.')
  return resolve(input)
}

function entryName(value) {
  if (typeof value !== 'string') throw badRequest('The name must be a string.')
  if (value.length === 0) throw badRequest('The name must not be empty.')
  if (value === '.' || value === '..') throw badRequest('The name must not be "." or "..".')
  if (value.includes('/') || value.includes('\\')) throw badRequest('The name must be a single path segment.')
  // Confirming the absence of control characters is the purpose of this test.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) throw badRequest('The name contains a control character.')
  if (Buffer.byteLength(value) > 255) throw badRequest('The name is too long.')
  return value
}

function crumbsFor(target) {
  const root = parse(target).root
  const crumbs = [{ name: root, path: root }]
  if (target === root) return crumbs
  let current = root
  for (const part of target.slice(root.length).split(sep).filter(Boolean)) {
    current = join(current, part)
    crumbs.push({ name: part, path: current })
  }
  return crumbs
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

function compareEntries(left, right) {
  const rank = (entry) => (entry.type === 'directory' ? 0 : entry.type === 'file' ? 1 : 2)
  return (
    rank(left) - rank(right) || left.name.localeCompare(right.name, undefined, { numeric: true, sensitivity: 'base' })
  )
}

async function describeEntry(parent, dirent) {
  const fullPath = join(parent, dirent.name)
  let linkInfo
  try {
    linkInfo = await lstat(fullPath)
  } catch (error) {
    if (error?.code === 'ENOENT') return null
    if (error?.code === 'EACCES' || error?.code === 'EPERM') {
      return {
        name: dirent.name,
        path: fullPath,
        hidden: dirent.name.startsWith('.'),
        symbolic: dirent.isSymbolicLink(),
        type: dirent.isDirectory() ? 'directory' : dirent.isFile() ? 'file' : 'other',
        unreadable: true
      }
    }
    throw error
  }

  const entry = {
    name: dirent.name,
    path: fullPath,
    hidden: dirent.name.startsWith('.'),
    symbolic: linkInfo.isSymbolicLink()
  }
  let targetInfo = linkInfo
  if (entry.symbolic) {
    try {
      entry.linkTarget = await readlink(fullPath)
    } catch {
      /* target text is optional */
    }
    try {
      targetInfo = await stat(fullPath)
    } catch (error) {
      entry.broken = true
      entry.type = 'other'
      entry.size = linkInfo.size
      entry.mtimeMs = linkInfo.mtimeMs
      entry.permissions = permissionString(linkInfo.mode)
      entry.unreadable = error?.code === 'EACCES' || error?.code === 'EPERM'
      return entry
    }
  }
  entry.type = targetInfo.isDirectory() ? 'directory' : targetInfo.isFile() ? 'file' : 'other'
  if (!targetInfo.isDirectory()) entry.size = targetInfo.size
  entry.mtimeMs = targetInfo.mtimeMs
  entry.permissions = permissionString(targetInfo.mode)
  return entry
}

async function listDirectory(target) {
  const info = await stat(target)
  if (!info.isDirectory()) {
    throw new FileManagerError(400, 'not-a-directory', `Not a folder: ${target}`)
  }
  let dirents
  try {
    dirents = await readdir(target, { withFileTypes: true })
  } catch (error) {
    throw explainError(error, target)
  }
  dirents.sort((left, right) => left.name.localeCompare(right.name, undefined, { numeric: true, sensitivity: 'base' }))
  const truncated = dirents.length > MAX_LIST_ENTRIES
  const selected = dirents.slice(0, MAX_LIST_ENTRIES)
  let entries
  try {
    entries = (await mapLimit(selected, 32, (dirent) => describeEntry(target, dirent))).filter(Boolean)
  } catch (error) {
    throw explainError(error, target)
  }
  entries.sort(compareEntries)
  const root = parse(target).root
  return {
    path: target,
    parent: target === root ? null : dirname(target),
    crumbs: crumbsFor(target),
    home: homedir(),
    root,
    total: dirents.length,
    truncated,
    entries
  }
}

async function readTextPreview(target, info) {
  const readSize = Math.min(info.size, MAX_TEXT_BYTES + 1)
  const buffer = Buffer.alloc(readSize)
  let bytesRead = 0
  let handle
  try {
    handle = await open(target, 'r')
    if (readSize > 0) bytesRead = (await handle.read(buffer, 0, readSize, 0)).bytesRead
  } finally {
    await handle?.close()
  }
  const truncated = info.size > MAX_TEXT_BYTES || bytesRead > MAX_TEXT_BYTES
  const prefix = buffer.subarray(0, Math.min(bytesRead, MAX_TEXT_BYTES))
  if (prefix.includes(0)) return { preview: 'binary', text: undefined, truncated }
  try {
    const text = new TextDecoder('utf-8', { fatal: !truncated }).decode(prefix)
    return { preview: 'text', text, truncated }
  } catch {
    return { preview: 'binary', text: undefined, truncated }
  }
}

function uniqueNameParts(name) {
  const extension = extname(name)
  const base = extension.length > 0 ? name.slice(0, -extension.length) : name
  return { base, extension }
}

/** Open a new file with O_EXCL, choosing a numbered sibling when the name is taken. */
async function openUniqueFile(directory, requestedName) {
  const { base, extension } = uniqueNameParts(requestedName)
  for (let index = 0; index < 1000; index += 1) {
    const candidateName = index === 0 ? requestedName : `${base} (${index})${extension}`
    const candidatePath = join(directory, candidateName)
    const stream = createWriteStream(candidatePath, { flags: 'wx', mode: 0o666 })
    try {
      await once(stream, 'open')
      return { stream, path: candidatePath, name: candidateName }
    } catch (error) {
      if (error?.code === 'EEXIST') continue
      throw error
    }
  }
  throw new FileManagerError(409, 'name-unavailable', 'No available name was found for this upload.')
}

async function readJson(request) {
  let value
  try {
    value = await request.json()
  } catch (error) {
    throw new FileManagerError(400, 'bad-request', 'The request body must be valid JSON.', { cause: error })
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw badRequest('The request body must be a JSON object.')
  }
  return value
}

async function handleList(request) {
  const target = resolvePath(new URL(request.url).searchParams.get('path') ?? undefined, homedir())
  return sendJson({ ok: true, ...(await listDirectory(target)) })
}

async function handleRead(request) {
  const target = resolvePath(new URL(request.url).searchParams.get('path') ?? undefined)
  let info
  try {
    info = await stat(target)
  } catch (error) {
    throw explainError(error, target)
  }
  if (!info.isFile()) {
    throw new FileManagerError(400, 'not-a-file', `Not a regular file: ${target}`)
  }
  let linkInfo
  let linkTarget
  try {
    linkInfo = await lstat(target)
    if (linkInfo.isSymbolicLink()) linkTarget = await readlink(target)
  } catch {
    /* a missing link detail does not prevent the target from being read */
  }
  let textTask
  try {
    textTask = await readTextPreview(target, info)
  } catch (error) {
    throw explainError(error, target)
  }
  const mime = mimeTypeFor(target)
  const binary = textTask.preview === 'binary'
  return sendJson({
    ok: true,
    path: target,
    name: basename(target),
    size: info.size,
    mtimeMs: info.mtimeMs,
    permissions: permissionString(info.mode),
    mime,
    preview: binary ? previewKindFor(mime) : 'text',
    text: textTask.text,
    truncated: textTask.truncated,
    editable: !binary && !textTask.truncated,
    symbolic: linkInfo?.isSymbolicLink() ?? false,
    linkTarget
  })
}

async function handleCreate(request) {
  const body = await readJson(request)
  const directory = resolvePath(body.dir)
  const name = entryName(body.name)
  const kind = body.type
  if (kind !== 'file' && kind !== 'directory') throw badRequest('The item type must be "file" or "directory".')
  await stat(directory)
  const target = join(directory, name)
  try {
    if (kind === 'file') {
      await writeFile(target, '', { encoding: 'utf8', flag: 'wx' })
    } else {
      await mkdir(target)
    }
  } catch (error) {
    throw explainError(error, target)
  }
  const info = await stat(target)
  return sendJson({
    ok: true,
    path: target,
    name,
    type: kind,
    size: kind === 'file' ? info.size : undefined,
    mtimeMs: info.mtimeMs,
    permissions: permissionString(info.mode)
  })
}

async function handleWrite(request) {
  const body = await readJson(request)
  const target = resolvePath(body.path)
  if (typeof body.content !== 'string') throw badRequest('The file content must be a string.')
  if (Buffer.byteLength(body.content, 'utf8') > MAX_WRITE_BYTES) {
    throw new FileManagerError(413, 'content-too-large', 'The file is too large to save from the browser.')
  }
  let previous
  try {
    previous = await stat(target)
  } catch (error) {
    throw explainError(error, target)
  }
  if (!previous.isFile()) throw new FileManagerError(400, 'not-a-file', `Not a regular file: ${target}`)
  if (body.expectedMtimeMs !== undefined) {
    if (typeof body.expectedMtimeMs !== 'number' || !Number.isFinite(body.expectedMtimeMs)) {
      throw badRequest('expectedMtimeMs must be a number.')
    }
    if (Math.trunc(previous.mtimeMs) !== Math.trunc(body.expectedMtimeMs)) {
      throw new FileManagerError(409, 'conflict', 'This file changed on disk since it was opened.')
    }
  }
  try {
    await writeFile(target, body.content, 'utf8')
  } catch (error) {
    throw explainError(error, target)
  }
  const info = await stat(target)
  return sendJson({
    ok: true,
    path: target,
    size: info.size,
    mtimeMs: info.mtimeMs,
    permissions: permissionString(info.mode)
  })
}

async function handleRename(request) {
  const body = await readJson(request)
  const target = resolvePath(body.path)
  const name = entryName(body.name)
  const root = parse(target).root
  if (target === root) throw badRequest('The filesystem root cannot be renamed.')
  await lstat(target)
  const next = join(dirname(target), name)
  if (next === target) {
    return sendJson({ ok: true, path: target, previousPath: target, name })
  }
  let existing
  try {
    existing = await lstat(next)
  } catch (error) {
    if (error?.code !== 'ENOENT') throw explainError(error, next)
  }
  if (existing !== undefined) throw conflict('An item with this name already exists.')
  try {
    await renamePath(target, next)
  } catch (error) {
    throw explainError(error, target)
  }
  return sendJson({ ok: true, path: next, previousPath: target, name })
}

async function handleDelete(request) {
  const body = await readJson(request)
  const target = resolvePath(body.path)
  if (target === parse(target).root) {
    throw badRequest('The filesystem root cannot be deleted.')
  }
  let info
  try {
    info = await lstat(target)
  } catch (error) {
    throw explainError(error, target)
  }
  try {
    if (info.isDirectory() && !info.isSymbolicLink()) await rm(target, { recursive: true, force: false })
    else await unlink(target)
  } catch (error) {
    throw explainError(error, target)
  }
  return sendJson({ ok: true, path: target })
}

async function handleUpload(request) {
  const query = new URL(request.url).searchParams
  const directory = resolvePath(query.get('path') ?? undefined)
  const name = entryName(query.get('name') ?? undefined)
  const info = await stat(directory)
  if (!info.isDirectory()) throw new FileManagerError(400, 'not-a-directory', `Not a folder: ${directory}`)

  const { stream, path: target, name: finalName } = await openUniqueFile(directory, name)
  let total = 0
  const limiter = new Transform({
    transform(chunk, _encoding, callback) {
      total += chunk.byteLength
      if (total > MAX_UPLOAD_BYTES)
        callback(new FileManagerError(413, 'upload-too-large', 'The upload exceeds the 1 GiB limit.'))
      else callback(null, chunk)
    }
  })
  try {
    const source = request.body === null ? Readable.from([]) : Readable.fromWeb(request.body)
    await pipeline(source, limiter, stream, { signal: request.signal })
  } catch (error) {
    await unlink(target).catch(() => {})
    throw explainError(error, target)
  }
  const uploaded = await stat(target)
  return sendJson({
    ok: true,
    path: target,
    name: finalName,
    size: uploaded.size,
    mtimeMs: uploaded.mtimeMs,
    permissions: permissionString(uploaded.mode)
  })
}

async function archiveDirectory(request, target, originalName, logger) {
  let archiveRoot = target
  const linkInfo = await lstat(target)
  if (linkInfo.isSymbolicLink()) archiveRoot = await realpath(target)
  const entry = basename(archiveRoot) || '.'
  const directory = dirname(archiveRoot)
  const archive = spawn('tar', ['-czf', '-', '-C', directory, '--', entry], {
    stdio: ['ignore', 'pipe', 'ignore'],
    signal: request.signal
  })
  archive.on('error', (error) => {
    if (logger?.warn !== undefined) logger.warn('system-file-manager: tar failed', error)
  })
  try {
    await once(archive, 'spawn')
  } catch (error) {
    throw new FileManagerError(501, 'archive-unavailable', 'Folder downloads require the host tar command.', {
      cause: error
    })
  }
  archive.on('close', (code) => {
    if (code !== 0 && code !== null && !request.signal.aborted) {
      if (logger?.warn !== undefined) logger.warn(`system-file-manager: tar exited with code ${String(code)}`)
    }
  })
  return new Response(Readable.toWeb(archive.stdout), {
    headers: {
      'content-type': 'application/gzip',
      'content-disposition': contentDisposition(`${originalName}.tar.gz`, 'attachment'),
      ...FILE_HEADERS
    }
  })
}

async function handleDownload(request, ctx) {
  const query = new URL(request.url).searchParams
  const target = resolvePath(query.get('path') ?? undefined)
  const probe = query.get('probe') === '1'
  let info
  try {
    info = await stat(target)
  } catch (error) {
    throw explainError(error, target)
  }
  if (info.isDirectory()) {
    if (!(await tarCommandAvailable())) {
      throw new FileManagerError(501, 'archive-unavailable', 'Folder downloads require the host tar command.')
    }
    try {
      await access(target, fsConstants.R_OK | fsConstants.X_OK)
    } catch (error) {
      throw explainError(error, target)
    }
    if (probe) {
      return sendJson({ ok: true, path: target, name: `${basename(target)}.tar.gz`, type: 'directory' })
    }
    return archiveDirectory(request, target, basename(target), ctx.logger)
  }
  if (!info.isFile()) throw new FileManagerError(400, 'not-a-file', `Not a regular file: ${target}`)
  try {
    await access(target, fsConstants.R_OK)
  } catch (error) {
    throw explainError(error, target)
  }
  if (probe) {
    return sendJson({
      ok: true,
      path: target,
      name: basename(target),
      type: 'file',
      size: info.size,
      mime: mimeTypeFor(target)
    })
  }
  const disposition = query.get('download') === '1' ? 'attachment' : 'inline'
  return new Response(Readable.toWeb(createReadStream(target)), {
    headers: {
      'content-type': mimeTypeFor(target),
      'content-length': String(info.size),
      'content-disposition': contentDisposition(basename(target), disposition),
      ...FILE_HEADERS
    }
  })
}

async function respond(request, ctx, handler) {
  try {
    return await handler(request, ctx)
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 })
    const explained = explainError(error)
    if (explained.status >= 500 && ctx.logger?.error !== undefined) {
      ctx.logger.error('system-file-manager: request failed', explained.cause ?? error)
    }
    return sendFailure(explained)
  }
}

/** Cached check that the host has a usable `tar` command for folder downloads. */
let tarAvailability
function tarCommandAvailable() {
  if (tarAvailability === undefined) {
    tarAvailability = new Promise((resolve) => {
      let child
      try {
        child = spawn('tar', ['--version'], { stdio: 'ignore' })
      } catch {
        resolve(false)
        return
      }
      child.once('error', () => resolve(false))
      child.once('close', (code) => resolve(code === 0))
    })
  }
  return tarAvailability
}

const ROUTES = [
  { suffix: 'list', methods: ['GET'], requestBody: 'buffered', handler: handleList },
  { suffix: 'read', methods: ['GET'], requestBody: 'buffered', handler: handleRead },
  { suffix: 'download', methods: ['GET'], requestBody: 'buffered', handler: handleDownload },
  { suffix: 'create', methods: ['POST'], requestBody: 'buffered', handler: handleCreate },
  { suffix: 'write', methods: ['POST'], requestBody: 'buffered', handler: handleWrite },
  { suffix: 'rename', methods: ['POST'], requestBody: 'buffered', handler: handleRename },
  { suffix: 'delete', methods: ['POST'], requestBody: 'buffered', handler: handleDelete },
  { suffix: 'upload', methods: ['POST'], requestBody: 'streaming', handler: handleUpload }
]

/** Services required to mount the file routes. */
export const inject = ['connection']

/**
 * Mount the authenticated file routes while this bundle row is active.
 * @param ctx - Host context carrying the connection fetch registry.
 */
export function apply(ctx) {
  for (const route of ROUTES) {
    const path = `${API_PREFIX}/${route.suffix}`
    ctx.effect(
      () =>
        ctx.connection.fetch.register({
          path,
          methods: route.methods,
          requestBody: route.requestBody,
          fetch: (request) => respond(request, ctx, route.handler)
        }),
      `system-file-manager: ${path}`
    )
  }
}
