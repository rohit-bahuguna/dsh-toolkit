/**
 * Host-side path and name validation for the Terminal file actions.
 *
 * Errors are typed so the route layer can turn invalid user input into a 400
 * without exposing internal exceptions. Validation is about input correctness,
 * not privilege separation: the routes themselves are owner-only.
 */
import { Buffer } from 'node:buffer'
import { homedir } from 'node:os'
import { isAbsolute, join, resolve } from 'node:path'

/** One invalid path or name supplied by the browser. */
export class PathInputError extends Error {
  constructor(message) {
    super(message)
    this.name = 'PathInputError'
  }
}

/**
 * Resolve a browser-supplied absolute path (or ~ / ~/...) to a host path.
 * @param {unknown} value
 * @param {string} [fallback]
 * @returns {string}
 */
export function resolveHostPath(value, fallback) {
  if (value === undefined || value === null) {
    if (fallback !== undefined) return fallback
    throw new PathInputError('A folder or file path is required.')
  }
  if (typeof value !== 'string') throw new PathInputError('The path must be a string.')
  let input = value
  if (input === '') throw new PathInputError('The path must not be empty.')
  if (input.includes('\0')) throw new PathInputError('The path contains a NUL byte.')
  if (input === '~') input = homedir()
  else if (input.startsWith('~/')) input = join(homedir(), input.slice(2))
  if (!isAbsolute(input)) throw new PathInputError('The path must be absolute, or start with ~.')
  return resolve(input)
}

/**
 * Validate one file or folder name (a single path segment).
 * @param {unknown} value
 * @returns {string}
 */
export function entryName(value) {
  if (typeof value !== 'string') throw new PathInputError('The name must be a string.')
  if (value.length === 0) throw new PathInputError('The name must not be empty.')
  if (value === '.' || value === '..') throw new PathInputError('The name must not be "." or "..".')
  if (value.includes('/') || value.includes('\\')) {
    throw new PathInputError('The name must be a single path segment.')
  }
  // Confirming the absence of control characters is the purpose of this test.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) throw new PathInputError('The name contains a control character.')
  if (Buffer.byteLength(value) > 255) throw new PathInputError('The name is too long.')
  return value
}

/**
 * Validate a browser-supplied relative path used by folder uploads.
 * Returns its path segments after rejecting traversal, empty segments and
 * control characters.
 * @param {unknown} value
 * @returns {string[]}
 */
export function relativeUploadSegments(value) {
  if (typeof value !== 'string') throw new PathInputError('The upload path must be a string.')
  if (value.length === 0) throw new PathInputError('The upload path must not be empty.')
  if (Buffer.byteLength(value) > 4096) throw new PathInputError('The upload path is too long.')
  const segments = value.split('/')
  if (segments.length > 128) throw new PathInputError('The upload path is too deep.')
  return segments.map((segment) => entryName(segment))
}
