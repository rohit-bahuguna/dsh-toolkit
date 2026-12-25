/**
 * Host half of the system terminal bundle.
 *
 * The browser terminal itself uses the built-in terminal controller over the
 * authenticated Remote gateway. The folder picker's file actions use these
 * owner-only routes on the shared connection fetch channel for listing,
 * creating and uploading items on the host filesystem.
 */
import { once } from 'node:events'
import { createWriteStream } from 'node:fs'
import { lstat, mkdir, readdir, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, dirname, extname, isAbsolute, join, parse, relative, resolve, sep } from 'node:path'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { entryName, PathInputError, relativeUploadSegments, resolveHostPath } from './host-paths.js'

/** API namespace below /api. */
const API_PREFIX = '/api/system-terminal'
/** Directory listing cap; the response reports when more children exist. */
const MAX_LIST_ENTRIES = 2000
/** Largest one-file upload accepted through the streaming route. */
const MAX_UPLOAD_BYTES = 1024 * 1024 * 1024

const JSON_HEADERS = Object.freeze({ 'cache-control': 'no-store' })

/** One typed failure the route mapper knows how to turn into JSON. */
class TerminalFilesError extends Error {
  constructor(status, code, message, options) {
    super(message, options)
    this.name = 'TerminalFilesError'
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
  return new TerminalFilesError(400, 'bad-request', message)
}

function notFound(target, cause) {
  return new TerminalFilesError(404, 'not-found', `No such file or folder: ${target}`, { cause })
}

function permissionDenied(target, cause) {
  return new TerminalFilesError(403, 'permission-denied', `Permission denied: ${target}`, { cause })
}

function conflict(message) {
  return new TerminalFilesError(409, 'already-exists', message)
}

/** Map an OS failure to a stable local error response without exposing a stack. */
function explainError(error, target) {
  if (error instanceof TerminalFilesError) return error
  const code = error !== null && typeof error === 'object' ? error.code : undefined
  const message = error instanceof Error ? error.message : String(error)
  switch (code) {
    case 'ENOENT':
      return notFound(target, error)
    case 'EACCES':
    case 'EPERM':
      return permissionDenied(target, error)
    case 'ENOTDIR':
      return new TerminalFilesError(400, 'not-a-directory', `Not a folder: ${target}`, { cause: error })
    case 'EISDIR':
      return new TerminalFilesError(400, 'is-a-directory', `This is a folder, not a file: ${target}`, { cause: error })
    case 'EEXIST':
      return conflict('An item with this name already exists.')
    case 'ENOTEMPTY':
      return conflict('The folder is not empty.')
    case 'ENOSPC':
      return new TerminalFilesError(507, 'disk-full', 'There is no space left on the device.', { cause: error })
    case 'EROFS':
      return new TerminalFilesError(403, 'read-only', 'The filesystem is read-only.', { cause: error })
    case 'EINVAL':
      return badRequest('The name or path is not valid.')
    case 'EMFILE':
    case 'ENFILE':
      return new TerminalFilesError(503, 'too-many-files', 'The host has too many open files. Try again.', {
        cause: error
      })
    default:
      return new TerminalFilesError(500, 'internal', message, { cause: error })
  }
}

function pathFrom(value, fallback) {
  try {
    return resolveHostPath(value, fallback)
  } catch (error) {
    if (error instanceof PathInputError) throw badRequest(error.message)
    throw error
  }
}

function nameFrom(value) {
  try {
    return entryName(value)
  } catch (error) {
    if (error instanceof PathInputError) throw badRequest(error.message)
    throw error
  }
}

function relativeSegmentsFrom(value) {
  try {
    return relativeUploadSegments(value)
  } catch (error) {
    if (error instanceof PathInputError) throw badRequest(error.message)
    throw error
  }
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
  let info
  try {
    info = await lstat(fullPath)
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
    symbolic: info.isSymbolicLink()
  }
  let targetInfo = info
  if (entry.symbolic) {
    try {
      targetInfo = await stat(fullPath)
    } catch {
      entry.type = 'other'
      entry.broken = true
      entry.size = info.size
      entry.mtimeMs = info.mtimeMs
      return entry
    }
  }
  entry.type = targetInfo.isDirectory() ? 'directory' : targetInfo.isFile() ? 'file' : 'other'
  if (entry.type === 'file') entry.size = targetInfo.size
  entry.mtimeMs = targetInfo.mtimeMs
  return entry
}

async function listDirectory(target) {
  const info = await stat(target)
  if (!info.isDirectory()) {
    throw new TerminalFilesError(400, 'not-a-directory', `Not a folder: ${target}`)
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

async function readJson(request) {
  let value
  try {
    value = await request.json()
  } catch (error) {
    throw new TerminalFilesError(400, 'bad-request', 'The request body must be valid JSON.', { cause: error })
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw badRequest('The request body must be a JSON object.')
  }
  return value
}

async function directoryInfo(target) {
  let info
  try {
    info = await stat(target)
  } catch (error) {
    throw explainError(error, target)
  }
  if (!info.isDirectory()) {
    throw new TerminalFilesError(400, 'not-a-directory', `Not a folder: ${target}`)
  }
  return info
}

async function handleList(request) {
  const target = pathFrom(new URL(request.url).searchParams.get('path') ?? undefined, homedir())
  return sendJson({ ok: true, ...(await listDirectory(target)) })
}

async function handleCreate(request) {
  const body = await readJson(request)
  const directory = pathFrom(body.dir)
  const name = nameFrom(body.name)
  const kind = body.type
  if (kind !== 'file' && kind !== 'directory') throw badRequest('The item type must be "file" or "directory".')
  await directoryInfo(directory)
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
    mtimeMs: info.mtimeMs
  })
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
      if (error?.code === 'EEXIST') {
        stream.destroy()
        continue
      }
      throw explainError(error, candidatePath)
    }
  }
  throw new TerminalFilesError(409, 'name-unavailable', 'No available name was found for this upload.')
}

async function streamUpload(request, target, stream, directory) {
  let total = 0
  const limiter = new Transform({
    transform(chunk, _encoding, callback) {
      total += chunk.byteLength
      if (total > MAX_UPLOAD_BYTES) {
        callback(new TerminalFilesError(413, 'upload-too-large', 'The upload exceeds the 1 GiB limit.'))
      } else callback(null, chunk)
    }
  })
  try {
    const source = request.body === null ? Readable.from([]) : Readable.fromWeb(request.body)
    await pipeline(source, limiter, stream, { signal: request.signal })
  } catch (error) {
    await unlink(target).catch(() => {})
    throw explainError(error, directory)
  }
  return stat(target)
}

async function handleUpload(request) {
  const query = new URL(request.url).searchParams
  const directory = pathFrom(query.get('path') ?? undefined)
  await directoryInfo(directory)

  const relativeRaw = query.get('relative')
  if (relativeRaw !== null) {
    const segments = relativeSegmentsFrom(relativeRaw)
    const target = resolve(directory, ...segments)
    const inside = relative(directory, target)
    if (inside === '' || inside.startsWith('..') || isAbsolute(inside)) {
      throw badRequest('The upload path must stay inside the selected folder.')
    }
    try {
      await mkdir(dirname(target), { recursive: true })
    } catch (error) {
      throw explainError(error, dirname(target))
    }
    let stream
    try {
      stream = createWriteStream(target, { flags: 'wx', mode: 0o666 })
      await once(stream, 'open')
    } catch (error) {
      stream?.destroy()
      throw explainError(error, target)
    }
    const uploaded = await streamUpload(request, target, stream, target)
    return sendJson({
      ok: true,
      path: target,
      name: basename(target),
      size: uploaded.size,
      mtimeMs: uploaded.mtimeMs
    })
  }

  const name = nameFrom(query.get('name') ?? undefined)
  const opened = await openUniqueFile(directory, name)
  const uploaded = await streamUpload(request, opened.path, opened.stream, opened.path)
  return sendJson({
    ok: true,
    path: opened.path,
    name: opened.name,
    size: uploaded.size,
    mtimeMs: uploaded.mtimeMs
  })
}

async function respond(request, ctx, handler) {
  try {
    return await handler(request, ctx)
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 })
    const explained = explainError(error)
    if (explained.status >= 500 && ctx.logger?.error !== undefined) {
      ctx.logger.error('system-terminal: request failed', explained.cause ?? error)
    }
    return sendFailure(explained)
  }
}

const ROUTES = [
  { suffix: 'list', methods: ['GET'], requestBody: 'buffered', handler: handleList },
  { suffix: 'create', methods: ['POST'], requestBody: 'buffered', handler: handleCreate },
  { suffix: 'upload', methods: ['POST'], requestBody: 'streaming', handler: handleUpload }
]

/** Services required to mount the file action routes. */
export const inject = ['connection']

/**
 * Mount the authenticated Terminal file action routes.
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
      `system-terminal: ${path}`
    )
  }
}
