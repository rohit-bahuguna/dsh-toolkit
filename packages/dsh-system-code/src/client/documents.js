import { API_METHODS, LIMITS } from '../shared/protocol.js'
import { languageForPath } from '../shared/language.js'
import { api, DshCodeApiError } from './api.js'
import { pushErrorToast, pushToast, settingsStore } from './state.js'
import {
  closeTabState,
  focusTab,
  getSessionState,
  noteSessionRefresh,
  openTabRecord,
  setActiveView,
  setExplorerReveal,
  splitEditorState,
  updateSession,
  updateTab
} from './session.js'
import { choiceDialog, confirmDialog, promptDialog } from './dialogs.js'
import { baseName, dirName, isSameOrDescendant, joinPath, replacePathPrefix } from './paths.js'
import { isOfficePath, previewKindForPath } from './preview-types.js'
import {
  discardModelChanges,
  disposeTabModel,
  isTabModelDirty,
  modelEntry,
  reloadModelFromDisk,
  setModelSavedVersion
} from './editor-models.js'
import { downloadUrl, uploadUrl } from './urls.js'
import { STRINGS, t } from './strings.js'

let revealSequence = 0

function tabOf(sessionId, tabId) {
  return getSessionState(sessionId).tabs.find((candidate) => candidate.id === tabId)
}

function failMessage(error) {
  return error !== null && typeof error === 'object' && typeof error.message === 'string'
    ? error.message
    : STRINGS.requestFailed
}

export function hasUnsavedEdits(tabId, tab) {
  if (tab.kind !== 'file') return false
  if (modelEntry(tabId) !== undefined) return isTabModelDirty(tabId)
  return tab.dirty === true
}

/** Called by editor surfaces after Monaco reports a document change. */
export function syncTabDirty(sessionId, tabId) {
  const tab = tabOf(sessionId, tabId)
  if (tab === undefined || tab.kind !== 'file') return
  const dirty = hasUnsavedEdits(tabId, tab)
  if (tab.dirty !== dirty) updateTab(sessionId, tabId, { ...tab, dirty })
}

function targetPane(sessionId, requested) {
  if (requested !== undefined) return requested
  const state = getSessionState(sessionId)
  return state.split.enabled ? state.activePane : 'primary'
}

function applyReadToTab(sessionId, tabId, data) {
  const current = tabOf(sessionId, tabId)
  if (current === undefined) return
  const entry = modelEntry(tabId)
  if (data.binary) {
    if (entry !== undefined) disposeTabModel(tabId)
  } else if (entry !== undefined) {
    reloadModelFromDisk(tabId, data.content ?? '')
  }
  updateTab(sessionId, tabId, {
    ...current,
    size: data.size,
    mtimeMs: data.mtimeMs,
    binary: data.binary === true,
    tooLarge: data.tooLarge === true,
    truncated: data.truncated === true,
    encoding: data.encoding ?? 'utf-8',
    eol: data.eol ?? 'lf',
    eolMixed: data.eolMixed === true,
    bom: data.bom === true,
    readOnly: data.readOnly === true,
    reason: data.reason,
    content: data.binary ? undefined : data.content,
    revision: data.revision,
    language: languageForPath(current.path),
    loading: false,
    error: null,
    dirty: false,
    diskChanged: false,
    deleted: false
  })
}

async function loadFileTab(sessionId, tabId) {
  const tab = tabOf(sessionId, tabId)
  if (tab === undefined) return { ok: false }
  updateTab(sessionId, tabId, (current) => ({ ...current, loading: true, error: null }))
  try {
    const data = await api.post(API_METHODS.fsRead, { sessionId, path: tab.path })
    applyReadToTab(sessionId, tabId, data)
    return { ok: true, value: data }
  } catch (error) {
    if (error?.name === 'AbortError') return { ok: false, aborted: true }
    const message = failMessage(error)
    const current = tabOf(sessionId, tabId)
    if (current !== undefined) {
      updateTab(sessionId, tabId, { ...current, loading: false, error: message })
    }
    return { ok: false, error: message }
  }
}

/** Open a workspace text file in a tab, reusing an existing file tab. */
export async function openFile(sessionId, path, { line, column, pane } = {}) {
  const state = getSessionState(sessionId)
  const existing = state.tabs.find((tab) => tab.kind === 'file' && tab.path === path)
  let tabId
  if (existing !== undefined) {
    tabId = existing.id
    focusTab(sessionId, tabId)
    if (line !== undefined) {
      revealSequence += 1
      updateTab(sessionId, tabId, {
        ...existing,
        reveal: { line: Math.max(1, line), column: Math.max(1, column ?? 1), nonce: revealSequence }
      })
    }
    if (existing.loading || existing.revision === null || existing.revision === undefined) {
      await loadFileTab(sessionId, tabId)
    }
    return tabId
  }
  const record = {
    key: 'file:' + path,
    kind: 'file',
    path,
    title: baseName(path),
    language: languageForPath(path),
    content: undefined,
    revision: null,
    size: 0,
    mtimeMs: 0,
    binary: false,
    tooLarge: false,
    truncated: false,
    encoding: 'utf-8',
    eol: 'lf',
    eolMixed: false,
    bom: false,
    readOnly: false,
    reason: undefined,
    loading: true,
    error: null,
    dirty: false,
    diskChanged: false,
    deleted: false
  }
  tabId = openTabRecord(sessionId, record, { pane: targetPane(sessionId, pane) })
  if (line !== undefined) {
    revealSequence += 1
    updateTab(sessionId, tabId, (tab) => ({
      ...tab,
      reveal: { line: Math.max(1, line), column: Math.max(1, column ?? 1), nonce: revealSequence }
    }))
  }
  await loadFileTab(sessionId, tabId)
  return tabId
}

export async function reloadTabFromDisk(sessionId, tabId) {
  const tab = tabOf(sessionId, tabId)
  if (tab === undefined) return { ok: false }
  try {
    const data = await api.post(API_METHODS.fsRead, { sessionId, path: tab.path })
    applyReadToTab(sessionId, tabId, data)
    return { ok: true, value: data }
  } catch (error) {
    const message = failMessage(error)
    const current = tabOf(sessionId, tabId)
    if (current !== undefined) {
      updateTab(sessionId, tabId, { ...current, loading: false, error: message })
    }
    return { ok: false, error: message }
  }
}

function updateSavedTab(sessionId, tabId, content, sentVersion, value, latest) {
  setModelSavedVersion(tabId, sentVersion, content)
  const current = tabOf(sessionId, tabId)
  if (current === undefined) return { ok: true, value, closed: true }
  const dirty = isTabModelDirty(tabId)
  updateTab(sessionId, tabId, {
    ...current,
    revision: value.revision ?? current.revision,
    size: value.size ?? current.size,
    mtimeMs: value.mtimeMs ?? current.mtimeMs,
    content,
    eol: latest === undefined ? current.eol : latest.eol,
    eolMixed: latest === undefined ? current.eolMixed : latest.eolMixed === true,
    bom: latest === undefined ? current.bom : latest.bom === true,
    dirty,
    diskChanged: false,
    deleted: false,
    error: null
  })
  noteSessionRefresh(sessionId)
  pushToast({ text: t('savedFileToast', { name: baseName(current.path) }), tone: 'success' })
  return { ok: true, value }
}

async function resolveSaveConflict(sessionId, tabId, content, sentVersion) {
  const tab = tabOf(sessionId, tabId)
  if (tab === undefined) return { ok: false }
  const choice = await choiceDialog({
    title: STRINGS.saveConflictTitle,
    body: STRINGS.fileChangedOnDisk,
    closeValue: null,
    choices: [
      { value: 'reload', label: STRINGS.reloadFromDisk, tone: 'primary' },
      { value: 'overwrite', label: STRINGS.overwrite, tone: 'danger' },
      { value: null, label: STRINGS.cancel, tone: 'secondary' }
    ]
  })
  if (choice === 'reload') {
    const result = await reloadTabFromDisk(sessionId, tabId)
    return { ok: false, reloaded: result.ok, cancelled: !result.ok }
  }
  if (choice !== 'overwrite') return { ok: false, cancelled: true }
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let latest
    try {
      latest = await api.post(API_METHODS.fsRead, { sessionId, path: tab.path })
    } catch (error) {
      const message = failMessage(error)
      pushErrorToast(t('saveFailed', { name: baseName(tab.path), message }))
      return { ok: false, error: message }
    }
    if (latest.binary || latest.tooLarge || latest.readOnly) {
      pushErrorToast(STRINGS.fileReadOnlyToast)
      return { ok: false, error: STRINGS.fileReadOnlyToast }
    }
    try {
      const value = await api.post(API_METHODS.fsSave, {
        sessionId,
        path: tab.path,
        content,
        revision: latest.revision
      })
      return updateSavedTab(sessionId, tabId, content, sentVersion, value, latest)
    } catch (error) {
      if (error?.code === 'revision-conflict' && attempt === 0) continue
      const message = failMessage(error)
      pushErrorToast(t('saveFailed', { name: baseName(tab.path), message }))
      return { ok: false, error: message }
    }
  }
  return { ok: false, error: STRINGS.requestFailed }
}

/** Save the active editable file if it has unsaved changes. */
export function revealFileAtLine(sessionId, tabId, line, column = 1) {
  revealSequence += 1
  updateTab(sessionId, tabId, (current) => ({
    ...current,
    reveal: {
      line: Math.max(1, line),
      column: Math.max(1, column),
      nonce: revealSequence
    }
  }))
}

export async function saveTab(sessionId, tabId) {
  const tab = tabOf(sessionId, tabId)
  if (tab === undefined || tab.kind !== 'file') return { ok: false, cancelled: true }
  if (tab.readOnly || tab.binary || tab.tooLarge) {
    pushErrorToast(STRINGS.fileReadOnlyToast)
    return { ok: false, error: STRINGS.fileReadOnlyToast }
  }
  const entry = modelEntry(tabId)
  if (entry === undefined) return { ok: false, error: STRINGS.requestFailed }
  if (!isTabModelDirty(tabId)) return { ok: true, noop: true }
  const content = entry.model.getValue()
  const sentVersion = entry.model.getAlternativeVersionId()
  try {
    const value = await api.post(API_METHODS.fsSave, {
      sessionId,
      path: tab.path,
      content,
      revision: tab.revision
    })
    return updateSavedTab(sessionId, tabId, content, sentVersion, value)
  } catch (error) {
    if (error?.code === 'revision-conflict') {
      updateTab(sessionId, tabId, (current) => ({ ...current, diskChanged: true }))
      return resolveSaveConflict(sessionId, tabId, content, sentVersion)
    }
    const message = failMessage(error)
    pushErrorToast(t('saveFailed', { name: baseName(tab.path), message }))
    return { ok: false, error: message }
  }
}

/** Reload clean tabs, mark dirty ones, and detect deletions from disk. */
export async function refreshOpenTabs(sessionId) {
  const tabs = getSessionState(sessionId).tabs.filter(
    (tab) => tab.kind === 'file' && !tab.loading && tab.revision !== null && tab.revision !== undefined
  )
  for (const snapshot of tabs) {
    if (tabOf(sessionId, snapshot.id) === undefined) continue
    let data
    try {
      data = await api.post(API_METHODS.fsRead, { sessionId, path: snapshot.path })
    } catch (error) {
      if (error?.code === 'not-found') {
        const current = tabOf(sessionId, snapshot.id)
        if (current !== undefined && !current.deleted) {
          updateTab(sessionId, snapshot.id, { ...current, deleted: true, diskChanged: true })
        }
      }
      continue
    }
    const current = tabOf(sessionId, snapshot.id)
    if (current === undefined) continue
    const changed = current.revision !== data.revision || current.size !== data.size || current.mtimeMs !== data.mtimeMs
    if (!changed) {
      if (current.deleted || current.diskChanged) {
        updateTab(sessionId, snapshot.id, { ...current, deleted: false, diskChanged: false })
      }
      continue
    }
    if (hasUnsavedEdits(snapshot.id, current)) {
      if (!current.diskChanged) updateTab(sessionId, snapshot.id, { ...current, diskChanged: true })
      continue
    }
    applyReadToTab(sessionId, snapshot.id, data)
  }
}

/** Discard unsaved edits in one file tab, returning it to its last saved content. */
export function discardTabChanges(sessionId, tabId) {
  const tab = tabOf(sessionId, tabId)
  if (tab === undefined || tab.kind !== 'file') return false
  const content = discardModelChanges(tabId)
  updateTab(sessionId, tabId, (current) => ({
    ...current,
    content: content === undefined ? current.content : content,
    dirty: false,
    diskChanged: false,
    deleted: false,
    error: null
  }))
  noteSessionRefresh(sessionId)
  return true
}

async function resolveDirtyTabs(sessionId, body) {
  const state = getSessionState(sessionId)
  const dirtyIds = state.tabs.filter((tab) => tab.kind === 'file' && hasUnsavedEdits(tab.id, tab)).map((tab) => tab.id)
  for (const tabId of dirtyIds) {
    const tab = tabOf(sessionId, tabId)
    if (tab === undefined) continue
    const choice = await choiceDialog({
      title: t('closeDirtyTitle', { name: tab.title }),
      body,
      closeValue: null,
      choices: [
        { value: 'save', label: STRINGS.save, tone: 'primary' },
        { value: 'discard', label: STRINGS.discard, tone: 'danger' },
        { value: null, label: STRINGS.cancel, tone: 'secondary' }
      ]
    })
    if (choice === 'save') {
      const result = await saveTab(sessionId, tabId)
      if (!result.ok) return false
    } else if (choice === 'discard') {
      discardTabChanges(sessionId, tabId)
    } else {
      return false
    }
  }
  return true
}

/** Prompt for unsaved drafts before opening the session in another browser tab. */
export function prepareNewTab(sessionId) {
  return resolveDirtyTabs(sessionId, STRINGS.switchDirtyBody)
}

/** Prompt for unsaved drafts before hiding/closing the workbench. */
export function prepareCloseWorkbench(sessionId) {
  return resolveDirtyTabs(sessionId, STRINGS.closeDirtyBody)
}

export async function closeTab(sessionId, tabId) {
  let tab = tabOf(sessionId, tabId)
  if (tab === undefined) return true
  if (hasUnsavedEdits(tabId, tab)) {
    const choice = await choiceDialog({
      title: t('closeDirtyTitle', { name: tab.title }),
      body: STRINGS.closeDirtyBody,
      closeValue: null,
      choices: [
        { value: 'save', label: STRINGS.save, tone: 'primary' },
        { value: 'discard', label: STRINGS.discard, tone: 'danger' },
        { value: null, label: STRINGS.cancel, tone: 'secondary' }
      ]
    })
    if (choice === 'save') {
      const result = await saveTab(sessionId, tabId)
      if (!result.ok) return false
    } else if (choice !== 'discard') {
      return false
    }
    tab = tabOf(sessionId, tabId)
    if (tab === undefined) return true
  }
  if (tab.kind === 'file') disposeTabModel(tabId)
  closeTabState(sessionId, tabId)
  return true
}

export async function closeTabs(sessionId, tabIds) {
  for (const tabId of tabIds) {
    if (tabOf(sessionId, tabId) === undefined) continue
    const closed = await closeTab(sessionId, tabId)
    if (!closed) return false
  }
  return true
}

/* ---------- Diff and commit tabs ---------- */

export function diffTabKey(repoRootRel, mode, path, oldPath, commit) {
  return 'diff:' + (repoRootRel ?? '') + ':' + mode + ':' + path + ':' + (oldPath ?? '') + ':' + (commit ?? '')
}

export async function openDiffTab(sessionId, options) {
  const {
    path,
    oldPath = null,
    mode,
    commit = null,
    repoRootRel = null,
    conflict = false,
    status = undefined,
    title
  } = options
  const key = diffTabKey(repoRootRel, mode, path, oldPath, commit)
  const name = baseName(path)
  let computedTitle = title
  if (computedTitle === undefined) {
    if (mode === 'staged') computedTitle = t('diffTitleStaged', { name })
    else if (mode === 'commit') computedTitle = t('diffTitleCommit', { name, sha: String(commit).slice(0, 7) })
    else computedTitle = t('diffTitleWorkingTree', { name })
  }
  const state = getSessionState(sessionId)
  const existing = state.tabs.find((tab) => tab.key === key)
  if (existing !== undefined) {
    focusTab(sessionId, existing.id)
    if (existing.loading || existing.diff === null) await loadDiffTab(sessionId, existing.id)
    return existing.id
  }
  const tabId = openTabRecord(
    sessionId,
    {
      key,
      kind: 'diff',
      title: computedTitle,
      path,
      oldPath,
      mode,
      commit,
      repoRootRel,
      conflict: conflict === true,
      status,
      language: languageForPath(path),
      style: settingsStore.getSnapshot().diffStyle,
      loading: true,
      error: null,
      diff: null
    },
    { pane: targetPane(sessionId) }
  )
  await loadDiffTab(sessionId, tabId)
  return tabId
}

export async function loadDiffTab(sessionId, tabId) {
  const tab = tabOf(sessionId, tabId)
  if (tab === undefined || tab.kind !== 'diff') return { ok: false }
  updateTab(sessionId, tabId, (current) => ({ ...current, loading: true, error: null }))
  const body = {
    sessionId,
    path: tab.path,
    mode: tab.mode,
    repoRootRel: tab.repoRootRel
  }
  if (tab.oldPath !== null && tab.oldPath !== undefined) body.oldPath = tab.oldPath
  if (tab.mode === 'commit' && tab.commit !== null) body.commit = tab.commit
  try {
    const diff = await api.post(API_METHODS.gitDiff, body)
    const current = tabOf(sessionId, tabId)
    if (current === undefined) return { ok: false }
    updateTab(sessionId, tabId, {
      ...current,
      diff,
      loading: false,
      error: null,
      language: languageForPath(current.path)
    })
    return { ok: true, value: diff }
  } catch (error) {
    const message = failMessage(error)
    const current = tabOf(sessionId, tabId)
    if (current !== undefined) {
      updateTab(sessionId, tabId, { ...current, loading: false, error: message })
    }
    return { ok: false, error: message }
  }
}

export async function refreshOpenDiffs(sessionId) {
  const tabs = getSessionState(sessionId).tabs.filter(
    (tab) => tab.kind === 'diff' && tab.mode !== 'commit' && !tab.loading
  )
  for (const tab of tabs) {
    if (tabOf(sessionId, tab.id) === undefined) continue
    await loadDiffTab(sessionId, tab.id)
  }
}

export async function openCommitTab(sessionId, { repoRootRel = null, commit, shortSha }) {
  const repo = repoRootRel ?? ''
  const key = 'commit:' + repo + ':' + commit
  const title = t('commitTitle', { sha: shortSha ?? String(commit).slice(0, 7) })
  const state = getSessionState(sessionId)
  const existing = state.tabs.find((tab) => tab.key === key)
  if (existing !== undefined) {
    focusTab(sessionId, existing.id)
    if (existing.loading || existing.data === null) await loadCommitTab(sessionId, existing.id)
    return existing.id
  }
  const tabId = openTabRecord(
    sessionId,
    {
      key,
      kind: 'commit',
      title,
      repoRootRel,
      commit,
      loading: true,
      error: null,
      data: null
    },
    { pane: targetPane(sessionId) }
  )
  await loadCommitTab(sessionId, tabId)
  return tabId
}

export async function loadCommitTab(sessionId, tabId) {
  const tab = tabOf(sessionId, tabId)
  if (tab === undefined || tab.kind !== 'commit') return { ok: false }
  updateTab(sessionId, tabId, (current) => ({ ...current, loading: true, error: null }))
  try {
    const data = await api.post(API_METHODS.gitShow, {
      sessionId,
      repoRootRel: tab.repoRootRel,
      commit: tab.commit
    })
    const current = tabOf(sessionId, tabId)
    if (current === undefined) return { ok: false }
    updateTab(sessionId, tabId, { ...current, data, loading: false, error: null })
    return { ok: true, value: data }
  } catch (error) {
    const message = failMessage(error)
    const current = tabOf(sessionId, tabId)
    if (current !== undefined) {
      updateTab(sessionId, tabId, { ...current, loading: false, error: message })
    }
    return { ok: false, error: message }
  }
}

/* ---------- Preview tabs ---------- */

export async function openPreviewTab(sessionId, path) {
  const previewKind = previewKindForPath(path)
  if (previewKind === null) {
    pushErrorToast(isOfficePath(path) ? STRINGS.previewOfficeUnsupported : STRINGS.previewUnsupported)
    return null
  }
  const key = 'preview:' + path
  const state = getSessionState(sessionId)
  const existing = state.tabs.find((tab) => tab.key === key)
  if (existing !== undefined) {
    focusTab(sessionId, existing.id)
    if (existing.loading || existing.data === null) await loadPreviewTab(sessionId, existing.id)
    return existing.id
  }
  const tabId = openTabRecord(
    sessionId,
    {
      key,
      kind: 'preview',
      previewKind,
      path,
      title: t('filePreviewTitle', { name: baseName(path) }),
      loading: true,
      error: null,
      data: null,
      revision: null,
      size: 0
    },
    { pane: targetPane(sessionId) }
  )
  await loadPreviewTab(sessionId, tabId)
  return tabId
}

export async function loadPreviewTab(sessionId, tabId) {
  const tab = tabOf(sessionId, tabId)
  if (tab === undefined || tab.kind !== 'preview') return { ok: false }
  if (tab.data === null) updateTab(sessionId, tabId, (current) => ({ ...current, loading: true }))
  try {
    const data = await api.post(API_METHODS.fsRead, { sessionId, path: tab.path })
    const current = tabOf(sessionId, tabId)
    if (current === undefined) return { ok: false }
    if (current.previewKind === 'markdown') {
      if (data.binary) {
        updateTab(sessionId, tabId, {
          ...current,
          loading: false,
          error: STRINGS.previewUnsupported,
          data: null
        })
        return { ok: false }
      }
      if (data.tooLarge) {
        updateTab(sessionId, tabId, {
          ...current,
          loading: false,
          error: STRINGS.previewTooLarge,
          data: null
        })
        return { ok: false }
      }
      updateTab(sessionId, tabId, {
        ...current,
        loading: false,
        error: null,
        revision: data.revision,
        size: data.size,
        mtimeMs: data.mtimeMs,
        data: { content: data.content }
      })
      return { ok: true, value: data }
    }
    if (data.size > LIMITS.PDF_BYTES) {
      updateTab(sessionId, tabId, {
        ...current,
        loading: false,
        error: STRINGS.previewTooLarge,
        data: null
      })
      return { ok: false }
    }
    updateTab(sessionId, tabId, {
      ...current,
      loading: false,
      error: null,
      revision: data.revision,
      size: data.size,
      mtimeMs: data.mtimeMs,
      data: { revision: data.revision, size: data.size }
    })
    return { ok: true, value: data }
  } catch (error) {
    const message = failMessage(error)
    const current = tabOf(sessionId, tabId)
    if (current !== undefined) {
      updateTab(sessionId, tabId, { ...current, loading: false, error: message })
    }
    return { ok: false, error: message }
  }
}

export async function refreshOpenPreviews(sessionId) {
  const tabs = getSessionState(sessionId).tabs.filter((tab) => tab.kind === 'preview' && !tab.loading)
  for (const tab of tabs) {
    if (tabOf(sessionId, tab.id) === undefined) continue
    await loadPreviewTab(sessionId, tab.id)
  }
}

/* ---------- Tabs and layout ---------- */

export async function openFileToSide(sessionId, path) {
  const state = getSessionState(sessionId)
  const existing = state.tabs.find((tab) => tab.kind === 'file' && tab.path === path)
  if (!state.split.enabled) splitEditorState(sessionId, 'vertical')
  if (existing !== undefined) {
    if (existing.pane === 'secondary') {
      focusTab(sessionId, existing.id)
    } else {
      moveTabToOtherPaneAction(sessionId, existing.id)
    }
    return existing.id
  }
  return openFile(sessionId, path, { pane: 'secondary' })
}

export function openActiveFileToSide(sessionId) {
  const state = getSessionState(sessionId)
  const active = state.tabs.find(
    (tab) => tab.id === state.activeByPane[state.activePane] && tab.pane === state.activePane
  )
  if (active === undefined) return
  if (state.split.enabled) {
    const other = active.pane === 'primary' ? 'secondary' : 'primary'
    updateSession(sessionId, (current) => {
      const tabs = current.tabs.map((tab) => (tab.id === active.id ? { ...tab, pane: other } : tab))
      const oldSiblings = current.tabs.filter((tab) => tab.pane === active.pane && tab.id !== active.id)
      const oldActive =
        current.activeByPane[active.pane] === active.id
          ? (oldSiblings[oldSiblings.length - 1]?.id ?? null)
          : current.activeByPane[active.pane]
      return {
        ...current,
        tabs,
        activeByPane: {
          ...current.activeByPane,
          [active.pane]: oldActive,
          [other]: active.id
        },
        activePane: other
      }
    })
  } else {
    splitEditorState(sessionId, 'vertical')
    updateSession(sessionId, (current) => ({
      ...current,
      tabs: current.tabs.map((tab) => (tab.id === active.id ? { ...tab, pane: 'secondary' } : tab)),
      activeByPane: { ...current.activeByPane, secondary: active.id },
      activePane: 'secondary'
    }))
  }
}

export function moveTabToOtherPaneAction(sessionId, tabId) {
  const state = getSessionState(sessionId)
  const tab = state.tabs.find((candidate) => candidate.id === tabId)
  if (tab === undefined) return
  const target = tab.pane === 'primary' ? 'secondary' : 'primary'
  if (!state.split.enabled) splitEditorState(sessionId, 'vertical')
  updateSession(sessionId, (current) => {
    const moving = current.tabs.find((candidate) => candidate.id === tabId)
    if (moving === undefined) return current
    const siblings = current.tabs.filter((candidate) => candidate.pane === moving.pane && candidate.id !== tabId)
    const oldActive =
      current.activeByPane[moving.pane] === tabId
        ? (siblings[siblings.length - 1]?.id ?? null)
        : current.activeByPane[moving.pane]
    return {
      ...current,
      tabs: current.tabs.map((candidate) => (candidate.id === tabId ? { ...candidate, pane: target } : candidate)),
      activeByPane: {
        ...current.activeByPane,
        [moving.pane]: oldActive,
        [target]: tabId
      },
      activePane: target
    }
  })
}

/* ---------- File operations ---------- */

function validateNameInput(value) {
  return value.trim().length > 0 && !value.includes('/') && !value.includes('\\') && value !== '.' && value !== '..'
}

function resolveChild(directory, name) {
  if (name.startsWith('/') || name.includes('\\')) return name
  return joinPath(directory, name)
}

export async function newFileFlow(sessionId, directory = '') {
  const name = await promptDialog({
    title: STRINGS.newFileTitle,
    label: STRINGS.newFileNameLabel,
    placeholder: STRINGS.newFileNamePlaceholder,
    confirmLabel: STRINGS.createFileAction
  })
  if (name === null) return null
  const target = resolveChild(directory, name)
  try {
    const value = await api.post(API_METHODS.fsCreate, { sessionId, path: target })
    noteSessionRefresh(sessionId)
    setExplorerReveal(sessionId, value.path)
    await openFile(sessionId, value.path)
    return value.path
  } catch (error) {
    pushErrorToast(error?.message ?? STRINGS.requestFailed)
    return null
  }
}

export async function newFolderFlow(sessionId, directory = '') {
  const name = await promptDialog({
    title: STRINGS.newFolderTitle,
    label: STRINGS.newFolderNameLabel,
    placeholder: STRINGS.newFolderNamePlaceholder,
    confirmLabel: STRINGS.createFolderAction
  })
  if (name === null) return null
  const target = resolveChild(directory, name)
  try {
    const value = await api.post(API_METHODS.fsMkdir, { sessionId, path: target })
    noteSessionRefresh(sessionId)
    setExplorerReveal(sessionId, value.path)
    return value.path
  } catch (error) {
    pushErrorToast(error?.message ?? STRINGS.requestFailed)
    return null
  }
}

export async function renameFlow(sessionId, path) {
  const initial = baseName(path)
  const name = await promptDialog({
    title: t('renameTitle', { name: initial }),
    label: STRINGS.renameLabel,
    initialValue: initial,
    confirmLabel: STRINGS.renameAction
  })
  if (name === null) return null
  if (!validateNameInput(name)) {
    pushErrorToast(STRINGS.invalidNameToast)
    return null
  }
  if (name === initial) return path
  const target = joinPath(dirName(path), name)
  try {
    await api.post(API_METHODS.fsRename, { sessionId, from: path, to: target })
    updateTabsAfterRename(sessionId, path, target)
    noteSessionRefresh(sessionId)
    setExplorerReveal(sessionId, target)
    return target
  } catch (error) {
    pushErrorToast(error?.message ?? STRINGS.requestFailed)
    return null
  }
}

function updateTabsAfterRename(sessionId, from, to) {
  const state = getSessionState(sessionId)
  const closable = state.tabs.filter(
    (tab) =>
      (tab.kind === 'preview' || tab.kind === 'diff') &&
      typeof tab.path === 'string' &&
      isSameOrDescendant(tab.path, from)
  )
  for (const tab of closable) closeTabState(sessionId, tab.id)
  let updated = false
  updateSession(sessionId, (current) => {
    const tabs = current.tabs.map((tab) => {
      if (tab.kind !== 'file' || typeof tab.path !== 'string' || !isSameOrDescendant(tab.path, from)) {
        return tab
      }
      const newPath = replacePathPrefix(tab.path, from, to)
      updated = true
      return {
        ...tab,
        path: newPath,
        key: 'file:' + newPath,
        title: baseName(newPath),
        language: languageForPath(newPath)
      }
    })
    return updated ? { ...current, tabs } : current
  })
}

export async function deleteFlow(sessionId, path) {
  if (path === '') return false
  const name = baseName(path)
  const state = getSessionState(sessionId)
  const hasDirty = state.tabs.some(
    (tab) => tab.kind === 'file' && isSameOrDescendant(tab.path, path) && hasUnsavedEdits(tab.id, tab)
  )
  const confirmed = await confirmDialog({
    title: t('deleteTitle', { name }),
    body: hasDirty ? STRINGS.deleteBody + ' ' + STRINGS.discardDraftBody : STRINGS.deleteBody,
    confirmLabel: STRINGS.deleteAction,
    tone: 'danger'
  })
  if (!confirmed) return false
  try {
    await api.post(API_METHODS.fsDelete, { sessionId, path })
    const current = getSessionState(sessionId)
    const targets = current.tabs.filter(
      (tab) =>
        typeof tab.path === 'string' &&
        isSameOrDescendant(tab.path, path) &&
        (tab.kind === 'file' || tab.kind === 'preview' || tab.kind === 'diff')
    )
    for (const tab of targets) {
      if (tab.kind === 'file') disposeTabModel(tab.id)
      closeTabState(sessionId, tab.id)
    }
    noteSessionRefresh(sessionId)
    return true
  } catch (error) {
    pushErrorToast(error?.message ?? STRINGS.requestFailed)
    return false
  }
}

export async function copyPathAction(sessionId, path, relative) {
  let text = path
  if (relative !== true) {
    try {
      const info = await api.post(API_METHODS.workspaceInfo, { sessionId })
      const root = typeof info.path === 'string' ? info.path.replace(/\/+$/, '') : ''
      text = root.length === 0 ? path : root + (path === '' ? '' : '/' + path)
    } catch {
      text = path
    }
  }
  const ok = await copyText(text)
  if (ok) pushToast({ text: t('copiedPathToast', { path: text }), tone: 'success' })
  else pushErrorToast(STRINGS.copyFailedToast)
  return ok
}

async function copyText(text) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText !== undefined) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through to the legacy copy path */
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', 'true')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    textarea.remove()
    return ok
  } catch {
    return false
  }
}

function uploadRequest(sessionId, path, file, overwrite, onProgress) {
  return new Promise((resolve, reject) => {
    let xhr
    try {
      xhr = new XMLHttpRequest()
      xhr.open('POST', uploadUrl(sessionId, path, overwrite))
      xhr.responseType = 'text'
    } catch (error) {
      reject(new DshCodeApiError('network', STRINGS.networkError, 0, { cause: error }))
      return
    }
    xhr.upload.onprogress = (event) => {
      if (onProgress !== undefined && event.lengthComputable && event.total > 0) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
      }
    }
    xhr.onerror = () => reject(new DshCodeApiError('network', STRINGS.networkError))
    xhr.onabort = () => reject(new DshCodeApiError('network', STRINGS.networkError))
    xhr.onload = () => {
      let payload
      try {
        payload = JSON.parse(xhr.responseText)
      } catch {
        payload = null
      }
      if (xhr.status >= 200 && xhr.status < 300 && payload?.ok === true) {
        resolve(payload.value)
        return
      }
      if (xhr.status === 401 || xhr.status === 403) {
        reject(new DshCodeApiError('unauthorized', STRINGS.sessionExpired, xhr.status))
        return
      }
      const code = typeof payload?.error?.code === 'string' ? payload.error.code : 'http-error'
      const message =
        typeof payload?.error?.message === 'string'
          ? payload.error.message
          : xhr.status > 0
            ? STRINGS.requestFailed
            : STRINGS.networkError
      reject(new DshCodeApiError(code, message, xhr.status))
    }
    try {
      xhr.send(file)
    } catch (error) {
      reject(new DshCodeApiError('network', STRINGS.networkError, 0, { cause: error }))
    }
  })
}

export async function uploadFileFlow(sessionId, directory, file, onProgress) {
  const target = joinPath(directory, file.name)
  let result
  try {
    result = await uploadRequest(sessionId, target, file, false, onProgress)
  } catch (error) {
    if (error?.code === 'already-exists') {
      const overwrite = await confirmDialog({
        title: t('uploadOverwriteTitle', { name: file.name }),
        body: STRINGS.uploadOverwriteBody,
        confirmLabel: STRINGS.overwrite,
        tone: 'danger'
      })
      if (!overwrite) return { ok: false, cancelled: true }
      try {
        result = await uploadRequest(sessionId, target, file, true, onProgress)
      } catch (retryError) {
        const message = failMessage(retryError)
        pushErrorToast(t('uploadFailed', { name: file.name, message }))
        return { ok: false, error: message }
      }
    } else {
      const message = failMessage(error)
      pushErrorToast(t('uploadFailed', { name: file.name, message }))
      return { ok: false, error: message }
    }
  }
  noteSessionRefresh(sessionId)
  pushToast({ text: t('uploadSuccess', { name: file.name }), tone: 'success' })
  return { ok: true, value: result }
}

export function downloadPath(sessionId, path) {
  const anchor = document.createElement('a')
  anchor.href = downloadUrl(sessionId, path)
  anchor.download = baseName(path)
  anchor.rel = 'noopener'
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
}

export function revealPath(sessionId, path) {
  setActiveView(sessionId, 'explorer')
  setExplorerReveal(sessionId, path)
}
