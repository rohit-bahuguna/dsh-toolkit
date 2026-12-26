/** Registry of the mounted Monaco editor for each session pane. */
const editors = new Map()

function keyFor(sessionId, pane) {
  return sessionId + '|' + pane
}

export function setPaneEditor(sessionId, pane, editor) {
  if (editor === null || editor === undefined) return
  editors.set(keyFor(sessionId, pane), editor)
}

export function clearPaneEditor(sessionId, pane, editor) {
  const key = keyFor(sessionId, pane)
  if (editors.get(key) === editor) editors.delete(key)
}

export function getPaneEditor(sessionId, pane) {
  return editors.get(keyFor(sessionId, pane)) ?? null
}
