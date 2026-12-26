import { useSyncExternalStore } from 'react'
import { createSettingsStore } from './settings.js'
import { STRINGS } from './strings.js'

function browserViewport() {
  if (typeof window === 'undefined') return { width: 1280, height: 800 }
  return { width: window.innerWidth, height: window.innerHeight }
}

function browserStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  } catch {
    return undefined
  }
}

/** Read the separate-tab query once at module load. */
export function readTabRequestFrom(search) {
  const params = new URLSearchParams(search)
  const session = params.get('session')
  return {
    active: params.get('dsh-code') === 'open',
    sessionId: typeof session === 'string' && session.length > 0 ? session : null
  }
}

export const tabRequest = readTabRequestFrom(typeof window !== 'undefined' ? window.location.search : '')

export const settingsStore = createSettingsStore({
  storage: browserStorage(),
  getViewport: browserViewport
})

function shallowChanged(current, patch) {
  for (const key of Object.keys(patch)) {
    if (current[key] !== patch[key]) return true
  }
  return false
}

function createWorkbenchStore() {
  let state = {
    open: false,
    sessionId: null,
    placement: null,
    shell: null,
    maximized: false,
    dActive: tabRequest.active,
    dSessionId: tabRequest.sessionId
  }
  const listeners = new Set()
  const set = (patch) => {
    if (!shallowChanged(state, patch)) return
    state = { ...state, ...patch }
    for (const listener of listeners) listener()
  }
  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    open(sessionId, placement, shell, { maximized = false } = {}) {
      set({ open: true, sessionId, placement, shell, maximized })
    },
    close() {
      set({ open: false, sessionId: null, placement: null, shell: null, maximized: false })
    },
    setMaximized(maximized) {
      set({ maximized: maximized === true })
    },
    setShell(shell, placement) {
      set({ shell, placement })
    },
    setSession(sessionId) {
      if (state.open) set({ sessionId })
    },
    setD(active) {
      set({ dActive: active === true })
    },
    setDSession(sessionId) {
      set({ dSessionId: sessionId })
    }
  }
}

export const workbenchStore = createWorkbenchStore()

/** Transient toasts shared by every workbench shell in this window. */
function createToastStore() {
  let toasts = []
  let sequence = 0
  const timers = new Map()
  const listeners = new Set()
  const emit = () => {
    for (const listener of listeners) listener()
  }
  const dismiss = (id) => {
    const timer = timers.get(id)
    if (timer !== undefined) {
      if (typeof window !== 'undefined') window.clearTimeout(timer)
      timers.delete(id)
    }
    if (!toasts.some((toast) => toast.id === id)) return
    toasts = toasts.filter((toast) => toast.id !== id)
    emit()
  }
  return {
    getSnapshot: () => toasts,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    push({ text, tone = 'info', action, duration = 4500 }) {
      const id = ++sequence
      const toast = {
        id,
        text,
        tone,
        action:
          action !== null && typeof action === 'object' && typeof action.run === 'function'
            ? { label: action.label, run: action.run }
            : null
      }
      toasts = [...toasts, toast]
      emit()
      if (duration > 0 && typeof window !== 'undefined') {
        timers.set(
          id,
          window.setTimeout(() => dismiss(id), duration)
        )
      }
      return id
    },
    dismiss,
    clear() {
      for (const timer of timers.values()) {
        if (typeof window !== 'undefined') window.clearTimeout(timer)
      }
      timers.clear()
      if (toasts.length === 0) return
      toasts = []
      emit()
    }
  }
}

export const toastStore = createToastStore()

export function pushToast({ text, tone = 'info', action, duration = 4500 }) {
  return toastStore.push({ text, tone, action, duration })
}

export function pushErrorToast(text) {
  return pushToast({ text, tone: 'error', duration: 7000 })
}

export function clearToasts() {
  toastStore.clear()
}

export function useStore(store) {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}

export function useSettings() {
  return useStore(settingsStore)
}

export function useWorkbench() {
  return useStore(workbenchStore)
}

export function useToasts() {
  return useStore(toastStore)
}

/** A toast action that retries opening a placement when pop-ups were blocked. */
export function popupBlockedToast(retry) {
  return pushToast({
    text: STRINGS.popupBlocked,
    tone: 'error',
    duration: 12000,
    action: { label: STRINGS.popupBlockedAction, run: retry }
  })
}
