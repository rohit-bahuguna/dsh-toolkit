/**
 * System terminal: a real interactive Linux shell in the left sidebar.
 *
 * The page reuses the Harness terminal controller's user-terminal API
 * (webTerminals) for PTY allocation, reconnect and screen recovery, and renders
 * the stream with xterm.js. Terminals belong to a chat Session; the page binds
 * to the last chat Session on screen, or the most recently updated Session.
 */
import * as React from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import xtermCss from '@xterm/xterm/css/xterm.css'
import { CSS } from './styles.js'
import { TerminalTheme } from './theme.js'
import { shellQuote } from './shell-quote.js'

const { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } = React

const PANEL_ID = 'system-terminal'
const NS = 'systemTerminal'
const SESSION_STORAGE_KEY = 'system-terminal:last-session'
const GENERATION_PREFIX = 'system-terminal:generation:'
const TARGET_PREFIX = 'system-terminal:target:'
const LAUNCH_EVENT = 'system-terminal:open-at'
const ICON_KEY = 'system-terminal.terminal'
const TYPED_INPUT_WINDOW_MS = 250
const INPUT_GESTURES = ['keydown', 'beforeinput', 'paste', 'compositionend', 'drop', 'mousedown', 'touchstart']
const FOCUS_REPORTS = new Set(['\x1b[I', '\x1b[O'])
const TERMINAL_FONT_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
const EMPTY_STATE = Object.freeze({ phase: 'idle', writable: false })
const NO_SUBSCRIBE = () => () => {}

const en = {
  panel: 'Terminal',
  title: 'Terminal',
  forSession: 'for {name}',
  openWorkspaceTerminal: 'Open terminal',
  loading: 'Loading terminal…',
  creating: 'Starting shell…',
  connecting: 'Connecting…',
  disconnected: 'Connection lost. The terminal process is still running.',
  exited: 'Shell exited (code {code}).',
  unavailable: 'Terminal unavailable.',
  closed: 'Terminal closed.',
  failed: 'Terminal failed: {message}',
  newTerminal: 'New terminal',
  closeTerminal: 'Close terminal',
  reconnect: 'Reconnect',
  retry: 'Retry',
  takeControl: 'Take control',
  readonly: 'Another view is controlling this terminal.',
  terminalLabel: 'Terminal input',
  missingTerminal: 'This terminal no longer exists. It may have ended when the server restarted.',
  noSession: 'Open or start a chat first. Terminals belong to a chat session.',
  'issue.inputFull': 'Terminal input is full.',
  'issue.attachmentEnded': 'The terminal connection ended.',
  'issue.invalidOutput': 'The terminal produced invalid output.',
  'issue.terminalLimit': 'The terminal limit is reached. Close an unused terminal.',
  'issue.missingTerminal': 'This terminal is no longer available.',
  'issue.view': 'The terminal view failed.'
}

/** Last non-empty Session seen on screen, so the Terminal page keeps its chat owner. */
let rememberedSession

/** Pending "open a terminal at this folder" request consumed by the Terminal page. */
let launchSequence = 0
let launchRequest = null
const launchListeners = new Set()

function storageGet(key) {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function storageSet(key, value) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    /* private mode: memory only */
  }
}

function storageRemove(key) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    /* storage unavailable */
  }
}

function rememberSession(sessionId) {
  if (typeof sessionId !== 'string' || sessionId.length === 0) return
  rememberedSession = sessionId
  storageSet(SESSION_STORAGE_KEY, sessionId)
}

function generationKey(sessionId) {
  return GENERATION_PREFIX + sessionId
}

function readGeneration(sessionId) {
  const raw = storageGet(generationKey(sessionId))
  const parsed = raw === null ? 0 : Number.parseInt(raw, 10)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function targetKey(sessionId, generation) {
  return TARGET_PREFIX + sessionId + ':' + generation
}

function subscribeLaunch(listener) {
  launchListeners.add(listener)
  return () => {
    launchListeners.delete(listener)
  }
}

function getLaunchRequest() {
  return launchRequest
}

function consumeLaunch(id) {
  if (launchRequest === null || launchRequest.id !== id) return
  launchRequest = null
  for (const listener of launchListeners) listener()
}

function requestLaunch(ctx, path) {
  if (typeof path !== 'string' || path.length === 0) return
  launchRequest = { id: ++launchSequence, path }
  for (const listener of launchListeners) listener()
  ctx.layout.selectPanel(PANEL_ID)
}

function resolveSession(ctx) {
  let list
  try {
    list = ctx.sessions.list.getSnapshot()
  } catch {
    return undefined
  }
  if (list === undefined || list === null || !Array.isArray(list.ids) || list.ids.length === 0) return undefined
  const rows = list.byId ?? {}
  const remembered = rememberedSession ?? storageGet(SESSION_STORAGE_KEY) ?? undefined
  const usable = (id) => rows[id] !== undefined && rows[id].origin !== 'subagent'
  if (remembered !== undefined && usable(remembered)) return remembered
  const candidates = list.ids.filter(usable)
  if (candidates.length === 0) return undefined
  candidates.sort((a, b) => (rows[b]?.updatedAt ?? 0) - (rows[a]?.updatedAt ?? 0))
  return candidates[0]
}

function terminalFontFamily(list) {
  return list === '' || list === undefined ? TERMINAL_FONT_STACK : list + ', ' + TERMINAL_FONT_STACK
}

function TerminalGlyph({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2.5" y="4" width="19" height="16" rx="2.5" />
      <path d="m7 9 3 3-3 3M12.5 15H17" />
    </svg>
  )
}

function TerminalPanelIcon({ size }) {
  return <TerminalGlyph size={size} />
}

function useResolvedSession(ctx) {
  const subscribe = useMemo(
    () => (onChange) => {
      const offs = [ctx.sessions.list.subscribe(onChange), ctx.sidebarRight.mounted.subscribe(onChange)]
      return () => {
        for (const off of offs) if (typeof off === 'function') off()
      }
    },
    [ctx]
  )
  const getSnapshot = useMemo(() => () => resolveSession(ctx), [ctx])
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

function useThemeSnapshot(ctx) {
  const subscribe = useMemo(() => (onChange) => ctx.on('theme/change', onChange), [ctx])
  const getSnapshot = useMemo(() => () => ctx.theme.getTheme(), [ctx])
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

function fitScreen(xterm, fit, state, model) {
  const dimensions = fit?.proposeDimensions()
  const environment = state.environment
  if (dimensions === undefined || environment === undefined) return
  const cols = Math.min(dimensions.cols, environment.maxCols)
  const rows = Math.min(dimensions.rows, environment.maxRows)
  if (cols < 2 || rows < 1) return
  xterm.resize(cols, rows)
  model.resize(cols, rows)
}

function TerminalScreen({ state, model, label, theme }) {
  const element = useRef(null)
  const terminal = useRef(undefined)
  const fit = useRef(undefined)
  const colors = useRef(undefined)
  const lastRevision = useRef(0)
  const fontFamily = terminalFontFamily(theme?.fontFamilies?.terminal ?? '')
  const fontSize = theme?.fontSizes?.terminal ?? 13
  const current = useRef({ state, fontFamily, fontSize })
  current.current = { state, fontFamily, fontSize }

  useLayoutEffect(() => {
    const node = element.current
    if (node === null) return undefined
    const xterm = new Terminal({
      minimumContrastRatio: 4.5,
      cursorBlink: true,
      fontSize: current.current.fontSize,
      fontFamily: current.current.fontFamily,
      scrollback: current.current.state.environment?.scrollback ?? 0
    })
    const addon = new FitAddon()
    xterm.loadAddon(addon)
    xterm.open(node)
    const palette = new TerminalTheme(xterm)
    colors.current = palette
    xterm.textarea?.setAttribute('aria-label', label)
    terminal.current = xterm
    fit.current = addon
    lastRevision.current = 0
    let gestureAt = Number.NEGATIVE_INFINITY
    const gesture = () => {
      gestureAt = performance.now()
    }
    for (const type of INPUT_GESTURES) node.addEventListener(type, gesture, { capture: true, passive: true })
    const input = xterm.onData((data) => {
      model.write(data, performance.now() - gestureAt < TYPED_INPUT_WINDOW_MS && !FOCUS_REPORTS.has(data))
    })
    xterm.attachCustomKeyEventHandler((event) => {
      if (event.type !== 'keydown' || !event.ctrlKey || !event.shiftKey) return true
      if (event.code === 'KeyC') {
        event.preventDefault()
        if (xterm.hasSelection() && navigator.clipboard) {
          navigator.clipboard.writeText(xterm.getSelection()).catch(() => {})
        }
        return false
      }
      if (event.code === 'KeyV') {
        event.preventDefault()
        if (navigator.clipboard?.readText) {
          navigator.clipboard
            .readText()
            .then((text) => {
              if (text.length > 0) model.write(text, true)
            })
            .catch(() => {})
        }
        return false
      }
      return true
    })
    const measure = () => {
      const live = current.current.state
      if (!live.writable || node.clientWidth === 0 || node.clientHeight === 0) return
      fitScreen(xterm, addon, live, model)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => {
      observer.disconnect()
      for (const type of INPUT_GESTURES) node.removeEventListener(type, gesture, { capture: true })
      input.dispose()
      palette.dispose()
      xterm.dispose()
      terminal.current = undefined
      fit.current = undefined
      colors.current = undefined
    }
  }, [model])

  useLayoutEffect(() => {
    const node = element.current
    if (node === null || colors.current === undefined) return
    const style = getComputedStyle(node)
    colors.current.update(style.backgroundColor, style.color)
  }, [theme, model])

  useLayoutEffect(() => {
    const xterm = terminal.current
    if (xterm === undefined) return
    if (xterm.options.fontFamily === fontFamily && xterm.options.fontSize === fontSize) return
    xterm.options.fontFamily = fontFamily
    xterm.options.fontSize = fontSize
    const live = current.current.state
    const node = element.current
    if (live.writable && node !== null && node.clientWidth > 0 && node.clientHeight > 0) {
      fitScreen(xterm, fit.current, live, model)
    }
  }, [fontFamily, fontSize, model])

  useLayoutEffect(() => {
    const xterm = terminal.current
    const render = state.render
    if (xterm === undefined || render === undefined || render.revision <= lastRevision.current) return
    lastRevision.current = render.revision
    if (render.frame.type === 'snapshot') {
      xterm.reset()
      xterm.resize(render.frame.info.cols, render.frame.info.rows)
    }
    xterm.write(render.frame.type === 'snapshot' ? render.frame.screen : render.frame.data, () => {
      model.acknowledge(render.revision)
    })
  }, [state.render, model])

  useLayoutEffect(() => {
    const xterm = terminal.current
    if (xterm === undefined) return
    xterm.options.disableStdin = !state.writable
    const node = element.current
    if (state.writable && node !== null && node.clientWidth > 0 && node.clientHeight > 0) {
      fitScreen(xterm, fit.current, state, model)
    } else if (state.info !== undefined && !state.writable) {
      xterm.resize(state.info.cols, state.info.rows)
    }
  }, [state.writable, state.info?.cols, state.info?.rows, model])

  useEffect(() => {
    const xterm = terminal.current
    if (xterm !== undefined) xterm.textarea?.setAttribute('aria-label', label)
  }, [label])

  useEffect(() => {
    if (state.writable) terminal.current?.focus()
  }, [state.writable, state.phase])

  return (
    <div
      className="stmt-screen"
      ref={element}
      onMouseDown={() => {
        if (state.writable) terminal.current?.focus()
      }}
    />
  )
}

function TerminalBody({ view, state, theme, t, onStartNew }) {
  const issue = state.issue
  const missing = issue === 'missingTerminal'
  const ended = state.info?.state === 'exited' || state.phase === 'closed'
  const error =
    state.phase === 'disconnected'
      ? undefined
      : issue === undefined
        ? (state.error ?? state.info?.error)
        : t('issue.' + issue)
  let status
  if (state.phase === 'idle' || state.phase === 'loading') status = t('loading')
  else if (state.phase === 'creating' || state.phase === 'connecting' || state.phase === 'disconnected')
    status = t(state.phase)
  else if (state.info?.state === 'exited') status = t('exited', { code: String(state.info.exitCode ?? '—') })
  else if (state.info?.state === 'failed') status = t('unavailable')
  else if (state.phase === 'closed') status = t('closed')
  const retry = !ended && (state.phase === 'failed' || state.phase === 'disconnected')
  const readOnly = state.phase === 'connected' && state.info?.state === 'running' && !state.writable

  if (missing) {
    return (
      <div className="stmt-empty">
        <span className="stmt-glyph">
          <TerminalGlyph size={36} />
        </span>
        <p role="alert">{t('missingTerminal')}</p>
        <button type="button" className="stmt-button stmt-buttonPrimary" onClick={onStartNew}>
          {t('newTerminal')}
        </button>
      </div>
    )
  }

  return (
    <section className="stmt-root">
      {(status !== undefined || retry || readOnly) && (
        <div className="stmt-status" role="status">
          {status}
          {readOnly && (
            <>
              <span>{t('readonly')}</span>
              <button
                type="button"
                className="stmt-button"
                onClick={() => {
                  view.connect()
                }}
              >
                {t('takeControl')}
              </button>
            </>
          )}
          {retry &&
            (state.info === undefined ? (
              <button
                type="button"
                className="stmt-button"
                onClick={() => {
                  void view.refresh()
                }}
              >
                {t(state.phase === 'disconnected' ? 'reconnect' : 'retry')}
              </button>
            ) : (
              <button
                type="button"
                className="stmt-button"
                onClick={() => {
                  view.connect()
                }}
              >
                {t('reconnect')}
              </button>
            ))}
          {ended && (
            <button type="button" className="stmt-button stmt-buttonPrimary" onClick={onStartNew}>
              {t('newTerminal')}
            </button>
          )}
        </div>
      )}
      {state.info !== undefined && (
        <TerminalScreen state={state} model={view} label={t('terminalLabel')} theme={theme} />
      )}
      {error !== undefined && (
        <p className="stmt-error" role="alert">
          {t('failed', { message: error })}
        </p>
      )}
    </section>
  )
}

function makePage(ctx) {
  return function SystemTerminalPage({ t: injectedT }) {
    const t = injectedT ?? ctx.locale.bind(NS)
    const sessionId = useResolvedSession(ctx)
    const theme = useThemeSnapshot(ctx)
    const launch = useSyncExternalStore(subscribeLaunch, getLaunchRequest, getLaunchRequest)
    const [overrides, setOverrides] = useState({})
    const [closed, setClosed] = useState(false)
    const previousSession = useRef(sessionId)

    useEffect(() => {
      if (previousSession.current !== sessionId) {
        previousSession.current = sessionId
        setClosed(false)
      }
    }, [sessionId])

    const generation = sessionId === undefined ? 0 : (overrides[sessionId] ?? readGeneration(sessionId))
    const key = PANEL_ID + ':' + generation
    const contentId = panelContentId(generation)

    const view = useMemo(() => {
      if (sessionId === undefined || closed) return undefined
      return ctx.webTerminals.view(sessionId, key, contentId)
    }, [sessionId, key, contentId, closed])

    useEffect(() => {
      if (view === undefined) return undefined
      return view.mount()
    }, [view])

    const subscribeState = useMemo(
      () => (view === undefined ? NO_SUBSCRIBE : (onChange) => view.state.subscribe(onChange)),
      [view]
    )
    const getState = useMemo(() => (view === undefined ? () => EMPTY_STATE : () => view.state.getSnapshot()), [view])
    const state = useSyncExternalStore(subscribeState, getState, getState)

    function bumpGeneration(targetPath) {
      if (sessionId === undefined) return
      // An exited or failed terminal still counts toward the Session's retained
      // terminal quota. Close the old identity before allocating its replacement.
      if (view !== undefined) {
        const snapshot = view.state.getSnapshot()
        if (snapshot.issue !== 'missingTerminal') {
          ctx.webTerminals.close(sessionId, key, contentId)
        }
      }
      const next = (overrides[sessionId] ?? readGeneration(sessionId)) + 1
      storageRemove(targetKey(sessionId, generation))
      storageSet(generationKey(sessionId), String(next))
      if (typeof targetPath === 'string' && targetPath.length > 0) {
        storageSet(targetKey(sessionId, next), targetPath)
      }
      setOverrides((previous) => ({ ...previous, [sessionId]: next }))
      setClosed(false)
    }

    function startNew() {
      bumpGeneration(undefined)
    }

    // The workspace menu, its three-dot actions and the Files manager ask for a
    // terminal in one specific folder. Open a fresh shell and queue the cd below.
    useEffect(() => {
      if (launch === null || sessionId === undefined) return
      consumeLaunch(launch.id)
      bumpGeneration(launch.path)
    }, [launch, sessionId])

    const targetPath = sessionId !== undefined && !closed ? storageGet(targetKey(sessionId, generation)) : null

    // Once the fresh shell can take input, enter the requested folder exactly once.
    useEffect(() => {
      if (targetPath === null || targetPath === '' || view === undefined) return undefined
      if (state.phase !== 'connected' || state.writable !== true) return undefined
      const timer = window.setTimeout(() => {
        view.write('cd -- ' + shellQuote(targetPath) + '\r', false)
        storageRemove(targetKey(sessionId, generation))
      }, 250)
      return () => {
        window.clearTimeout(timer)
      }
    }, [targetPath, view, state.phase, state.writable, sessionId, generation])

    function closeCurrent() {
      if (sessionId === undefined || view === undefined) return
      storageRemove(targetKey(sessionId, generation))
      ctx.webTerminals.close(sessionId, key, contentId)
      setClosed(true)
    }

    const session = sessionId === undefined ? undefined : ctx.sessions.list.getSnapshot().byId?.[sessionId]
    const sessionTitle = session?.displayTitle ?? ''

    const busy =
      (state.info !== undefined && state.info.state === 'running' && state.phase !== 'closed') ||
      state.phase === 'loading' ||
      state.phase === 'creating' ||
      state.phase === 'connecting' ||
      state.phase === 'connected' ||
      state.phase === 'disconnected'
    const showNewInHeader =
      closed ||
      state.issue === 'missingTerminal' ||
      state.info?.state === 'exited' ||
      state.phase === 'closed' ||
      state.phase === 'failed'

    return (
      <section className="stmt-page" data-system-terminal>
        <style>
          {xtermCss}
          {CSS}
        </style>
        <header className="stmt-header">
          <div className="stmt-heading">
            <span className="stmt-glyph">
              <TerminalGlyph size={18} />
            </span>
            <span className="stmt-title">{t('title')}</span>
            {sessionTitle.length > 0 && (
              <span className="stmt-session" title={sessionTitle}>
                {t('forSession', { name: sessionTitle })}
              </span>
            )}
          </div>
          <div className="stmt-actions">
            {sessionId !== undefined &&
              (showNewInHeader ? (
                <button type="button" className="stmt-button" onClick={startNew}>
                  {t('newTerminal')}
                </button>
              ) : busy ? (
                <button type="button" className="stmt-button" onClick={closeCurrent}>
                  {t('closeTerminal')}
                </button>
              ) : (
                <button type="button" className="stmt-button" onClick={startNew}>
                  {t('newTerminal')}
                </button>
              ))}
          </div>
        </header>
        {sessionId === undefined ? (
          <div className="stmt-empty">
            <span className="stmt-glyph">
              <TerminalGlyph size={36} />
            </span>
            <p>{t('noSession')}</p>
          </div>
        ) : closed ? (
          <div className="stmt-empty">
            <span className="stmt-glyph">
              <TerminalGlyph size={36} />
            </span>
            <p>{t('closed')}</p>
            <button type="button" className="stmt-button stmt-buttonPrimary" onClick={startNew}>
              {t('newTerminal')}
            </button>
          </div>
        ) : view === undefined ? null : (
          <TerminalBody view={view} state={state} theme={theme} t={t} onStartNew={startNew} />
        )}
      </section>
    )
  }
}

function panelContentId(generation) {
  return PANEL_ID + ':' + generation
}

export const inject = ['slots', 'locale', 'webTerminals', 'sidebarRight', 'theme', 'sessions', 'layout', 'contextMenus']

export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { en }), 'system-terminal: dictionaries')
  const t = ctx.locale.bind(NS)
  ctx.effect(() => {
    const sync = () => {
      rememberSession(ctx.sidebarRight.mounted.getSnapshot())
    }
    sync()
    return ctx.sidebarRight.mounted.subscribe(sync)
  }, 'system-terminal: session memory')
  // Workspace three-dot menu: open a fresh shell in that workspace folder.
  ctx.effect(
    () =>
      ctx.slots.inject('contextMenu.icon', () =>
        ctx.slots.register(
          {
            name: 'contextMenu.icon',
            key: ICON_KEY
          },
          TerminalPanelIcon
        )
      ),
    'system-terminal: context menu icon'
  )
  ctx.effect(
    () =>
      ctx.contextMenus.register({
        id: 'system-terminal.workspace',
        target: 'workspace',
        order: 250,
        resolve: ({ path }) => [
          {
            id: 'terminal',
            label: t('openWorkspaceTerminal'),
            icon: { key: ICON_KEY },
            run: () => {
              requestLaunch(ctx, path)
            }
          }
        ]
      }),
    'system-terminal: workspace menu'
  )
  // The Files plugin opens a folder terminal through this small browser bridge
  // and listens for the two availability events. It stays optional: neither
  // plugin has to be installed for the other to work.
  ctx.effect(() => {
    const bridge = {
      openAt: (path) => {
        requestLaunch(ctx, path)
      }
    }
    window.__dshToolkitSystemTerminal = bridge
    window.dispatchEvent(new CustomEvent('dsh-toolkit:terminal-available'))
    return () => {
      if (window.__dshToolkitSystemTerminal === bridge) delete window.__dshToolkitSystemTerminal
      window.dispatchEvent(new CustomEvent('dsh-toolkit:terminal-unavailable'))
    }
  }, 'system-terminal: files bridge')
  // Older Files plugin releases used a DOM event instead of the bridge.
  ctx.effect(() => {
    const onOpen = (event) => {
      const detail = event && event.detail
      const path = detail && detail.path
      if (typeof path === 'string' && path.length > 0) requestLaunch(ctx, path)
    }
    window.addEventListener(LAUNCH_EVENT, onOpen)
    return () => {
      window.removeEventListener(LAUNCH_EVENT, onOpen)
    }
  }, 'system-terminal: legacy open-at event')
  ctx.slots.inject('main', () =>
    ctx.slots.register(
      {
        name: 'main',
        key: PANEL_ID,
        locale: NS
      },
      makePage(ctx)
    )
  )
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 6,
        label: () => t('panel'),
        locale: NS
      },
      TerminalPanelIcon
    )
  )
}
