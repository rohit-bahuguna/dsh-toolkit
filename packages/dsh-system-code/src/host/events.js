import { watch } from 'node:fs'
import { ApiError, badRequest } from './wire.js'
import { authenticate, requestUrl, sendFailure, sendMethodNotAllowed, writeSse } from './http.js'
import { resolveWorkspaceGuard } from './workspace.js'

const DEBOUNCE_MS = 300
const HEARTBEAT_MS = 25000
const GIT_METADATA = new Set([
  'HEAD',
  'index',
  'packed-refs',
  'MERGE_HEAD',
  'REBASE_HEAD',
  'CHERRY_PICK_HEAD',
  'ORIG_HEAD',
  'FETCH_HEAD',
  'BISECT_HEAD'
])

function gitMetadataType(filename) {
  if (filename === null || filename === undefined) return null
  const value = String(filename).replace(/\\/g, '/')
  let relative = null
  if (value.startsWith('.git/')) relative = value.slice(5)
  else {
    const marker = value.lastIndexOf('/.git/')
    if (marker !== -1) relative = value.slice(marker + 6)
  }
  if (relative === null || relative.length === 0) return null
  if (relative.startsWith('refs/')) return 'git'
  return GIT_METADATA.has(relative) ? 'git' : null
}

function isUnderGit(filename) {
  if (filename === null || filename === undefined) return false
  const value = String(filename).replace(/\\/g, '/')
  return value === '.git' || value.startsWith('.git/') || value.includes('/.git/') || value.endsWith('/.git')
}

export function createEventsHandler(ctx) {
  const rooms = new Map()

  function closeRoom(root) {
    const room = rooms.get(root)
    if (room === undefined) return
    rooms.delete(root)
    if (room.timer !== null) clearTimeout(room.timer)
    if (room.heartbeat !== null) clearInterval(room.heartbeat)
    try {
      room.watcher?.close()
    } catch {
      /* already closed */
    }
    for (const client of room.clients) {
      try {
        if (!client.writableEnded) client.end()
      } catch {
        /* client already gone */
      }
    }
    room.clients.clear()
  }

  function flush(root) {
    const room = rooms.get(root)
    if (room === undefined) return
    room.timer = null
    const types = [...room.types]
    room.types.clear()
    for (const type of types) {
      for (const client of room.clients) writeSse(client, 'change', { type })
    }
  }

  function schedule(root, type) {
    const room = rooms.get(root)
    if (room === undefined) return
    room.types.add(type)
    if (room.timer !== null) return
    room.timer = setTimeout(() => flush(root), DEBOUNCE_MS)
  }

  function roomFor(root) {
    const existing = rooms.get(root)
    if (existing !== undefined) return existing
    const room = {
      clients: new Set(),
      types: new Set(),
      timer: null,
      heartbeat: null,
      watcher: null
    }
    let watcher
    try {
      watcher = watch(root, { recursive: true, encoding: 'utf8' }, (_event, filename) => {
        const gitType = gitMetadataType(filename)
        if (gitType !== null) {
          schedule(root, 'git')
          return
        }
        if (isUnderGit(filename)) return
        schedule(root, 'fs')
      })
    } catch {
      throw new ApiError(500, 'internal-error', 'The workspace could not be watched for changes.')
    }
    watcher.on('error', () => closeRoom(root))
    watcher.unref?.()
    room.watcher = watcher
    room.heartbeat = setInterval(() => {
      for (const client of room.clients) {
        if (!client.writableEnded) {
          try {
            client.write(': keep-alive\n\n')
          } catch {
            /* the request close handler removes the client */
          }
        }
      }
    }, HEARTBEAT_MS)
    room.heartbeat.unref?.()
    rooms.set(root, room)
    return room
  }

  function closeAll() {
    for (const root of [...rooms.keys()]) closeRoom(root)
  }

  async function handler(req, res) {
    if (!authenticate(ctx, req, res)) return
    if (req.method !== 'GET') {
      sendMethodNotAllowed(res, 'GET')
      return
    }
    try {
      const url = requestUrl(req)
      const sessionId = url.searchParams.get('sessionId')
      if (typeof sessionId !== 'string' || sessionId.length === 0) {
        throw badRequest('A chat session id is required.')
      }
      const workspace = await resolveWorkspaceGuard(ctx, sessionId)
      const room = roomFor(workspace.root)
      res.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-store, no-transform',
        connection: 'keep-alive',
        'x-accel-buffering': 'no',
        'x-content-type-options': 'nosniff'
      })
      res.write(': connected\n\n')
      room.clients.add(res)
      const cleanup = () => {
        room.clients.delete(res)
        if (room.clients.size === 0) closeRoom(workspace.root)
      }
      req.on('close', cleanup)
      res.on('close', cleanup)
      req.on('error', cleanup)
      res.on('error', cleanup)
    } catch (error) {
      sendFailure(ctx, res, error)
    }
  }

  handler.close = closeAll
  return handler
}
