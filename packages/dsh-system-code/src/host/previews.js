import { chmod, lstat, open, rename, stat, unlink } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { basename, extname, join, posix } from 'node:path'
import { randomBytes } from 'node:crypto'
import { LIMITS } from '../shared/protocol.js'
import { isGitPath } from '../shared/ignore.js'
import { ApiError, alreadyExists, badRequest, isDirectory, notFound, validationFailed } from './wire.js'
import { normalizeWorkspacePath } from './paths.js'
import { resolveWorkspaceGuard } from './workspace.js'
import { authenticate, requestUrl, sendFailure, sendJson, sendMethodNotAllowed } from './http.js'

const PREVIEW_TYPES = Object.freeze({
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf'
})

const PREVIEW_HEADERS = Object.freeze({
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox"
})

function disposition(kind, fileName) {
  const ascii = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_')
  return kind + '; filename="' + ascii + "\"; filename*=UTF-8''" + encodeURIComponent(fileName)
}

function relativeQuery(url, { allowRoot = false } = {}) {
  const value = url.searchParams.get('path')
  if (typeof value !== 'string') throw badRequest('A file path is required.')
  const relative = normalizeWorkspacePath(value, { allowRoot })
  if (isGitPath(relative)) throw validationFailed('Paths inside .git are not available in the workbench.')
  return relative
}

function streamResponse(req, res, filePath, size, headers) {
  res.writeHead(200, { ...headers, 'content-length': String(size) })
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  const stream = createReadStream(filePath)
  stream.on('error', () => {
    if (!res.headersSent)
      sendFailure({ logger: undefined }, res, new ApiError(500, 'internal-error', 'The file could not be streamed.'))
    else res.destroy()
  })
  res.on('close', () => {
    if (!stream.destroyed) stream.destroy()
  })
  stream.pipe(res)
}

async function resolveTarget(ctx, url) {
  const sessionId = url.searchParams.get('sessionId')
  if (typeof sessionId !== 'string' || sessionId.length === 0) throw badRequest('A chat session id is required.')
  const relative = relativeQuery(url)
  const workspace = await resolveWorkspaceGuard(ctx, sessionId)
  const resolved = await workspace.guard.existing(relative, { allowRoot: false })
  const info = resolved.info.isSymbolicLink() ? await stat(resolved.realPath) : resolved.info
  return { relative, resolved, info, workspace }
}

export function createPreviewHandlers(ctx) {
  async function previewFile(req, res) {
    if (!authenticate(ctx, req, res)) return
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendMethodNotAllowed(res, 'GET, HEAD')
      return
    }
    try {
      const url = requestUrl(req)
      const { relative, resolved, info } = await resolveTarget(ctx, url)
      if (info.isDirectory()) throw isDirectory('This is a folder, not a file.')
      if (!info.isFile()) throw validationFailed('This item cannot be previewed.')
      const contentType = PREVIEW_TYPES[extname(relative).toLowerCase()]
      if (contentType === undefined) throw validationFailed('This file type cannot be previewed.')
      if (info.size > LIMITS.PDF_BYTES) {
        throw new ApiError(413, 'file-too-large', 'This file is too large to preview.')
      }
      streamResponse(req, res, resolved.realPath, info.size, {
        ...PREVIEW_HEADERS,
        'content-type': contentType,
        'content-disposition': disposition('inline', basename(relative))
      })
    } catch (error) {
      sendFailure(ctx, res, error)
    }
  }

  async function download(req, res) {
    if (!authenticate(ctx, req, res)) return
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendMethodNotAllowed(res, 'GET, HEAD')
      return
    }
    try {
      const url = requestUrl(req)
      const { relative, resolved, info } = await resolveTarget(ctx, url)
      if (info.isDirectory()) throw isDirectory('Folders cannot be downloaded. Download a single file.')
      if (!info.isFile()) throw validationFailed('This item cannot be downloaded.')
      streamResponse(req, res, resolved.realPath, info.size, {
        'content-type': 'application/octet-stream',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        'content-disposition': disposition('attachment', basename(relative))
      })
    } catch (error) {
      sendFailure(ctx, res, error)
    }
  }

  async function upload(req, res) {
    if (!authenticate(ctx, req, res)) return
    if (req.method !== 'POST') {
      sendMethodNotAllowed(res, 'POST')
      return
    }
    let tempPath
    let handle
    try {
      const url = requestUrl(req)
      const sessionId = url.searchParams.get('sessionId')
      if (typeof sessionId !== 'string' || sessionId.length === 0) throw badRequest('A chat session id is required.')
      const relative = relativeQuery(url)
      const overwrite = url.searchParams.get('overwrite') === '1' || url.searchParams.get('overwrite') === 'true'
      const workspace = await resolveWorkspaceGuard(ctx, sessionId)
      const guard = workspace.guard
      await guard.assertNoSymlinkComponents(relative)
      const target = join(guard.root, relative)
      let existed = false
      let mode = 0o644
      let targetInfo
      try {
        targetInfo = await lstat(target)
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error
      }
      if (targetInfo !== undefined) {
        if (targetInfo.isSymbolicLink()) throw validationFailed('Writing through a symbolic link is not allowed.')
        if (targetInfo.isDirectory()) throw isDirectory('A folder with this name already exists.')
        if (!overwrite) throw alreadyExists('A file with this name already exists. Confirm overwrite to replace it.')
        mode = targetInfo.mode & 0o777
        existed = true
      }
      const parentRelative = posix.dirname(relative)
      let parentReal
      if (parentRelative === '.') {
        parentReal = guard.root
      } else {
        const parent = await guard.existing(parentRelative, { allowRoot: true })
        const parentInfo = parent.info.isSymbolicLink() ? await stat(parent.realPath) : parent.info
        if (!parentInfo.isDirectory()) throw notFound('The destination folder does not exist.')
        parentReal = parent.realPath
      }
      const declared = req.headers['content-length']
      if (declared !== undefined) {
        const length = Number(declared)
        if (Number.isFinite(length) && length > LIMITS.UPLOAD_BYTES) {
          throw new ApiError(413, 'file-too-large', 'Uploads are limited to 100 MiB per file.')
        }
      }
      tempPath = join(parentReal, '.dsh-code-upload-' + randomBytes(8).toString('hex') + '.tmp')
      handle = await open(tempPath, 'wx', mode)
      let total = 0
      for await (const chunk of req) {
        total += chunk.length
        if (total > LIMITS.UPLOAD_BYTES) {
          throw new ApiError(413, 'file-too-large', 'Uploads are limited to 100 MiB per file.')
        }
        await handle.write(chunk)
      }
      await handle.close()
      handle = undefined
      await chmod(tempPath, mode)
      if (!existed) {
        try {
          await lstat(target)
          throw alreadyExists('A file with this name already exists. Confirm overwrite to replace it.')
        } catch (error) {
          if (error instanceof ApiError) throw error
          if (error?.code !== 'ENOENT') throw error
        }
      }
      await rename(tempPath, target)
      tempPath = undefined
      sendJson(res, 200, {
        ok: true,
        value: { path: relative, name: basename(relative), size: total, overwritten: existed }
      })
    } catch (error) {
      if (handle !== undefined) await handle.close().catch(() => {})
      if (tempPath !== undefined) await unlink(tempPath).catch(() => {})
      sendFailure(ctx, res, error)
    }
  }

  return { previewFile, download, upload }
}
