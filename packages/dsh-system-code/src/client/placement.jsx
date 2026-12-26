import * as React from 'react'
import { applyPlacement, closeTabWindow, closeWorkbench, openFromSidebar, openTabForSession } from './controller.js'
import { avoidComposerRect, fitFloatingGeometry, floatingBounds } from './settings.js'
import { settingsStore, useSettings, useWorkbench, workbenchStore } from './state.js'
import { STRINGS } from './strings.js'
import { Workbench } from './app.jsx'
import { prepareCloseWorkbench } from './documents.js'
import { DialogHost } from './components/DialogHost.jsx'
import { beginPointerDrag } from './components/drag.js'
import { Resizer } from './components/Resizer.jsx'
import { Toasts } from './components/Toasts.jsx'
import { BrandIcon, CloseIcon, CodeFileIcon } from './components/icons.jsx'

const { useEffect, useLayoutEffect, useRef, useState } = React

function useViewportSize() {
  const [size, setSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800
  }))
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onResize = () => {
      setSize((previous) =>
        previous.width === window.innerWidth && previous.height === window.innerHeight
          ? previous
          : { width: window.innerWidth, height: window.innerHeight }
      )
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return size
}

function minimizeFloating() {
  const current = settingsStore.getSnapshot().floating
  settingsStore.update({ floating: { ...current, minimized: true } })
  workbenchStore.setMaximized(false)
}

function restoreFloating() {
  const current = settingsStore.getSnapshot().floating
  settingsStore.update({ floating: { ...current, minimized: false } })
}

function MinimizedFloating({ ctx, sessionId }) {
  const closeSafely = async () => {
    const proceed = await prepareCloseWorkbench(sessionId)
    if (proceed) closeWorkbench(ctx)
  }
  return (
    <div className="dsh-code-minimized" data-dsh-code-minimized>
      <button
        type="button"
        className="dsh-code-minimizedLabel"
        aria-label={STRINGS.restoreWindow}
        title={STRINGS.restoreWindow}
        onClick={restoreFloating}
      >
        <BrandIcon size={16} />
        <span>{STRINGS.appName}</span>
      </button>
      <button
        type="button"
        className="dsh-code-iconButton"
        aria-label={STRINGS.closeCode}
        title={STRINGS.closeCode}
        onClick={() => void closeSafely()}
      >
        <CloseIcon size={14} />
      </button>
      <DialogHost />
    </div>
  )
}

function composerRectangle() {
  if (typeof document === 'undefined') return null
  const node = document.querySelector('[data-composer-card]')
  if (node === null) return null
  const rect = node.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return null
  return { x: rect.left, y: rect.top, width: rect.width, height: rect.height }
}

function displayedFloatingGeometry(settings, viewport, composer = composerRectangle()) {
  const base = fitFloatingGeometry(settings.floating, viewport)
  return settings.floating.custom === true ? base : avoidComposerRect(base, composer, viewport)
}

function sameRectangle(left, right) {
  if (left === null || right === null) return left === right
  return left.x === right.x && left.y === right.y && left.width === right.width && left.height === right.height
}

/** Track the chat composer briefly while the default placement settles. */
function useComposerRect(active) {
  const [rect, setRect] = useState(() => composerRectangle())
  useEffect(() => {
    if (!active) return undefined
    let canceled = false
    const tick = () => {
      if (canceled) return
      const next = composerRectangle()
      setRect((previous) => (sameRectangle(previous, next) ? previous : next))
    }
    tick()
    const interval = window.setInterval(tick, 100)
    const timeout = window.setTimeout(() => {
      canceled = true
      window.clearInterval(interval)
    }, 3200)
    return () => {
      canceled = true
      window.clearInterval(interval)
      window.clearTimeout(timeout)
    }
  }, [active])
  return rect
}

function FloatingWindow({ ctx, sessionId, viewport, settings }) {
  const composer = useComposerRect(settings.floating.custom !== true)
  const geometry = displayedFloatingGeometry(settings, viewport, composer)
  const bounds = floatingBounds(viewport)
  const dragCleanup = useRef(null)

  useEffect(() => () => dragCleanup.current?.(), [])

  const startMove = (event) => {
    if (event.button !== undefined && event.button !== 0) return
    if (event.target instanceof Element && event.target.closest('button,a,input,select,textarea,[role="separator"]')) {
      return
    }
    event.preventDefault()
    const startX = event.clientX
    const startY = event.clientY
    const startGeometry = { ...geometry }
    let moved = false
    dragCleanup.current?.()
    dragCleanup.current = beginPointerDrag(event, {
      onMove(moveEvent) {
        moved = true
        const current = settingsStore.getSnapshot().floating
        const next = fitFloatingGeometry(
          {
            x: startGeometry.x + moveEvent.clientX - startX,
            y: startGeometry.y + moveEvent.clientY - startY,
            width: startGeometry.width,
            height: startGeometry.height
          },
          viewport
        )
        settingsStore.update(
          {
            floating: {
              ...current,
              x: next.x,
              y: next.y,
              width: next.width,
              height: next.height,
              custom: true
            }
          },
          { persist: false }
        )
      },
      onEnd() {
        dragCleanup.current = null
        if (!moved) return
        const current = settingsStore.getSnapshot().floating
        settingsStore.update({ floating: { ...current, custom: true } }, { persist: true })
      }
    })
  }

  const startCornerResize = (event) => {
    if (event.button !== undefined && event.button !== 0) return
    event.preventDefault()
    const startX = event.clientX
    const startY = event.clientY
    const startGeometry = { ...geometry }
    let moved = false
    dragCleanup.current?.()
    dragCleanup.current = beginPointerDrag(event, {
      onMove(moveEvent) {
        moved = true
        const current = settingsStore.getSnapshot().floating
        const next = fitFloatingGeometry(
          {
            x: startGeometry.x,
            y: startGeometry.y,
            width: startGeometry.width + moveEvent.clientX - startX,
            height: startGeometry.height + moveEvent.clientY - startY
          },
          viewport
        )
        settingsStore.update(
          {
            floating: {
              ...current,
              x: next.x,
              y: next.y,
              width: next.width,
              height: next.height,
              custom: true
            }
          },
          { persist: false }
        )
      },
      onEnd() {
        dragCleanup.current = null
        if (!moved) return
        const current = settingsStore.getSnapshot().floating
        settingsStore.update({ floating: { ...current, custom: true } }, { persist: true })
      }
    })
  }

  const resizeRight = (width, { persist }) => {
    const currentDisplayed = displayedFloatingGeometry(settingsStore.getSnapshot(), viewport)
    const current = settingsStore.getSnapshot().floating
    const next = fitFloatingGeometry(
      { x: currentDisplayed.x, y: currentDisplayed.y, width, height: currentDisplayed.height },
      viewport
    )
    settingsStore.update(
      {
        floating: {
          ...current,
          x: next.x,
          y: next.y,
          width: next.width,
          height: next.height,
          custom: true
        }
      },
      { persist }
    )
  }

  const resizeBottom = (height, { persist }) => {
    const currentDisplayed = displayedFloatingGeometry(settingsStore.getSnapshot(), viewport)
    const current = settingsStore.getSnapshot().floating
    const next = fitFloatingGeometry(
      { x: currentDisplayed.x, y: currentDisplayed.y, width: currentDisplayed.width, height },
      viewport
    )
    settingsStore.update(
      {
        floating: {
          ...current,
          x: next.x,
          y: next.y,
          width: next.width,
          height: next.height,
          custom: true
        }
      },
      { persist }
    )
  }

  const minimized = settings.floating.minimized === true
  const style = {
    left: geometry.x,
    top: geometry.y,
    width: geometry.width,
    height: geometry.height,
    display: minimized ? 'none' : 'flex'
  }

  return (
    <>
      <div
        className="dsh-code-float"
        data-dsh-code-shell="floating"
        aria-hidden={minimized ? 'true' : undefined}
        style={style}
      >
        <Workbench
          key={sessionId}
          ctx={ctx}
          sessionId={sessionId}
          shell="floating"
          currentPlacement="floating"
          maximized={false}
          onToggleMaximize={() => workbenchStore.setMaximized(true)}
          onMinimize={minimizeFloating}
          onClose={() => closeWorkbench(ctx)}
          onPopOut={() => openTabForSession(sessionId)}
          onApplyPlacement={() => applyPlacement(ctx)}
          onTopbarPointerDown={startMove}
        />
        <Resizer
          orientation="vertical"
          className="dsh-code-resizerOverlay"
          value={geometry.width}
          min={bounds.minWidth}
          max={bounds.maxWidth}
          label={STRINGS.resizeFloatingWidth}
          onChange={resizeRight}
        />
        <Resizer
          orientation="horizontal"
          className="dsh-code-resizerOverlay"
          value={geometry.height}
          min={bounds.minHeight}
          max={bounds.maxHeight}
          label={STRINGS.resizeFloatingHeight}
          onChange={resizeBottom}
        />
        <div
          className="dsh-code-resizeGrip"
          aria-hidden="true"
          title={STRINGS.resizeWindow}
          onPointerDown={startCornerResize}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M11 4 4 11M11 8l-3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </>
  )
}

function FullLayerWorkbench({ ctx, sessionId, shell, currentPlacement, maximized }) {
  return (
    <div className="dsh-code-fullLayer" data-dsh-code-layer={shell}>
      <Workbench
        key={sessionId}
        ctx={ctx}
        sessionId={sessionId}
        shell={shell}
        currentPlacement={currentPlacement}
        maximized={maximized}
        onToggleMaximize={
          shell === 'floating' || shell === 'drawer' ? () => workbenchStore.setMaximized(false) : undefined
        }
        onMinimize={shell === 'floating' ? minimizeFloating : undefined}
        onClose={() => closeWorkbench(ctx)}
        onPopOut={shell === 'tab' ? undefined : () => openTabForSession(sessionId)}
        onApplyPlacement={() => applyPlacement(ctx)}
      />
    </div>
  )
}

function TabError() {
  return (
    <div className="dsh-code-fullLayer" data-dsh-code-shell="tab">
      <div className="dsh-code-root" data-dsh-code>
        <header className="dsh-code-topbar">
          <div className="dsh-code-brand">
            <span className="dsh-code-brandMark">
              <BrandIcon size={18} />
            </span>
            <span>{STRINGS.appName}</span>
          </div>
          <div className="dsh-code-topbarActions">
            <a className="dsh-code-topbarLink" href="/" title={STRINGS.openChat}>
              {STRINGS.chat}
            </a>
            <button
              type="button"
              className="dsh-code-iconButton"
              aria-label={STRINGS.closeTab}
              title={STRINGS.closeTab}
              onClick={closeTabWindow}
            >
              <CloseIcon />
            </button>
          </div>
        </header>
        <div className="dsh-code-empty">
          <span className="dsh-code-editorEmptyIcon">
            <CodeFileIcon size={36} />
          </span>
          <div className="dsh-code-emptyTitle">{STRINGS.tabNoSessionTitle}</div>
          <p className="dsh-code-emptyBody">{STRINGS.tabNoSessionBody}</p>
          <a className="dsh-code-button" href="/">
            {STRINGS.openChat}
          </a>
        </div>
      </div>
    </div>
  )
}

function useScrollLock(active) {
  useEffect(() => {
    if (!active || typeof document === 'undefined') return undefined
    const html = document.documentElement
    const body = document.body
    const previousHtml = html.style.overflow
    const previousBody = body.style.overflow
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    return () => {
      html.style.overflow = previousHtml
      body.style.overflow = previousBody
    }
  }, [active])
}

function useClearOpener(active) {
  useEffect(() => {
    if (!active || typeof window === 'undefined') return
    try {
      window.opener = null
    } catch {
      /* the opener may already be null or cross-origin */
    }
  }, [active])
}

function TabGate({ ctx, sessionId }) {
  useScrollLock(true)
  useClearOpener(true)
  if (typeof sessionId !== 'string' || sessionId.length === 0) return <TabError />
  return (
    <div className="dsh-code-fullLayer" data-dsh-code-layer="tab">
      <Workbench
        key={sessionId}
        ctx={ctx}
        sessionId={sessionId}
        shell="tab"
        currentPlacement="tab"
        maximized={false}
        onClose={closeTabWindow}
        onApplyPlacement={() => applyPlacement(ctx)}
      />
    </div>
  )
}

export function makeDockTabBody(ctx) {
  return function DockTabBody({ sessionId, useTabInfo }) {
    const info = useTabInfo()
    const hostRef = useRef(null)
    const onToggleMaximize = () => {
      const target = ctx.sidebarRight.commandTarget(hostRef.current)
      if (target !== undefined) ctx.sidebarRight.toggleFullscreen(target)
    }
    return (
      <div ref={hostRef} className="dsh-code-scope dsh-code-shellFill">
        <Workbench
          key={sessionId}
          ctx={ctx}
          sessionId={sessionId}
          shell="dock"
          currentPlacement="dock"
          maximized={info.sidebar.fullscreen}
          onToggleMaximize={onToggleMaximize}
          onClose={() => info.tab.actions.close()}
          onPopOut={() => openTabForSession(sessionId)}
          onApplyPlacement={() => applyPlacement(ctx)}
        />
      </div>
    )
  }
}

export function makeOverlayHost(ctx) {
  return function OverlayHost() {
    const state = useWorkbench()
    const settings = useSettings()
    const viewport = useViewportSize()

    let content = null
    if (!state.dActive && state.open && typeof state.sessionId === 'string') {
      if (state.shell === 'floating' && !state.maximized) {
        content = settings.floating.minimized ? (
          <MinimizedFloating ctx={ctx} sessionId={state.sessionId} />
        ) : (
          <FloatingWindow ctx={ctx} sessionId={state.sessionId} viewport={viewport} settings={settings} />
        )
      } else if (state.maximized && (state.shell === 'floating' || state.shell === 'drawer')) {
        content = (
          <FullLayerWorkbench
            ctx={ctx}
            sessionId={state.sessionId}
            shell={state.shell}
            currentPlacement={state.placement}
            maximized
          />
        )
      } else if (state.shell === 'narrow') {
        content = (
          <FullLayerWorkbench
            ctx={ctx}
            sessionId={state.sessionId}
            shell="narrow"
            currentPlacement={state.placement}
            maximized={false}
          />
        )
      }
    }

    return (
      <div className="dsh-code-scope">
        <Toasts />
        {state.dActive ? <TabGate ctx={ctx} sessionId={state.dSessionId} /> : content}
      </div>
    )
  }
}

export function makeBottomHost(ctx) {
  return function BottomHost() {
    const state = useWorkbench()
    const settings = useSettings()
    const viewport = useViewportSize()
    if (!state.open || state.shell !== 'drawer' || state.maximized || typeof state.sessionId !== 'string') {
      return null
    }
    const maximum = Math.max(140, viewport.height - 220)
    const height = Math.min(settings.drawerHeight, maximum)
    return (
      <div className="dsh-code-scope">
        <div className="dsh-code-drawerHost" style={{ height }}>
          <Resizer
            orientation="horizontal"
            value={height}
            min={140}
            max={maximum}
            direction={-1}
            label={STRINGS.resizeDrawer}
            onChange={(value, { persist }) => settingsStore.update({ drawerHeight: value }, { persist })}
          />
          <Workbench
            key={state.sessionId}
            ctx={ctx}
            sessionId={state.sessionId}
            shell="drawer"
            currentPlacement="drawer"
            maximized={false}
            onToggleMaximize={() => workbenchStore.setMaximized(true)}
            onClose={() => closeWorkbench(ctx)}
            onPopOut={() => openTabForSession(state.sessionId)}
            onApplyPlacement={() => applyPlacement(ctx)}
          />
        </div>
      </div>
    )
  }
}

export function LauncherPage({ ctx, resolveSession }) {
  const [sessionId] = useState(() => resolveSession() ?? null)

  useLayoutEffect(() => {
    if (typeof sessionId !== 'string' || sessionId.length === 0) return
    openFromSidebar(ctx, sessionId)
    ctx.layout.selectPanel(null)
  }, [ctx, sessionId])

  if (typeof sessionId !== 'string' || sessionId.length === 0) {
    return (
      <section className="dsh-code-launcher dsh-code-scope" data-dsh-code-launcher>
        <div className="dsh-code-empty">
          <span className="dsh-code-editorEmptyIcon">
            <CodeFileIcon size={36} />
          </span>
          <div className="dsh-code-emptyTitle">{STRINGS.noSessionTitle}</div>
          <p className="dsh-code-emptyBody">{STRINGS.noSessionBody}</p>
          <button type="button" className="dsh-code-button" onClick={() => ctx.layout.selectPanel(null)}>
            {STRINGS.backToChat}
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="dsh-code-launcher dsh-code-scope" data-dsh-code-launcher aria-busy="true">
      <div className="dsh-code-empty">
        <span className="dsh-code-editorEmptyIcon">
          <BrandIcon size={28} />
        </span>
        <p className="dsh-code-emptyBody">{STRINGS.openingCode}</p>
      </div>
    </section>
  )
}
