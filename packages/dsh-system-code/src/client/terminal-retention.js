/**
 * Coordinate window retention for the embedded workbench terminal with the
 * official sidebar terminal list. ClientTerminals keeps one openTabs list, so
 * we merge the sidebar's live terminal tabs with our own bottom-panel view.
 */
let rootCtx = null
let subscribedOpenTabs = null
let unsubscribe = null
const ownTabs = new Map()

function service() {
  try {
    return rootCtx?.get?.('webTerminals') ?? rootCtx?.webTerminals ?? null
  } catch {
    return null
  }
}

function sidebarTerminalTabs() {
  try {
    const tabs = rootCtx?.sidebarRight?.openTabs?.getSnapshot?.() ?? []
    return tabs
      .filter((tab) => tab.kind === 'terminal')
      .map((tab) => ({
        sessionId: tab.sessionId,
        tabId: tab.tabId,
        contentId: tab.contentId
      }))
  } catch {
    return []
  }
}

function applyRetention() {
  const webTerminals = service()
  if (!webTerminals || typeof webTerminals.retainTabs !== 'function') return
  const own = []
  for (const [sessionId, entry] of ownTabs) {
    own.push({ sessionId, tabId: entry.tabId, contentId: entry.contentId })
  }
  try {
    webTerminals.retainTabs([...sidebarTerminalTabs(), ...own])
  } catch {
    /* the terminal controller may be disposing */
  }
}

function subscribeOpenTabs() {
  const openTabs = rootCtx?.sidebarRight?.openTabs
  if (subscribedOpenTabs === openTabs || openTabs === undefined) return
  if (unsubscribe !== null) {
    try {
      unsubscribe()
    } catch {
      /* already disposed */
    }
  }
  subscribedOpenTabs = openTabs
  try {
    unsubscribe = typeof openTabs.subscribe === 'function' ? openTabs.subscribe(applyRetention) : null
  } catch {
    unsubscribe = null
  }
}

export function initTerminalRetention(ctx) {
  rootCtx = ctx
}

export function retainOwnTerminal(sessionId, tabId, contentId) {
  ownTabs.set(sessionId, { tabId, contentId })
  subscribeOpenTabs()
  applyRetention()
}

export function releaseOwnTerminal(sessionId, contentId) {
  const current = ownTabs.get(sessionId)
  if (current === undefined || current.contentId !== contentId) return
  ownTabs.delete(sessionId)
  applyRetention()
}

export function releaseAllOwnTerminals() {
  ownTabs.clear()
  applyRetention()
}

export function clearTerminalRetention() {
  if (unsubscribe !== null) {
    try {
      unsubscribe()
    } catch {
      /* already disposed */
    }
  }
  unsubscribe = null
  subscribedOpenTabs = null
  ownTabs.clear()
  rootCtx = null
}
