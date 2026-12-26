import { createReadStream } from 'node:fs'
import { readFile, realpath, stat } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { randomBytes } from 'node:crypto'
import { ApiError, badRequest, notFound } from './wire.js'
import { authenticate, requestUrl, sendFailure, sendMethodNotAllowed } from './http.js'

const require = createRequire(import.meta.url)
const assetRoots = new Map()
let viewerTemplate

const MIME_TYPES = Object.freeze({
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.bcmap': 'application/octet-stream',
  '.pfb': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8',
  '.html': 'text/html; charset=utf-8'
})

async function packageRoot(packageName, subdirectory) {
  const key = packageName + ':' + subdirectory
  if (assetRoots.has(key)) return assetRoots.get(key)
  let resolved
  try {
    resolved = require.resolve(packageName + '/package.json')
  } catch {
    throw new ApiError(500, 'internal-error', 'A local workbench asset package is missing.')
  }
  const root = await realpath(join(dirname(resolved), subdirectory))
  const value = { root, real: root }
  assetRoots.set(key, value)
  return value
}

function inside(root, target) {
  const rel = relative(root, target)
  return rel === '' || (rel !== '..' && !rel.startsWith('..') && !rel.startsWith('/'))
}

function decodedRelative(url, prefix) {
  const pathname = url.pathname
  if (!pathname.startsWith(prefix + '/')) throw notFound('The requested asset was not found.')
  const encoded = pathname.slice(prefix.length + 1)
  let decoded
  try {
    decoded = decodeURIComponent(encoded)
  } catch {
    throw badRequest('The asset path is not valid.')
  }
  if (decoded.length === 0 || decoded.includes('\0') || decoded.includes('\\')) {
    throw notFound('The requested asset was not found.')
  }
  const segments = decoded.split('/')
  if (segments.some((segment) => segment === '' || segment === '.' || segment === '..')) {
    throw badRequest('The asset path is not valid.')
  }
  return { decoded, segments }
}

async function serveFile(req, res, root, segments, { cache = 'private, max-age=3600' } = {}) {
  const target = resolve(root.real, ...segments)
  if (!inside(root.real, target)) throw badRequest('The asset path is not valid.')
  let real
  try {
    real = await realpath(target)
  } catch (error) {
    if (error?.code === 'ENOENT') throw notFound('The requested asset was not found.')
    throw error
  }
  if (!inside(root.real, real)) throw badRequest('The asset path is not valid.')
  const info = await stat(real)
  if (!info.isFile()) throw notFound('The requested asset was not found.')
  const contentType = MIME_TYPES[extname(real).toLowerCase()] ?? 'application/octet-stream'
  res.writeHead(200, {
    'content-type': contentType,
    'content-length': String(info.size),
    'cache-control': cache,
    'x-content-type-options': 'nosniff'
  })
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  const stream = createReadStream(real)
  stream.on('error', () => {
    if (!res.headersSent) {
      sendFailure({ logger: undefined }, res, new ApiError(500, 'internal-error', 'The asset could not be streamed.'))
    } else {
      res.destroy()
    }
  })
  res.on('close', () => {
    if (!stream.destroyed) stream.destroy()
  })
  stream.pipe(res)
}

async function getViewerTemplate() {
  if (viewerTemplate !== undefined) return viewerTemplate
  viewerTemplate = await readFile(new URL('./pdf-viewer.html', import.meta.url), 'utf8')
  return viewerTemplate
}

async function serveViewer(req, res) {
  const template = await getViewerTemplate()
  const nonce = randomBytes(16).toString('base64')
  const html = template.split('__CSP_NONCE__').join(nonce)
  const body = Buffer.from(html, 'utf8')
  res.writeHead(200, {
    'content-type': 'text/html; charset=utf-8',
    'content-length': String(body.length),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    'content-security-policy':
      "default-src 'none'; script-src 'self' 'nonce-" +
      nonce +
      "' 'wasm-unsafe-eval'; style-src 'self' 'nonce-" +
      nonce +
      "'; worker-src 'self' blob:; connect-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"
  })
  if (req.method === 'HEAD') {
    res.end()
    return
  }
  res.end(body)
}

function methodAllowed(req, res) {
  if (req.method === 'GET' || req.method === 'HEAD') return true
  sendMethodNotAllowed(res, 'GET, HEAD')
  return false
}

export function createAssetHandlers(ctx) {
  async function monaco(req, res) {
    if (!authenticate(ctx, req, res)) return
    if (!methodAllowed(req, res)) return
    try {
      const url = requestUrl(req)
      const { segments } = decodedRelative(url, '/dsh-code/monaco')
      if (segments[0] !== 'vs') throw notFound('The requested asset was not found.')
      const root = await packageRoot('monaco-editor', 'min')
      await serveFile(req, res, root, segments)
    } catch (error) {
      sendFailure(ctx, res, error)
    }
  }

  async function pdfjs(req, res) {
    if (!authenticate(ctx, req, res)) return
    if (!methodAllowed(req, res)) return
    try {
      const url = requestUrl(req)
      if (url.pathname === '/dsh-code/pdfjs/viewer.html') {
        await serveViewer(req, res)
        return
      }
      const { decoded, segments } = decodedRelative(url, '/dsh-code/pdfjs')
      const allowed = ['build/', 'cmaps/', 'standard_fonts/', 'image_decoders/']
      if (!allowed.some((prefix) => decoded.startsWith(prefix))) {
        throw notFound('The requested asset was not found.')
      }
      const root = await packageRoot('pdfjs-dist', '')
      await serveFile(req, res, root, segments)
    } catch (error) {
      sendFailure(ctx, res, error)
    }
  }

  return { monaco, pdfjs }
}
