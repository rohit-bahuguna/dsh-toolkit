import * as React from 'react'
import { PACKAGE_NAME } from '../shared/protocol.js'
import { clearToasts, workbenchStore } from './state.js'
import { clearTerminalRetention, initTerminalRetention, releaseAllOwnTerminals } from './terminal-retention.js'
import { disposeTerminalViews } from './components/TerminalPanel.jsx'
import { CSS } from './styles.js'
import { STRINGS } from './strings.js'
import { followActiveSession, syncShellForViewport } from './controller.js'
import { LauncherPage, makeBottomHost, makeDockTabBody, makeOverlayHost } from './placement.jsx'
import { BrandIcon } from './components/icons.jsx'

// The classic JSX transform references React.createElement directly.
const _jsx = React.createElement

const PANEL_ID = 'dsh-code'
const TAB_KIND = 'dsh-code'
const TAB_TYPE_ID = PACKAGE_NAME
const OVERLAY_ID = 'dsh-code-overlay'

function installStyles() {
  if (typeof document === 'undefined') return () => {}
  const existing = document.getElementById('dsh-code-styles')
  if (existing !== null) return () => {}
  const style = document.createElement('style')
  style.id = 'dsh-code-styles'
  style.textContent = CSS
  document.head.appendChild(style)
  return () => {
    style.remove()
  }
}

function CodePanelIcon({ size = 16 }) {
  return <BrandIcon size={size} />
}

export const inject = ['slots', 'sidebarRight', 'sidebarRightTabs', 'sessions', 'layout']

export function apply(ctx) {
  ctx.effect(() => installStyles(), 'dsh-code: styles')
  ctx.effect(() => () => clearToasts(), 'dsh-code: toast cleanup')
  ctx.effect(() => {
    initTerminalRetention(ctx)
    return () => {
      disposeTerminalViews()
      releaseAllOwnTerminals()
      clearTerminalRetention()
    }
  }, 'dsh-code: terminal lifecycle')

  let lastMountedSession = ctx.sidebarRight.mounted.getSnapshot()

  const rememberMounted = () => {
    const id = ctx.sidebarRight.mounted.getSnapshot()
    if (typeof id === 'string' && id.length > 0) {
      lastMountedSession = id
      followActiveSession(id)
    }
  }

  ctx.effect(() => {
    rememberMounted()
    return ctx.sidebarRight.mounted.subscribe(rememberMounted)
  }, 'dsh-code: mounted session tracking')

  const resolveSession = () =>
    typeof lastMountedSession === 'string' && lastMountedSession.length > 0 ? lastMountedSession : null

  function Launcher() {
    return <LauncherPage ctx={ctx} resolveSession={resolveSession} />
  }

  ctx.effect(
    () =>
      ctx.slots.inject('main', () =>
        ctx.slots.register(
          {
            name: 'main',
            key: PANEL_ID
          },
          Launcher
        )
      ),
    'dsh-code: launcher panel'
  )

  ctx.effect(
    () =>
      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          {
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 7,
            label: () => STRINGS.sidebarEntryLabel
          },
          CodePanelIcon
        )
      ),
    'dsh-code: sidebar entry'
  )

  ctx.effect(
    () =>
      ctx.sidebarRightTabs.register({
        id: TAB_TYPE_ID,
        kind: TAB_KIND,
        title: () => STRINGS.panelLabel
      }),
    'dsh-code: right sidebar tab type'
  )

  ctx.effect(
    () =>
      ctx.slots.inject('sidebar.right.pane.tab', () =>
        ctx.slots.register(
          {
            name: 'sidebar.right.pane.tab',
            key: TAB_TYPE_ID
          },
          makeDockTabBody(ctx)
        )
      ),
    'dsh-code: right sidebar tab body'
  )

  ctx.effect(
    () =>
      ctx.slots.inject('shell.overlay', () =>
        ctx.slots.register(
          {
            name: 'shell.overlay',
            id: OVERLAY_ID,
            order: 100
          },
          makeOverlayHost(ctx)
        )
      ),
    'dsh-code: overlay host'
  )

  ctx.effect(
    () =>
      ctx.slots.inject('shell.bottom', () =>
        ctx.slots.register(
          {
            name: 'shell.bottom'
          },
          makeBottomHost(ctx)
        )
      ),
    'dsh-code: bottom drawer host'
  )

  ctx.effect(
    () =>
      ctx.sidebarRight.registerCloseHandler(TAB_KIND, (sessionId) => {
        const state = workbenchStore.getSnapshot()
        if (state.open && state.shell === 'dock' && state.sessionId === sessionId) {
          workbenchStore.close()
        }
      }),
    'dsh-code: dock tab close handler'
  )

  ctx.effect(() => {
    if (typeof window === 'undefined') return undefined
    const onResize = () => syncShellForViewport(ctx, window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, 'dsh-code: viewport sync')
}
