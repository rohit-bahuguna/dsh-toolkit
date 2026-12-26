import { lstat, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import {
  ApiError,
  alreadyExists,
  badRequest,
  notDirectory,
  notFound,
  pathInvalid,
  pathOutsideWorkspace,
  permissionDenied
} from './wire.js'

const MAX_PATH_LENGTH = 4096

function errnoCode(error) {
  return error !== null && typeof error === 'object' ? error.code : undefined
}

function mapFsError(error, target) {
  const code = errnoCode(error)
  if (code === 'ENOENT') return notFound('The requested file or folder was not found.')
  if (code === 'EACCES' || code === 'EPERM') return permissionDenied(`Permission denied: ${target}`)
  if (code === 'ENOTDIR') return notDirectory()
  if (code === 'EISDIR') return new ApiError(400, 'is-directory', 'This is a folder, not a file.')
  if (code === 'EEXIST') return alreadyExists()
  return new ApiError(500, 'internal-error', 'DSH Code could not access the requested path.', { cause: error })
}

/**
 * Validate a workspace-relative path from the API.
 *
 * Empty and "." mean the workspace root when allowed. Absolute paths, NUL
 * bytes, backslashes, empty inner segments and any ".." segment are rejected
 * before the filesystem is touched.
 */
export function normalizeWorkspacePath(input, { allowRoot = true } = {}) {
  if (typeof input !== 'string') throw pathInvalid()
  if (input.length > MAX_PATH_LENGTH) throw pathInvalid('The path is too long.')
  if (input.includes('\0')) throw pathInvalid('The path contains a NUL byte.')
  if (input.includes('\\')) throw pathInvalid('Backslashes are not allowed in workspace paths.')
  if (isAbsolute(input) || input.startsWith('/')) {
    throw pathInvalid('The path must be relative to the workspace.')
  }
  if (input === '' || input === '.') {
    if (!allowRoot) throw pathInvalid('The workspace root is not a valid target for this operation.')
    return ''
  }
  const segments = input.split('/')
  if (segments.some((segment) => segment === '')) {
    throw pathInvalid('The path contains an empty segment.')
  }
  for (const segment of segments) {
    if (segment === '..') throw pathOutsideWorkspace()
    if (segment === '.') throw pathInvalid('The path contains an invalid segment.')
    if (segment.includes('\0')) throw pathInvalid('The path contains a NUL byte.')
  }
  return segments.join('/')
}

/** Whether `target` is the same as or below `root` (both absolute, no symlink resolution here). */
export function pathIsInside(root, target) {
  const rel = relative(root, target)
  return rel === '' || (rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel))
}

/**
 * Workspace path confinement for one canonical workspace root.
 *
 * Existing paths are checked through realpath so a symlink inside the
 * workspace cannot escape it. Write targets reject every symlink component
 * and reject the workspace root itself.
 */
export class WorkspacePaths {
  constructor(root) {
    if (typeof root !== 'string' || !isAbsolute(root)) {
      throw badRequest('The workspace root must be an absolute path.')
    }
    this.root = resolve(root)
  }

  static async create(root) {
    if (typeof root !== 'string' || !isAbsolute(root)) {
      throw badRequest('The workspace root must be an absolute path.')
    }
    let canonical
    try {
      canonical = await realpath(root)
    } catch (error) {
      throw mapFsError(error, root)
    }
    let info
    try {
      info = await lstat(canonical)
    } catch (error) {
      throw mapFsError(error, canonical)
    }
    if (!info.isDirectory()) {
      throw new ApiError(422, 'workspace-unavailable', 'The workspace path is not a folder.')
    }
    return new WorkspacePaths(canonical)
  }

  /** Absolute lexical path for a validated workspace-relative input. */
  absolute(input, options = {}) {
    const relativePath = normalizeWorkspacePath(input, options)
    const target = resolve(this.root, relativePath)
    if (!pathIsInside(this.root, target)) throw pathOutsideWorkspace()
    return { relativePath, path: target }
  }

  /**
   * Resolve an existing path and require its real target to stay in the
   * workspace. Symlinks resolving inside are allowed unless rejectSymlinks is set.
   */
  async existing(input, { allowRoot = true, rejectSymlinks = false } = {}) {
    const relativePath = normalizeWorkspacePath(input, { allowRoot })
    const target = resolve(this.root, relativePath)
    if (!pathIsInside(this.root, target)) throw pathOutsideWorkspace()
    if (rejectSymlinks) await this.assertNoSymlinkComponents(relativePath)
    let info
    try {
      info = await lstat(target)
    } catch (error) {
      throw mapFsError(error, target)
    }
    if (rejectSymlinks && info.isSymbolicLink()) {
      throw pathInvalid('Writing through a symbolic link is not allowed.')
    }
    let real
    try {
      real = await realpath(target)
    } catch (error) {
      if (errnoCode(error) === 'ENOENT') throw notFound('The symbolic link target does not exist.')
      throw mapFsError(error, target)
    }
    if (!pathIsInside(this.root, real)) {
      throw pathOutsideWorkspace('The path resolves outside the workspace.')
    }
    return { path: target, realPath: real, relative: relativePath, info, isSymlink: info.isSymbolicLink() }
  }

  /**
   * Resolve an existing target that may be written, deleted or renamed.
   * The workspace root and every symlink path are rejected.
   */
  async writable(input, { allowRoot = false } = {}) {
    const resolved = await this.existing(input, { allowRoot, rejectSymlinks: true })
    if (resolved.relative === '' && !allowRoot) {
      throw pathInvalid('The workspace root cannot be changed.')
    }
    return resolved
  }

  /**
   * Resolve a path that must not exist yet, verifying the nearest existing
   * parent remains inside the workspace and no existing component is a symlink.
   */
  async createTarget(input) {
    const relativePath = normalizeWorkspacePath(input, { allowRoot: false })
    const segments = relativePath.split('/')
    let current = this.root
    for (let index = 0; index < segments.length; index += 1) {
      const next = join(current, segments[index])
      if (!pathIsInside(this.root, next)) throw pathOutsideWorkspace()
      let info
      try {
        info = await lstat(next)
      } catch (error) {
        if (errnoCode(error) === 'ENOENT') {
          let parentReal
          try {
            parentReal = await realpath(current)
          } catch (cause) {
            throw mapFsError(cause, current)
          }
          if (!pathIsInside(this.root, parentReal)) throw pathOutsideWorkspace()
          return { path: join(current, ...segments.slice(index)), relative: relativePath, existingParent: current }
        }
        throw mapFsError(error, next)
      }
      if (index === segments.length - 1) throw alreadyExists()
      if (info.isSymbolicLink()) {
        throw pathInvalid('Creating entries through a symbolic link is not allowed.')
      }
      if (!info.isDirectory()) throw notDirectory('A parent path is not a folder.')
      current = next
    }
    throw pathInvalid()
  }

  /** Throw when any existing component of a relative path is a symlink. */
  async assertNoSymlinkComponents(relativePath) {
    if (relativePath === '') return
    let current = this.root
    for (const segment of relativePath.split('/')) {
      current = join(current, segment)
      if (!pathIsInside(this.root, current)) throw pathOutsideWorkspace()
      let info
      try {
        info = await lstat(current)
      } catch (error) {
        if (errnoCode(error) === 'ENOENT') return
        throw mapFsError(error, current)
      }
      if (info.isSymbolicLink()) {
        throw pathInvalid('Writing through a symbolic link is not allowed.')
      }
    }
  }
}

export { ApiError }
