import { constants } from 'node:fs'
import { access, stat } from 'node:fs/promises'
import { basename, isAbsolute, resolve } from 'node:path'
import { WorkspacePaths } from './paths.js'
import { ApiError, readJsonBody } from './wire.js'

const MAX_SESSION_ID_LENGTH = 512

function service(ctx, name) {
  if (ctx === null || typeof ctx !== 'object') return undefined
  if (typeof ctx.get === 'function') {
    try {
      const value = ctx.get(name)
      if (value !== undefined) return value
    } catch {
      /* optional service is unavailable: use the property fallback */
    }
  }
  return ctx[name]
}

/** Reject missing or control-character session identifiers before any lookup. */
export function validateSessionId(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > MAX_SESSION_ID_LENGTH) {
    throw new ApiError(400, 'validation-failed', 'A valid chat session id is required.')
  }
  if (value.trim().length === 0) {
    throw new ApiError(400, 'validation-failed', 'A valid chat session id is required.')
  }
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code < 0x20 || code === 0x7f) {
      throw new ApiError(400, 'validation-failed', 'A valid chat session id is required.')
    }
  }
  return value
}

/**
 * Resolve the workspace for one chat session host-side.
 *
 * Live sessions use the effective working directory exposed by DSH; an inactive
 * session falls back to the original project in its persisted header. The
 * client never supplies a filesystem path.
 */
export async function resolveSessionWorkspace(ctx, sessionId) {
  validateSessionId(sessionId)
  const sessions = service(ctx, 'sessions')
  const live = typeof sessions?.get === 'function' ? sessions.get(sessionId) : undefined
  let header = live?.header
  if (header === undefined || header === null) {
    const persistence = service(ctx, 'sessionPersistence')
    if (typeof persistence?.stat === 'function') {
      let stored
      try {
        stored = await persistence.stat(sessionId)
      } catch (error) {
        throw new ApiError(500, 'internal-error', 'DSH Code could not read the chat session.', { cause: error })
      }
      header = stored?.header
    }
  }
  if ((live === undefined || live === null) && (header === undefined || header === null)) {
    throw new ApiError(404, 'session-not-found', 'The chat session was not found. Open a chat session and try again.')
  }
  let root = header?.cwd
  if (live !== undefined && live !== null) {
    const workingDirectory = service(ctx, 'workingDirectory')
    if (typeof workingDirectory?.get === 'function') {
      try {
        const effective = workingDirectory.get(live)
        if (typeof effective === 'string' && effective.length > 0) root = effective
      } catch {
        /* keep the header project as the fallback */
      }
    }
  }
  if (typeof root !== 'string' || root.length === 0 || root.includes('\u0000') || !isAbsolute(root)) {
    throw new ApiError(
      422,
      'workspace-unavailable',
      'This chat session has no workspace folder. Select a workspace in DSH and try again.'
    )
  }
  const resolved = resolve(root)
  let info
  try {
    info = await stat(resolved)
  } catch (error) {
    const code = error !== null && typeof error === 'object' ? error.code : undefined
    if (code === 'ENOENT' || code === 'EACCES' || code === 'EPERM' || code === 'ENOTDIR') {
      throw new ApiError(
        422,
        'workspace-unavailable',
        'The workspace folder is missing or unreadable. Restore it or switch to another workspace.',
        { cause: error }
      )
    }
    throw new ApiError(500, 'internal-error', 'DSH Code could not inspect the workspace folder.', { cause: error })
  }
  if (!info.isDirectory()) {
    throw new ApiError(
      422,
      'workspace-unavailable',
      'The workspace path is not a folder. Select a valid workspace in DSH and try again.'
    )
  }
  try {
    await access(resolved, constants.R_OK | constants.X_OK)
  } catch (error) {
    throw new ApiError(
      422,
      'workspace-unavailable',
      'The workspace folder is missing or unreadable. Restore it or switch to another workspace.',
      { cause: error }
    )
  }
  return {
    sessionId,
    root: resolved,
    name: basename(resolved) || resolved,
    path: resolved,
    displayPath: resolved
  }
}

const guardCache = new Map()

/** Resolve a session workspace and return a cached realpath-confining guard. */
export async function resolveWorkspaceGuard(ctx, sessionId) {
  const workspace = await resolveSessionWorkspace(ctx, sessionId)
  let guard = guardCache.get(workspace.root)
  if (guard === undefined) {
    guard = await WorkspacePaths.create(workspace.root)
    guardCache.set(workspace.root, guard)
  }
  return { ...workspace, guard }
}

export function workspaceInfoValue(workspace) {
  return {
    sessionId: workspace.sessionId,
    name: workspace.name,
    path: workspace.path,
    displayPath: workspace.displayPath
  }
}

/** Build the workspace.info route handler for one host context. */
export function createWorkspaceInfoHandler(ctx) {
  return async (request) => {
    const body = await readJsonBody(request)
    if (typeof body.sessionId !== 'string') {
      throw new ApiError(400, 'validation-failed', 'A chat session id is required.')
    }
    const workspace = await resolveSessionWorkspace(ctx, body.sessionId)
    return workspaceInfoValue(workspace)
  }
}
