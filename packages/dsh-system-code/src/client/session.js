import { useSyncExternalStore } from 'react'

const stores = new Map()
let tabSequence = 0
let revealSequence = 0

function defaultState() {
  return {
    activeView: 'explorer',
    tabs: [],
    activeByPane: { primary: null, secondary: null },
    activePane: 'primary',
    split: { enabled: false, orientation: 'vertical', ratio: 0.5 },
    fsVersion: 0,
    gitVersion: 0,
    stale: false,
    git: { loading: false, loaded: false, error: null, repos: [], selected: null },
    repoSelection: null,
    commitMessage: '',
    explorerReveal: null
  }
}

function createSessionStore() {
  let state = defaultState()
  const listeners = new Set()
  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    set(updater) {
      const next = typeof updater === 'function' ? updater(state) : { ...state, ...updater }
      if (next === state) return
      state = next
      for (const listener of listeners) listener()
    }
  }
}

function storeFor(sessionId) {
  let store = stores.get(sessionId)
  if (store === undefined) {
    store = createSessionStore()
    stores.set(sessionId, store)
  }
  return store
}

export function useSessionState(sessionId) {
  const store = storeFor(sessionId)
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}

export function getSessionState(sessionId) {
  return storeFor(sessionId).getSnapshot()
}

export function updateSession(sessionId, updater) {
  storeFor(sessionId).set(updater)
}

export function noteSessionRefresh(sessionId) {
  updateSession(sessionId, (state) => ({
    ...state,
    fsVersion: state.fsVersion + 1,
    gitVersion: state.gitVersion + 1,
    stale: false
  }))
}

export function noteGitRefresh(sessionId) {
  updateSession(sessionId, (state) => ({ ...state, gitVersion: state.gitVersion + 1, stale: false }))
}

export function markSessionStale(sessionId) {
  updateSession(sessionId, (state) => (state.stale ? state : { ...state, stale: true }))
}

export function setSessionStale(sessionId, stale) {
  updateSession(sessionId, (state) => (state.stale === stale ? state : { ...state, stale }))
}

export function setActiveView(sessionId, activeView) {
  updateSession(sessionId, (state) => (state.activeView === activeView ? state : { ...state, activeView }))
}

export function setGitStatus(sessionId, git) {
  updateSession(sessionId, (state) => ({ ...state, git }))
}

export function setGitError(sessionId, error) {
  updateSession(sessionId, (state) => ({
    ...state,
    git: { ...state.git, loading: false, error, loaded: true }
  }))
}

export function setRepoSelection(sessionId, repoSelection) {
  updateSession(sessionId, (state) => ({ ...state, repoSelection }))
}

export function setExplorerReveal(sessionId, path) {
  revealSequence += 1
  updateSession(sessionId, (state) => ({
    ...state,
    explorerReveal: { path, nonce: revealSequence }
  }))
}

export function newTabId() {
  tabSequence += 1
  return 'tab-' + Date.now().toString(36) + '-' + tabSequence
}

export function activeTabOf(state, pane = state.activePane) {
  const id = state.activeByPane[pane]
  return state.tabs.find((tab) => tab.id === id && tab.pane === pane)
}

export function openTabRecord(sessionId, record, { pane = 'primary' } = {}) {
  let resultId = null
  updateSession(sessionId, (state) => {
    const existing = state.tabs.find((tab) => tab.key === record.key)
    if (existing !== undefined) {
      resultId = existing.id
      return {
        ...state,
        activePane: existing.pane,
        activeByPane: { ...state.activeByPane, [existing.pane]: existing.id }
      }
    }
    const targetPane = state.split.enabled ? pane : 'primary'
    const tab = {
      id: newTabId(),
      pane: targetPane,
      dirty: false,
      loading: false,
      error: null,
      ...record
    }
    resultId = tab.id
    return {
      ...state,
      tabs: [...state.tabs, tab],
      activePane: targetPane,
      activeByPane: { ...state.activeByPane, [targetPane]: tab.id }
    }
  })
  return resultId
}

export function updateTab(sessionId, tabId, updater) {
  updateSession(sessionId, (state) => {
    let changed = false
    const tabs = state.tabs.map((tab) => {
      if (tab.id !== tabId) return tab
      const next = typeof updater === 'function' ? updater(tab) : { ...tab, ...updater }
      if (next === tab) return tab
      changed = true
      return next
    })
    return changed ? { ...state, tabs } : state
  })
}

export function focusTab(sessionId, tabId) {
  updateSession(sessionId, (state) => {
    const tab = state.tabs.find((candidate) => candidate.id === tabId)
    if (tab === undefined) return state
    return {
      ...state,
      activePane: tab.pane,
      activeByPane: { ...state.activeByPane, [tab.pane]: tab.id }
    }
  })
}

export function setActivePane(sessionId, pane) {
  updateSession(sessionId, (state) => {
    if (pane !== 'primary' && !state.split.enabled) return state
    return state.activePane === pane ? state : { ...state, activePane: pane }
  })
}

export function closeTabState(sessionId, tabId) {
  updateSession(sessionId, (state) => {
    const tab = state.tabs.find((candidate) => candidate.id === tabId)
    if (tab === undefined) return state
    const siblings = state.tabs.filter((candidate) => candidate.pane === tab.pane)
    const index = siblings.findIndex((candidate) => candidate.id === tabId)
    const nextActive = siblings[index + 1] ?? siblings[index - 1] ?? null
    let tabs = state.tabs.filter((candidate) => candidate.id !== tabId)
    let activeByPane = {
      ...state.activeByPane,
      [tab.pane]: nextActive === null ? null : nextActive.id
    }
    let split = state.split
    let activePane = state.activePane
    if (tab.pane === 'secondary' && !tabs.some((candidate) => candidate.pane === 'secondary')) {
      split = { ...split, enabled: false }
      activeByPane = { ...activeByPane, secondary: null }
      activePane = 'primary'
    }
    if (state.activeByPane[tab.pane] === tabId) activePane = tab.pane
    if (activeByPane[activePane] === null && tab.pane === activePane) activePane = 'primary'
    if (state.activePane === tab.pane && nextActive === null) activePane = 'primary'
    return { ...state, tabs, activeByPane, split, activePane }
  })
}

export function closeSplitState(sessionId) {
  updateSession(sessionId, (state) => {
    if (!state.split.enabled) return state
    const tabs = state.tabs.map((tab) => (tab.pane === 'secondary' ? { ...tab, pane: 'primary' } : tab))
    const activeByPane = {
      primary: state.activeByPane.primary ?? state.activeByPane.secondary,
      secondary: null
    }
    return {
      ...state,
      tabs,
      activeByPane,
      activePane: 'primary',
      split: { ...state.split, enabled: false }
    }
  })
}

export function moveTabToPane(sessionId, tabId, pane) {
  updateSession(sessionId, (state) => {
    const tab = state.tabs.find((candidate) => candidate.id === tabId)
    if (tab === undefined) return state
    if (!state.split.enabled && pane === 'secondary') {
      return {
        ...state,
        tabs: state.tabs.map((candidate) => (candidate.id === tabId ? { ...candidate, pane } : candidate)),
        activeByPane: { ...state.activeByPane, [pane]: tabId },
        activePane: pane,
        split: { ...state.split, enabled: true }
      }
    }
    const tabs = state.tabs.map((candidate) => (candidate.id === tabId ? { ...candidate, pane } : candidate))
    return {
      ...state,
      tabs,
      activeByPane: { ...state.activeByPane, [pane]: tabId },
      activePane: pane
    }
  })
}

export function splitEditorState(sessionId, orientation = 'vertical') {
  updateSession(sessionId, (state) => {
    if (state.split.enabled) {
      return { ...state, split: { ...state.split, orientation } }
    }
    return {
      ...state,
      split: { ...state.split, enabled: true, orientation },
      activePane: 'secondary'
    }
  })
}

export function setSplitRatio(sessionId, ratio) {
  updateSession(sessionId, (state) => ({
    ...state,
    split: { ...state.split, ratio: Math.min(0.9, Math.max(0.1, ratio)) }
  }))
}

export function setSplitOrientation(sessionId, orientation) {
  updateSession(sessionId, (state) => ({
    ...state,
    split: { ...state.split, orientation }
  }))
}

export function replaceTabRecord(sessionId, record) {
  let resultId = null
  updateSession(sessionId, (state) => {
    const existing = state.tabs.find((tab) => tab.key === record.key)
    if (existing !== undefined) {
      resultId = existing.id
      return {
        ...state,
        tabs: state.tabs.map((tab) =>
          tab.id === existing.id ? { ...tab, ...record, id: existing.id, pane: existing.pane } : tab
        )
      }
    }
    const tab = { id: newTabId(), pane: state.split.enabled ? 'secondary' : 'primary', dirty: false, ...record }
    resultId = tab.id
    return {
      ...state,
      tabs: [...state.tabs, tab],
      activeByPane: { ...state.activeByPane, [tab.pane]: tab.id },
      activePane: tab.pane
    }
  })
  return resultId
}
