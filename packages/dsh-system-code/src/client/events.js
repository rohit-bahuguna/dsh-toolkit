import { STREAM_PREFIX } from '../shared/protocol.js'

/**
 * Client-side refresh triggers. DSH Code refreshes on window focus and
 * visibility changes and subscribes to the authenticated workspace event feed
 * while the workbench is visible. Every listener, stream and timer is removed
 * by the returned disposer; a failed EventSource falls back to polling.
 */
export function subscribeFocusRefresh(
  callback,
  { windowRef = globalThis.window, documentRef = globalThis.document, delayMs = 250 } = {}
) {
  if (windowRef === undefined || documentRef === undefined) return () => {}
  let timer
  const schedule = () => {
    if (documentRef.visibilityState !== 'visible') return
    if (timer !== undefined) windowRef.clearTimeout(timer)
    timer = windowRef.setTimeout(() => {
      timer = undefined
      callback()
    }, delayMs)
  }
  windowRef.addEventListener('focus', schedule)
  documentRef.addEventListener('visibilitychange', schedule)
  return () => {
    if (timer !== undefined) windowRef.clearTimeout(timer)
    timer = undefined
    windowRef.removeEventListener('focus', schedule)
    documentRef.removeEventListener('visibilitychange', schedule)
  }
}

export function subscribeWorkspaceEvents({
  sessionId,
  onEvent,
  EventSourceImpl = globalThis.EventSource,
  windowRef = globalThis.window,
  documentRef = globalThis.document,
  pollMs = 5000,
  reconnectInitialMs = 10000,
  reconnectMaxMs = 60000
}) {
  const noop = () => {}
  if (typeof sessionId !== 'string' || sessionId.length === 0) return noop
  if (windowRef === undefined || documentRef === undefined) return noop
  let closed = false
  let source = null
  let pollTimer = undefined
  let reconnectTimer = undefined
  let reconnectDelay = reconnectInitialMs
  const visible = () => documentRef.visibilityState !== 'hidden'
  const url = STREAM_PREFIX + '/events?sessionId=' + encodeURIComponent(sessionId)

  function clearPolling() {
    if (pollTimer !== undefined) {
      windowRef.clearInterval(pollTimer)
      pollTimer = undefined
    }
  }

  function clearReconnect() {
    if (reconnectTimer !== undefined) {
      windowRef.clearTimeout(reconnectTimer)
      reconnectTimer = undefined
    }
  }

  function detachSource() {
    if (source !== null) {
      const current = source
      source = null
      try {
        current.onerror = null
        current.onopen = null
        current.removeEventListener('change', onMessage)
        current.close()
      } catch {
        /* already closed */
      }
    }
  }

  function stopAll() {
    detachSource()
    clearPolling()
    clearReconnect()
  }

  function onMessage(event) {
    let data
    try {
      data = JSON.parse(event.data)
    } catch {
      data = { type: 'fs' }
    }
    const type = data !== null && typeof data === 'object' && typeof data.type === 'string' ? data.type : 'fs'
    if (!closed) onEvent({ type, fallback: false })
  }

  function pollOnce() {
    if (closed || !visible()) return
    onEvent({ type: 'poll', fallback: true })
  }

  function ensurePolling() {
    if (closed || !visible() || pollTimer !== undefined) return
    pollOnce()
    pollTimer = windowRef.setInterval(pollOnce, pollMs)
  }

  function scheduleReconnect() {
    if (closed || !visible() || source !== null || reconnectTimer !== undefined) return
    if (typeof EventSourceImpl !== 'function') return
    const delay = reconnectDelay
    reconnectDelay = Math.min(reconnectMaxMs, reconnectDelay * 2)
    reconnectTimer = windowRef.setTimeout(() => {
      reconnectTimer = undefined
      if (closed || !visible() || source !== null) return
      connect(true)
    }, delay)
  }

  function connect(reconnecting) {
    if (closed || !visible()) return
    if (typeof EventSourceImpl !== 'function') {
      ensurePolling()
      return
    }
    let next
    try {
      next = new EventSourceImpl(url)
    } catch {
      ensurePolling()
      scheduleReconnect()
      return
    }
    source = next
    next.addEventListener('change', onMessage)
    next.onopen = () => {
      if (closed || source !== next) return
      reconnectDelay = reconnectInitialMs
      clearReconnect()
      if (pollTimer !== undefined) {
        clearPolling()
        onEvent({ type: 'resume', fallback: false })
      } else if (reconnecting === true) {
        onEvent({ type: 'resume', fallback: false })
      }
    }
    next.onerror = () => {
      if (closed || source !== next) return
      detachSource()
      if (!visible()) return
      ensurePolling()
      scheduleReconnect()
    }
  }

  const onVisibility = () => {
    if (closed) return
    stopAll()
    reconnectDelay = reconnectInitialMs
    if (visible()) {
      onEvent({ type: 'resume', fallback: false })
      connect(false)
    }
  }

  documentRef.addEventListener('visibilitychange', onVisibility)
  connect(false)

  return () => {
    closed = true
    stopAll()
    documentRef.removeEventListener('visibilitychange', onVisibility)
  }
}
