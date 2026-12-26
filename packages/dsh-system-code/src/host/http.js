import { explainError, failureEnvelope } from './wire.js'

const PLAIN_HEADERS = {
  'content-type': 'text/plain; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff'
}

/** Apply DSH's browser/API trust fence and require the owner Peer. */
export function authenticate(ctx, req, res) {
  let admission
  try {
    admission = ctx.connection.admit(req)
  } catch {
    admission = { rejection: 401 }
  }
  if (!('rejection' in admission)) {
    if (admission.peer !== undefined && admission.peer.principal?.kind === 'owner') return true
    res.writeHead(403, PLAIN_HEADERS)
    res.end('forbidden')
    return false
  }
  res.writeHead(admission.rejection, PLAIN_HEADERS)
  res.end(admission.rejection === 401 ? 'unauthorized' : 'forbidden')
  return false
}

export function sendJson(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8')
  if (!res.headersSent) {
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'content-length': String(body.length),
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    })
  }
  res.end(body)
}

export function sendFailure(ctx, res, error) {
  const known = explainError(error)
  if (known.status >= 500 && ctx.logger?.error !== undefined) {
    ctx.logger.error('dsh-code: stream request failed', known.code, known.message)
  }
  if (res.headersSent) {
    res.end()
    return
  }
  sendJson(res, known.status, failureEnvelope(known))
}

export function requestUrl(req) {
  return new URL(req.url ?? '/', 'http://dsh.internal')
}

export function sendMethodNotAllowed(res, allow) {
  res.writeHead(405, { ...PLAIN_HEADERS, allow })
  res.end('method not allowed')
}

export function writeSse(res, event, data) {
  if (res.destroyed || res.writableEnded) return
  res.write('event: ' + event + '\ndata: ' + JSON.stringify(data) + '\n\n')
}
