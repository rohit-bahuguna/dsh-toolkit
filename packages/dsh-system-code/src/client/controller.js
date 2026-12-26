import { settingsStore, workbenchStore, pushErrorToast, popupBlockedToast, pushToast } from './state.js'
import { STRINGS } from './strings.js'

export const NARROW_BREAKPOINT = 1024
const TAB_KIND = 'dsh-code'

function viewportWidth() {
  return typeof window === 'undefined' ? 1280 : window.innerWidth
}

export function buildTabUrl(sessionId) {
  const url = new URL('/', window.location.origin)
  url.searchParams.set('dsh-code', 'open')
  url.searchParams.set('session', sessionId)
  url.searchParams.set('tab', '1')
  return url.toString()
}

/** Open a DSH Code tab for one session. Shows an actionable message if blocked. */
export function openTabForSession(sessionId) {
  if (typeof window === 'undefined') return false
  let opened
  try {
    opened = window.open(buildTabUrl(sessionId), '_blank')
  } catch {
    opened = undefined
  }
  if (opened === null || opened === undefined) {
    popupBlockedToast(() => {
      openTabForSession(sessionId)
    })
    return false
  }
  try {
    opened.opener = null
  } catch {
    /* the new document clears the opener again when it loads */
  }
  return true
}

function openDock(ctx, sessionId) {
  try {
    ctx.sidebarRight.openTabIn(sessionId, TAB_KIND)
  } catch (error) {
    ctx.logger?.warn?.('dsh-code: could not open the dock tab', error)
    pushErrorToast(STRINGS.requestFailed)
    return false
  }
  const state = workbenchStore.getSnapshot()
  if (state.dActive) workbenchStore.setD(false)
  workbenchStore.open(sessionId, 'dock', 'dock')
  return true
}

/** Open DSH Code in the current window using the requested or saved placement. */
export function openWorkbench(ctx, sessionId, { placement } = {}) {
  const settings = settingsStore.getSnapshot()
  const target = placement ?? settings.placement
  const width = viewportWidth()
  if (target === 'tab') return openTabForSession(sessionId)
  if (target === 'dock') {
    if (width <= NARROW_BREAKPOINT) {
      workbenchStore.open(sessionId, 'dock', 'narrow')
      return true
    }
    return openDock(ctx, sessionId)
  }
  if (target === 'drawer') {
    workbenchStore.open(sessionId, 'drawer', width <= NARROW_BREAKPOINT ? 'narrow' : 'drawer')
    return true
  }
  if (target === 'floating') {
    if (settings.floating.minimized) {
      settingsStore.update({ floating: { ...settings.floating, minimized: false } })
    }
    workbenchStore.open(sessionId, 'floating', 'floating')
    return true
  }
  return false
}

/** Sidebar entry for DSH Code: reveal an open workbench or open a new one. */
export function openFromSidebar(ctx, sessionId) {
  const state = workbenchStore.getSnapshot()
  const settings = settingsStore.getSnapshot()
  if (state.open && state.sessionId === sessionId) {
    if (state.shell === 'dock') {
      try {
        ctx.sidebarRight.openTabIn(sessionId, TAB_KIND)
      } catch {
        pushErrorToast(STRINGS.requestFailed)
      }
      return
    }
    if (state.placement === 'floating' && settings.floating.minimized) {
      settingsStore.update({ floating: { ...settings.floating, minimized: false } })
    }
    return
  }
  if (state.open && state.placement === 'floating' && state.sessionId !== sessionId) {
    workbenchStore.close()
  }
  openWorkbench(ctx, sessionId)
}

/** Close all docked workbench tabs for one session. */
export function closeDockTabs(ctx, sessionId) {
  const sidebar = ctx.sidebarRight
  if (sidebar === undefined || sessionId === null || sessionId === undefined) return
  let tabs
  try {
    tabs = sidebar.tabsIn(sessionId).filter((tab) => tab.kind === TAB_KIND)
  } catch {
    tabs = []
  }
  for (const tab of tabs) {
    try {
      sidebar.closeIn(sessionId, tab.id)
    } catch {
      /* the tab may have closed between the listing and this call */
    }
  }
}

function removeTabQuery() {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  if (!url.searchParams.has('dsh-code')) return
  url.searchParams.delete('dsh-code')
  url.searchParams.delete('session')
  url.searchParams.delete('tab')
  window.history.replaceState(null, '', url.pathname + url.search + url.hash)
}

/** Close a script-opened DSH Code tab, or fall back to the clean chat URL. */
export function closeTabWindow() {
  if (typeof window === 'undefined') return
  window.close()
  window.setTimeout(() => {
    if (!window.closed) window.location.assign('/')
  }, 60)
}

/** Hide the separate-tab layer and return this window to the DSH chat. */
export function leaveTabMode() {
  workbenchStore.setD(false)
  removeTabQuery()
}

export function closeWorkbench(ctx) {
  const state = workbenchStore.getSnapshot()
  if (state.dActive) {
    leaveTabMode()
  }
  if (state.open && state.shell === 'dock') {
    closeDockTabs(ctx, state.sessionId)
  }
  workbenchStore.close()
}

/** Apply the saved placement to the currently open workbench. */
export function applyPlacement(ctx) {
  const state = workbenchStore.getSnapshot()
  const target = settingsStore.getSnapshot().placement
  if (state.dActive) {
    if (target === 'tab') return true
    const sessionId = state.dSessionId
    if (sessionId === null || sessionId === undefined) return false
    leaveTabMode()
    return openWorkbench(ctx, sessionId, { placement: target })
  }
  if (!state.open || state.sessionId === null) return false
  if (target === 'tab') {
    if (!openTabForSession(state.sessionId)) return false
    closeWorkbench(ctx)
    return true
  }
  const previousPlacement = state.placement
  const sessionId = state.sessionId
  closeWorkbench(ctx)
  const opened = openWorkbench(ctx, sessionId, { placement: target })
  if (!opened) {
    openWorkbench(ctx, sessionId, { placement: previousPlacement })
    pushErrorToast(STRINGS.applyPlacementFailed)
  }
  return opened
}

/** Keep dock/drawer shells valid when the browser width crosses the narrow breakpoint. */
export function syncShellForViewport(ctx, width) {
  const state = workbenchStore.getSnapshot()
  if (!state.open || state.dActive) return
  if (state.placement === 'dock') {
    if (width <= NARROW_BREAKPOINT && state.shell !== 'narrow') {
      workbenchStore.setShell('narrow', 'dock')
      closeDockTabs(ctx, state.sessionId)
      return
    }
    if (width > NARROW_BREAKPOINT && state.shell === 'narrow') {
      try {
        ctx.sidebarRight.openTabIn(state.sessionId, TAB_KIND)
      } catch (error) {
        ctx.logger?.warn?.('dsh-code: could not reopen the dock tab', error)
        pushErrorToast(STRINGS.requestFailed)
        return
      }
      workbenchStore.setShell('dock', 'dock')
    }
    return
  }
  if (state.placement === 'drawer') {
    if (width <= NARROW_BREAKPOINT && state.shell !== 'narrow') {
      workbenchStore.setShell('narrow', 'drawer')
    } else if (width > NARROW_BREAKPOINT && state.shell === 'narrow') {
      workbenchStore.setShell('drawer', 'drawer')
    }
  }
}

/** Floating and overlay workbenches follow the chat session on screen. */
export function followActiveSession(sessionId) {
  const state = workbenchStore.getSnapshot()
  if (!state.open || state.dActive || state.shell === 'dock') return
  workbenchStore.setSession(sessionId)
}

export function notifyPlacementLater() {
  pushToast({ text: STRINGS.placementLaterToast })
}
