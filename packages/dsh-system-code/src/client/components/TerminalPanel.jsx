import * as React from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import xtermCss from '@xterm/xterm/css/xterm.css'
import { STRINGS, t } from '../strings.js'
import { MONACO_FONT_FAMILY } from '../monaco.js'
import { releaseOwnTerminal, retainOwnTerminal } from '../terminal-retention.js'
import { WarningIcon } from './icons.jsx'

const { useCallback, useEffect, useRef, useState, useSyncExternalStore } = React

const STORAGE_PREFIX = 'dsh-code:terminal-content:'
const terminalBindings = new Map()
const fallbackContentIds = new Map()

function newContentId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
  } catch {
    /* fall back to a random id below */
  }
  return 'dsh-code-terminal-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2)
}

function storedContentId(sessionId) {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const key = STORAGE_PREFIX + sessionId
      const existing = sessionStorage.getItem(key)
      if (typeof existing === 'string' && existing.length > 0) return existing
      const created = newContentId()
      sessionStorage.setItem(key, created)
      return created
    }
  } catch {
    /* storage may be unavailable in privacy modes */
  }
  let existing = fallbackContentIds.get(sessionId)
  if (existing === undefined) {
    existing = newContentId()
    fallbackContentIds.set(sessionId, existing)
  }
  return existing
}

function rememberContentId(sessionId, contentId) {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(STORAGE_PREFIX + sessionId, contentId)
    }
  } catch {
    /* storage may be unavailable in privacy modes */
  }
  fallbackContentIds.set(sessionId, contentId)
}

function createBinding(service, sessionId, { fresh = false } = {}) {
  const contentId = fresh ? newContentId() : storedContentId(sessionId)
  if (fresh) rememberContentId(sessionId, contentId)
  const key = 'dsh-code-terminal:' + contentId
  const view = service.view(sessionId, key, contentId)
  const binding = { controller: service, sessionId, key, contentId, view }
  terminalBindings.set(sessionId, binding)
  retainOwnTerminal(sessionId, key, contentId)
  return binding
}

function ensureBinding(service, sessionId) {
  const existing = terminalBindings.get(sessionId)
  if (existing !== undefined && existing.controller === service) {
    retainOwnTerminal(sessionId, existing.key, existing.contentId)
    return existing
  }
  return createBinding(service, sessionId)
}

/** Explicitly close embedded terminals during plugin disposal. */
export function disposeTerminalViews() {
  for (const [sessionId, binding] of terminalBindings) {
    try {
      releaseOwnTerminal(sessionId, binding.contentId)
    } catch {
      /* retention cleanup best effort */
    }
    let state
    try {
      state = binding.view.state.getSnapshot()
    } catch {
      state = undefined
    }
    if (state?.phase === 'closed' || (state?.phase === 'failed' && state?.info === undefined)) {
      try {
        void binding.view.dispose?.()
      } catch {
        /* already disposed */
      }
      continue
    }
    try {
      binding.controller.close(sessionId, binding.key, binding.contentId)
    } catch {
      /* the controller may already be disposing */
    }
  }
  terminalBindings.clear()
}

function readTerminalTheme(host) {
  const dark = document.body.hasAttribute('data-ds-dark-theme')
  const style = getComputedStyle(host)
  const background = style.getPropertyValue('--dsw-alias-bg-base').trim() || (dark ? '#1a1a1b' : '#ffffff')
  const foreground = style.getPropertyValue('--dsw-alias-label-primary').trim() || (dark ? '#f3f4f6' : '#1f2328')
  const selection =
    style.getPropertyValue('--dsw-alias-bg-document-selection').trim() ||
    (dark ? 'rgba(88, 166, 255, 0.35)' : 'rgba(77, 107, 254, 0.25)')
  const palette = dark
    ? {
        black: '#0f1115',
        red: '#ff7b72',
        green: '#3fb950',
        yellow: '#d29922',
        blue: '#58a6ff',
        magenta: '#bc8cff',
        cyan: '#39c5cf',
        white: '#b1bac4',
        brightBlack: '#6e7681',
        brightRed: '#ffa198',
        brightGreen: '#56d364',
        brightYellow: '#e3b341',
        brightBlue: '#79c0ff',
        brightMagenta: '#d2a8ff',
        brightCyan: '#56d4dd',
        brightWhite: '#ffffff'
      }
    : {
        black: '#1f2328',
        red: '#b42318',
        green: '#1a7f37',
        yellow: '#9a6700',
        blue: '#0969da',
        magenta: '#8250df',
        cyan: '#1b7c83',
        white: '#57606a',
        brightBlack: '#6e7781',
        brightRed: '#cf222e',
        brightGreen: '#2da44e',
        brightYellow: '#bf8700',
        brightBlue: '#218bff',
        brightMagenta: '#a475f9',
        brightCyan: '#3192aa',
        brightWhite: '#8c959f'
      }
  return {
    background,
    foreground,
    cursor: foreground,
    cursorAccent: background,
    selectionBackground: selection,
    ...palette
  }
}

function TerminalScreen({ view, onRestart }) {
  const state = useSyncExternalStore(
    useCallback((listener) => view.state.subscribe(listener), [view]),
    useCallback(() => view.state.getSnapshot(), [view]),
    useCallback(() => view.state.getSnapshot(), [view])
  )
  const hostRef = useRef(null)
  const xtermRef = useRef(null)
  const lastRevision = useRef(Number.NEGATIVE_INFINITY)
  const fitRef = useRef(null)

  useEffect(() => {
    const host = hostRef.current
    if (host === null) return undefined
    const term = new Terminal({
      cursorBlink: true,
      fontFamily: MONACO_FONT_FAMILY,
      fontSize: 13,
      lineHeight: 1.2,
      scrollback: 5000,
      theme: readTerminalTheme(host)
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(host)
    term.textarea?.setAttribute('aria-label', STRINGS.terminalLabel)
    xtermRef.current = term
    const initial = view.state.getSnapshot()
    lastRevision.current = initial.render?.revision ?? Number.NEGATIVE_INFINITY
    let active = true
    const inputDisposable = term.onData((data) => {
      if (active) view.write(data)
    })
    const detach = view.mount()
    const fitNow = () => {
      if (!active) return
      if (host.clientWidth <= 0 || host.clientHeight <= 0) return
      try {
        fit.fit()
      } catch {
        return
      }
      const current = view.state.getSnapshot()
      if (current.writable) {
        try {
          view.resize(term.cols, term.rows)
        } catch {
          /* view is closing */
        }
      }
    }
    fitRef.current = fitNow
    const observer = new ResizeObserver(fitNow)
    observer.observe(host)
    const themeObserver = new MutationObserver(() => {
      requestAnimationFrame(() => {
        if (active && xtermRef.current !== null) {
          xtermRef.current.options.theme = readTerminalTheme(host)
        }
      })
    })
    themeObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-ds-dark-theme']
    })
    const onWindowResize = () => fitNow()
    window.addEventListener('resize', onWindowResize)
    requestAnimationFrame(fitNow)
    return () => {
      active = false
      observer.disconnect()
      themeObserver.disconnect()
      window.removeEventListener('resize', onWindowResize)
      inputDisposable.dispose()
      fitRef.current = null
      detach()
      term.dispose()
      xtermRef.current = null
      lastRevision.current = Number.NEGATIVE_INFINITY
    }
  }, [view])

  useEffect(() => {
    const term = xtermRef.current
    if (term === null) return
    term.options.disableStdin = !state.writable
    if (state.writable) fitRef.current?.()
  }, [state.writable, state.phase])

  useEffect(() => {
    const term = xtermRef.current
    const render = state.render
    if (term === null || render === undefined) return
    if (render.revision <= lastRevision.current) return
    lastRevision.current = render.revision
    if (render.frame.type === 'snapshot') {
      term.reset()
      term.resize(render.frame.info.cols, render.frame.info.rows)
    }
    term.write(render.frame.type === 'snapshot' ? render.frame.screen : render.frame.data, () => {
      if (xtermRef.current === term) view.acknowledge(render.revision)
    })
  }, [state.render, view])

  const phase = state.phase
  const failed = phase === 'failed'
  const closed = phase === 'closed'
  const busy =
    phase === 'idle' ||
    phase === 'loading' ||
    phase === 'creating' ||
    phase === 'connecting' ||
    phase === 'disconnected' ||
    phase === 'closing'

  return (
    <div className="dsh-code-terminal">
      <style>{xtermCss}</style>
      <div ref={hostRef} className="dsh-code-terminalHost" />
      {failed && (
        <div className="dsh-code-terminalOverlay" role="alert">
          <WarningIcon size={20} />
          <div className="dsh-code-terminalMessage">
            {t('terminalError', { message: state.error ?? STRINGS.requestFailed })}
          </div>
          <button type="button" className="dsh-code-button" onClick={() => void view.refresh()}>
            {STRINGS.retry}
          </button>
        </div>
      )}
      {closed && (
        <div className="dsh-code-terminalOverlay" role="status">
          <div className="dsh-code-terminalMessage">{STRINGS.terminalExited}</div>
          <button type="button" className="dsh-code-button" onClick={onRestart}>
            {STRINGS.terminalStartNew}
          </button>
        </div>
      )}
      {busy && (
        <div className="dsh-code-terminalOverlay" role="status">
          <div className="dsh-code-terminalMessage">{STRINGS.terminalLoading}</div>
        </div>
      )}
    </div>
  )
}

function findService(ctx) {
  try {
    return ctx?.get?.('webTerminals') ?? ctx?.webTerminals ?? null
  } catch {
    return null
  }
}

export function TerminalPanel({ ctx, sessionId }) {
  const [service, setService] = useState(() => findService(ctx))
  const [binding, setBinding] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [bindingError, setBindingError] = useState(null)

  useEffect(() => {
    if (service !== null) return undefined
    let stopped = false
    let tries = 0
    let timer
    const check = () => {
      if (stopped) return
      const found = findService(ctx)
      if (found !== null) {
        setService(found)
        return
      }
      tries += 1
      if (tries < 12) timer = window.setTimeout(check, 250)
    }
    timer = window.setTimeout(check, 250)
    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  }, [ctx, service])

  useEffect(() => {
    if (service === null) {
      setBinding(null)
      return
    }
    try {
      const next = ensureBinding(service, sessionId)
      setBinding(next)
      setBindingError(null)
    } catch (error) {
      setBinding(null)
      setBindingError(error?.message ?? STRINGS.requestFailed)
    }
  }, [service, sessionId, attempt])

  function restart() {
    if (service === null) return
    const old = binding
    if (old !== undefined) {
      try {
        releaseOwnTerminal(sessionId, old.contentId)
      } catch {
        /* retention cleanup best effort */
      }
      let phase
      try {
        phase = old.view.state.getSnapshot().phase
      } catch {
        /* an already disposed view has no readable phase */
      }
      if (phase === 'closed' || phase === 'failed') {
        try {
          void old.view.dispose?.()
        } catch {
          /* already disposed */
        }
      } else {
        try {
          old.controller.close(sessionId, old.key, old.contentId)
        } catch {
          /* controller may already be disposing */
        }
      }
      terminalBindings.delete(sessionId)
    }
    try {
      const next = createBinding(service, sessionId, { fresh: true })
      setBinding(next)
      setBindingError(null)
    } catch (error) {
      setBinding(null)
      setBindingError(error?.message ?? STRINGS.requestFailed)
    }
  }

  if (service === null) {
    return (
      <div className="dsh-code-terminalUnavailable" role="status">
        <WarningIcon size={20} />
        <div className="dsh-code-infoStateTitle">{STRINGS.bottomPanelUnavailable}</div>
        <div className="dsh-code-infoStateBody">{STRINGS.bottomPanelUnavailableHint}</div>
      </div>
    )
  }
  if (bindingError !== null) {
    return (
      <div className="dsh-code-terminalUnavailable" role="alert">
        <WarningIcon size={20} />
        <div className="dsh-code-infoStateBody">{t('terminalError', { message: bindingError })}</div>
        <button type="button" className="dsh-code-button" onClick={() => setAttempt((current) => current + 1)}>
          {STRINGS.retry}
        </button>
      </div>
    )
  }
  if (binding === null) {
    return (
      <div className="dsh-code-sidebarMessage" role="status">
        {STRINGS.terminalLoading}
      </div>
    )
  }
  return <TerminalScreen key={binding.contentId} view={binding.view} onRestart={restart} />
}
