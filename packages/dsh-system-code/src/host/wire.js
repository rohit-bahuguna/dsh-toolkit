import { LIMITS } from '../shared/protocol.js'

/** One typed failure the API maps to a safe English envelope. */
export class ApiError extends Error {
  constructor(status, code, message, options) {
    super(message, options)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export const JSON_HEADERS = Object.freeze({
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff'
})

const decoder = new TextDecoder('utf-8', { fatal: true })

/** Build one JSON response with the shared no-store headers. */
export function jsonResponse(value, status = 200) {
  return Response.json(value, { status, headers: JSON_HEADERS })
}

export function successEnvelope(value) {
  return { ok: true, value }
}

export function failureEnvelope(error) {
  return { ok: false, error: { code: error.code, message: error.message } }
}

export function success(value) {
  return jsonResponse(successEnvelope(value))
}

export function failure(error) {
  return jsonResponse(failureEnvelope(error), error.status)
}

export function badRequest(message) {
  return new ApiError(400, 'validation-failed', message)
}

export function validationFailed(message) {
  return new ApiError(422, 'validation-failed', message)
}

export function tooLarge(message) {
  return new ApiError(413, 'request-too-large', message ?? 'The request body is too large.')
}

export function notFound(message = 'The requested item was not found.') {
  return new ApiError(404, 'not-found', message)
}

export function permissionDenied(message = 'Permission denied.') {
  return new ApiError(403, 'permission-denied', message)
}

export function alreadyExists(message = 'An item with this name already exists.') {
  return new ApiError(409, 'already-exists', message)
}

export function isDirectory(message = 'This is a directory, not a file.') {
  return new ApiError(400, 'is-directory', message)
}

export function notDirectory(message = 'This is not a directory.') {
  return new ApiError(400, 'not-directory', message)
}

export function pathInvalid(message = 'The path is not valid.') {
  return new ApiError(400, 'path-invalid', message)
}

export function pathOutsideWorkspace(message = 'The path is outside the workspace.') {
  return new ApiError(403, 'path-outside-workspace', message)
}

export function conflict(message) {
  return new ApiError(409, 'revision-conflict', message)
}

/**
 * Read a bounded JSON object from a Fetch request.
 *
 * The connection bridge passes streaming bodies before buffering, so this
 * reader enforces the 4 MiB project limit itself and cancels as soon as it is
 * crossed. Only a JSON object is accepted; arrays and scalars are invalid
 * request bodies for this API.
 */
export async function readJsonBody(request, limit = LIMITS.REQUEST_BODY_BYTES) {
  const contentType = (request.headers.get('content-type') ?? '').toLowerCase()
  if (!contentType.startsWith('application/json')) {
    throw badRequest('Requests must use the application/json content type.')
  }
  const declared = request.headers.get('content-length')
  if (declared !== null) {
    const length = Number(declared)
    if (Number.isFinite(length) && length > limit) {
      throw tooLarge(`The request body exceeds the ${formatBytes(limit)} limit.`)
    }
  }
  const body = request.body
  if (body === null) throw badRequest('The request body must be valid JSON.')
  const reader = body.getReader()
  const chunks = []
  let total = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      if (value === undefined) continue
      total += value.byteLength
      if (total > limit) {
        await reader.cancel().catch(() => {})
        throw tooLarge(`The request body exceeds the ${formatBytes(limit)} limit.`)
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  const bytes = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  let text
  try {
    text = decoder.decode(bytes)
  } catch {
    throw badRequest('The request body must be valid UTF-8 JSON.')
  }
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    throw badRequest('The request body must be valid JSON.')
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw badRequest('The request body must be a JSON object.')
  }
  return parsed
}

function formatBytes(value) {
  if (value % (1024 * 1024) === 0) return `${value / (1024 * 1024)} MiB`
  if (value % 1024 === 0) return `${value / 1024} KiB`
  return `${value} bytes`
}

/** Translate an unexpected failure into a typed error without exposing internals. */
export function explainError(error) {
  if (error instanceof ApiError) return error
  if (error instanceof TypeError && error.name === 'TimeoutError') {
    return new ApiError(500, 'internal-error', 'The host operation timed out.')
  }
  const code = error !== null && typeof error === 'object' ? error.code : undefined
  switch (code) {
    case 'ENOENT':
      return notFound('The requested file or folder was not found.')
    case 'EACCES':
    case 'EPERM':
      return permissionDenied()
    case 'EISDIR':
      return isDirectory()
    case 'ENOTDIR':
      return notDirectory()
    case 'EEXIST':
      return alreadyExists()
    case 'ENOSPC':
      return new ApiError(500, 'internal-error', 'There is no space left on the host device.')
    case 'EROFS':
      return new ApiError(403, 'permission-denied', 'The filesystem is read-only.')
    case 'EMFILE':
    case 'ENFILE':
      return new ApiError(500, 'internal-error', 'The host has too many open files. Try again.')
    default:
      return new ApiError(500, 'internal-error', 'DSH Code could not complete the request on the host.')
  }
}

/**
 * Wrap a JSON route handler with the shared envelope, error mapping and
 * request cancellation behavior.
 */
export function apiEndpoint(ctx, handler) {
  return async (request) => {
    try {
      return success(await handler(request))
    } catch (error) {
      if (request.signal.aborted) return new Response(null, { status: 499 })
      const explained = explainError(error)
      if (explained.status >= 500 && ctx?.logger?.error !== undefined) {
        ctx.logger.error('dsh-code: API request failed', error)
      }
      return failure(explained)
    }
  }
}
