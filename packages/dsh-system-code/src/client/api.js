import { API_PREFIX } from '../shared/protocol.js'
import { STRINGS } from './strings.js'

/** One failed DSH Code API call with an English message safe to show in the UI. */
export class DshCodeApiError extends Error {
  constructor(code, message, status = 0, options) {
    super(message, options)
    this.name = 'DshCodeApiError'
    this.code = code
    this.status = status
  }
}

function failureFromPayload(payload) {
  const error = payload !== null && typeof payload === 'object' ? payload.error : undefined
  if (error === null || typeof error !== 'object') return undefined
  const code = typeof error.code === 'string' && error.code.length > 0 ? error.code : 'http-error'
  const message = typeof error.message === 'string' && error.message.length > 0 ? error.message : STRINGS.requestFailed
  return { code, message }
}

/**
 * Build the same-origin API client for the owner-only /api/dsh-code routes.
 * Every call uses POST with a JSON body and the shared success/error envelope.
 */
export function createApiClient({
  fetchImpl = typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined,
  baseUrl = API_PREFIX
} = {}) {
  async function post(method, body, { signal } = {}) {
    if (typeof fetchImpl !== 'function') {
      throw new DshCodeApiError('network', STRINGS.networkError)
    }
    let response
    try {
      response = await fetchImpl(`${baseUrl}/${method}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        credentials: 'same-origin',
        signal
      })
    } catch (error) {
      if (error !== null && typeof error === 'object' && error.name === 'AbortError') throw error
      throw new DshCodeApiError('network', STRINGS.networkError, 0, { cause: error })
    }
    if (response.status === 401 || response.status === 403) {
      throw new DshCodeApiError('unauthorized', STRINGS.sessionExpired, response.status)
    }
    let payload
    try {
      payload = await response.json()
    } catch (error) {
      if (response.status === 401 || response.status === 403) {
        throw new DshCodeApiError('unauthorized', STRINGS.sessionExpired, response.status)
      }
      throw new DshCodeApiError('invalid-response', STRINGS.invalidResponse, response.status, { cause: error })
    }
    if (response.ok && payload !== null && typeof payload === 'object' && payload.ok === true) {
      return payload.value
    }
    const failure = failureFromPayload(payload)
    if (failure?.code === 'unauthorized') {
      throw new DshCodeApiError('unauthorized', STRINGS.sessionExpired, response.status)
    }
    throw new DshCodeApiError(
      failure?.code ?? 'http-error',
      failure?.message ?? (response.ok ? STRINGS.invalidResponse : STRINGS.requestFailed),
      response.status
    )
  }

  return { post }
}

export const api = createApiClient()
