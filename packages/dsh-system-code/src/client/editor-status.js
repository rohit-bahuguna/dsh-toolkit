import { useSyncExternalStore } from 'react'

const positions = new Map()
const listeners = new Set()

function keyOf(sessionId, pane, tabId) {
  return sessionId + '|' + pane + '|' + tabId
}

function emit() {
  for (const listener of listeners) listener()
}

export function setEditorPosition(sessionId, pane, tabId, line, column) {
  if (typeof tabId !== 'string') return
  const key = keyOf(sessionId, pane, tabId)
  const current = positions.get(key)
  if (current !== undefined && current.line === line && current.column === column) return
  positions.set(key, { line, column })
  emit()
}

export function clearEditorPosition(sessionId, pane, tabId) {
  const key = keyOf(sessionId, pane, tabId)
  if (!positions.has(key)) return
  positions.delete(key)
  emit()
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useEditorPosition(sessionId, pane, tabId) {
  const key = tabId === undefined || tabId === null ? null : keyOf(sessionId, pane, tabId)
  return useSyncExternalStore(
    subscribe,
    () => (key === null ? null : (positions.get(key) ?? null)),
    () => null
  )
}
