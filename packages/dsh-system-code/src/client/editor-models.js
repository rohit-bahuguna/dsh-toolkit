import { languageForPath } from '../shared/language.js'

/** Monaco models cached by tab id so drafts and undo history survive remounts. */
const entries = new Map()

export function modelEntry(tabId) {
  return entries.get(tabId)
}

export function ensureFileModel(sessionId, tab, monaco) {
  const existing = entries.get(tab.id)
  if (existing !== undefined) {
    existing.pendingDispose = false
    return existing
  }
  const language = tab.language ?? languageForPath(tab.path)
  const path = tab.path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
  const uri = monaco.Uri.parse('inmemory://dsh-code/' + encodeURIComponent(sessionId) + '/' + path)
  const model = monaco.editor.createModel(tab.content ?? '', language, uri)
  model.setEOL(monaco.editor.EndOfLineSequence.LF)
  const entry = {
    model,
    savedVersion: model.getAlternativeVersionId(),
    savedContent: tab.content ?? '',
    attached: 0,
    pendingDispose: false
  }
  entries.set(tab.id, entry)
  return entry
}

function disposeEntry(tabId) {
  const entry = entries.get(tabId)
  if (entry === undefined) return
  entries.delete(tabId)
  try {
    entry.model.dispose()
  } catch {
    /* editor already disposed the model */
  }
}

export function disposeTabModel(tabId) {
  const entry = entries.get(tabId)
  if (entry === undefined) return
  entry.pendingDispose = true
  if (entry.attached === 0) disposeEntry(tabId)
}

export function attachModel(tabId) {
  const entry = entries.get(tabId)
  if (entry === undefined) return
  entry.attached += 1
}

export function detachModel(tabId) {
  const entry = entries.get(tabId)
  if (entry === undefined) return
  entry.attached = Math.max(0, entry.attached - 1)
  if (entry.pendingDispose && entry.attached === 0) disposeEntry(tabId)
}

export function isTabModelDirty(tabId) {
  const entry = entries.get(tabId)
  if (entry === undefined) return false
  return entry.model.getAlternativeVersionId() !== entry.savedVersion
}

export function modelValue(tabId) {
  return entries.get(tabId)?.model.getValue()
}

export function modelVersion(tabId) {
  return entries.get(tabId)?.model.getAlternativeVersionId()
}

export function setModelSavedVersion(tabId, version, content) {
  const entry = entries.get(tabId)
  if (entry === undefined) return
  entry.savedVersion = version
  if (typeof content === 'string') entry.savedContent = content
}

export function discardModelChanges(tabId) {
  const entry = entries.get(tabId)
  if (entry === undefined) return undefined
  entry.model.setValue(entry.savedContent)
  entry.savedVersion = entry.model.getAlternativeVersionId()
  return entry.savedContent
}

export function markModelSaved(tabId) {
  const entry = entries.get(tabId)
  if (entry !== undefined) entry.savedVersion = entry.model.getAlternativeVersionId()
}

export function reloadModelFromDisk(tabId, content) {
  const entry = entries.get(tabId)
  if (entry === undefined) return false
  entry.model.setValue(content)
  entry.savedVersion = entry.model.getAlternativeVersionId()
  entry.savedContent = content
  return true
}
