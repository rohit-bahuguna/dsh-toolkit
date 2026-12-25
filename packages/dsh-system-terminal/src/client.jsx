/**
 * System terminal: a real interactive Linux shell page in the left sidebar.
 *
 * The page owns a per-Session list of terminal occurrences. Each occurrence is
 * a Harness user terminal created through ctx.webTerminals (real PTY, xterm on
 * the browser side). Every occurrence records the folder it was opened in; the
 * first time that occurrence connects, the page sends one shell-quoted cd into
 * it. Terminals live in the page while it is mounted and survive a browser
 * reload through the terminal controller's saved bindings.
 */
import * as React from 'react'
import { createPortal } from 'react-dom'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import xtermCss from '@xterm/xterm/css/xterm.css'
import { CSS } from './styles.js'
import { TerminalTheme } from './theme.js'
import { shellQuote } from './shell-quote.js'
import { entryNameProblem, folderUploadPart, numberedName } from './picker-helpers.js'

const { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } = React

const PANEL_ID = 'system-terminal'
const NS = 'systemTerminal'
const API_ROOT = 'api/system-terminal'
const SESSION_STORAGE_KEY = 'system-terminal:last-session'
const TERMINALS_PREFIX = 'system-terminal:terminals:'
const ACTIVE_PREFIX = 'system-terminal:active:'
const LEGACY_GENERATION_PREFIX = 'system-terminal:generation:'
const LEGACY_TARGET_PREFIX = 'system-terminal:target:'
const LAUNCH_EVENT = 'system-terminal:open-at'
const ICON_KEY = 'system-terminal.terminal'
const TYPED_INPUT_WINDOW_MS = 250
const INPUT_GESTURES = ['keydown', 'beforeinput', 'paste', 'compositionend', 'drop', 'mousedown', 'touchstart']
const FOCUS_REPORTS = new Set(['\x1b[I', '\x1b[O'])
const TERMINAL_FONT_STACK = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'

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
  'issue.view': 'The terminal view failed.',
  terminals: 'Terminals',
  killTerminal: 'Kill terminal',
  killTerminalNamed: 'Kill {name}',
  killAllTerminals: 'Kill all terminals',
  killAllTitle: 'Kill all terminals?',
  killAllBody: 'This stops all {count} terminals open in this page. Terminals in the right sidebar are not affected.',
  killAllConfirm: 'Kill all',
  cancel: 'Cancel',
  close: 'Close',
  removeTerminal: 'Remove terminal',
  emptyTerminalsTitle: 'No terminals open',
  emptyTerminalsBody: 'Open a new terminal in the folder you choose.',
  folderPickerTitle: 'New terminal — choose a folder',
  folderPath: 'Folder path',
  go: 'Go',
  home: 'Home',
  openThisFolder: 'Open in this folder',
  loadingFolders: 'Loading folders…',
  foldersEmpty: 'This folder is empty.',
  folderLoadError: 'Could not list this folder: {message}',
  truncatedFolder: 'More items exist in this folder than can be shown here.',
  newFile: 'New file',
  newFolder: 'New folder',
  uploadFiles: 'Upload files',
  uploadFolder: 'Upload folder',
  uploadFolderHint: 'Upload folder (empty subfolders are skipped)',
  fileNameLabel: 'File name',
  folderNameLabel: 'Folder name',
  fileNamePlaceholder: 'untitled.txt',
  folderNamePlaceholder: 'New folder',
  create: 'Create',
  nameRequired: 'Enter a name.',
  nameInvalid: 'Use a single name without slashes or control characters.',
  createdFile: 'Created {name}',
  createdFolder: 'Created folder {name}',
  uploading: 'Uploading {current} of {total}: {name}',
  uploadDoneOne: 'Uploaded 1 item.',
  uploadDoneMany: 'Uploaded {count} items.',
  uploadFailed: 'Upload failed: {message}',
  uploadPartial: 'Uploaded {uploaded} of {total}; {failed} failed: {names}',
  uploadFolderEmpty: 'No files were found in that folder.',
  uploadInvalidPath: 'The browser did not report a folder path for {name}.',
  uploadTooLong: 'No available name was found for the uploaded folder.',
  uploadFailedFolder: 'Could not create the uploaded folder: {message}',
  preparingFolder: 'Preparing folder {name}…'
}

/** Last non-empty Session seen on screen, so the Terminal page keeps its chat owner. */
let rememberedSession

/** Pending "open a terminal at this folder" requests consumed by the Terminal page. */
let launchSequence = 0
let pendingLaunches = []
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

function rememberSession(sessionId) {
  if (typeof sessionId !== 'string' || sessionId.length === 0) return
  rememberedSession = sessionId
  storageSet(SESSION_STORAGE_KEY, sessionId)
}

function terminalsKey(sessionId) {
  return TERMINALS_PREFIX + sessionId
}

function activeKey(sessionId) {
  return ACTIVE_PREFIX + sessionId
}

function legacyGenerationKey(sessionId) {
  return LEGACY_GENERATION_PREFIX + sessionId
}

function legacyTargetKey(sessionId, generation) {
  return LEGACY_TARGET_PREFIX + sessionId + ':' + generation
}

function subscribeLaunch(listener) {
  launchListeners.add(listener)
  return () => {
    launchListeners.delete(listener)
  }
}

function getPendingLaunches() {
  return pendingLaunches
}

function consumeLaunch(id) {
  const before = pendingLaunches.length
  pendingLaunches = pendingLaunches.filter((launch) => launch.id !== id)
  if (pendingLaunches.length !== before) {
    for (const listener of launchListeners) listener()
  }
}

function requestLaunch(ctx, path) {
  if (typeof path !== 'string' || path.length === 0) return
  pendingLaunches = [...pendingLaunches, { id: ++launchSequence, path }]
  for (const listener of launchListeners) listener()
  try {
    ctx.layout.selectPanel(PANEL_ID)
  } catch (error) {
    console.error('system-terminal: could not select the terminal panel', error)
  }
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

function titleFromFolder(folder) {
  if (typeof folder !== 'string' || folder.length === 0) return 'Terminal'
  const trimmed = folder.replace(/[\\/]+$/, '')
  if (trimmed === '') return folder.startsWith('/') ? '/' : folder
  const parts = trimmed.split(/[\\/]/)
  const last = parts[parts.length - 1]
  return last === undefined || last.length === 0 ? 'Terminal' : last
}

function newEntryId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return 'st-' + crypto.randomUUID()
  }
  return 'st-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
}

function makeEntry(entries, folder) {
  const cleanFolder = typeof folder === 'string' ? folder : ''
  const base = titleFromFolder(cleanFolder)
  const used = new Set(entries.map((entry) => entry.title))
  let title = base
  let number = 2
  while (used.has(title)) {
    title = base + ' (' + number + ')'
    number += 1
  }
  return { id: newEntryId(), folder: cleanFolder, title, applied: cleanFolder.length === 0 }
}

function normalizeEntry(value) {
  if (value === null || typeof value !== 'object') return null
  const id = value.id
  if (typeof id !== 'string' || id.length === 0) return null
  const folder = typeof value.folder === 'string' ? value.folder : ''
  const title = typeof value.title === 'string' && value.title.length > 0 ? value.title : titleFromFolder(folder)
  return { id, folder, title, applied: value.applied !== false }
}

function readEntries(sessionId) {
  const raw = storageGet(terminalsKey(sessionId))
  if (raw === null) return null
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const entries = []
    for (const value of parsed) {
      const entry = normalizeEntry(value)
      if (entry !== null) entries.push(entry)
    }
    return entries
  } catch {
    return []
  }
}

function writeEntries(sessionId, entries) {
  storageSet(terminalsKey(sessionId), JSON.stringify(entries))
}

function writeActive(sessionId, activeId) {
  storageSet(activeKey(sessionId), activeId ?? '')
}

/**
 * First load after upgrading from the single-terminal page: adopt the saved
 * binding of the previous "primary" terminal so it stays reachable here.
 */
function migrateLegacy(ctx, sessionId) {
  const rawGeneration = storageGet(legacyGenerationKey(sessionId))
  const generation = rawGeneration === null ? 0 : Number.parseInt(rawGeneration, 10)
  if (!Number.isFinite(generation) || generation < 0) return []
  const contentId = 'system-terminal:' + generation
  let bound
  try {
    bound = ctx.webTerminals.boundTerminal(sessionId, contentId)
  } catch {
    return []
  }
  if (bound === undefined) return []
  const target = storageGet(legacyTargetKey(sessionId, generation))
  const cwd = ctx.sessions.list.getSnapshot().byId?.[sessionId]?.cwd
  const folder = typeof target === 'string' && target.length > 0 ? target : typeof cwd === 'string' ? cwd : ''
  return [{ id: contentId, folder, title: titleFromFolder(folder), applied: true }]
}

function loadWorkspace(ctx, sessionId) {
  let entries = readEntries(sessionId)
  if (entries === null) {
    entries = migrateLegacy(ctx, sessionId)
    writeEntries(sessionId, entries)
  }
  const savedActive = storageGet(activeKey(sessionId))
  const activeId = entries.some((entry) => entry.id === savedActive) ? savedActive : entries[0]?.id
  return { entries, activeId }
}

function routeUrl(suffix, query) {
  const url = new URL(`${API_ROOT}/${suffix}`, document.baseURI)
  if (query !== undefined) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null) url.searchParams.set(key, String(value))
    }
  }
  return url
}

function parseJsonResponse(response, text) {
  let payload
  if (text.length > 0) {
    try {
      payload = JSON.parse(text)
    } catch {
      /* non-JSON failures use the raw status below */
    }
  }
  if (!response.ok || payload?.ok !== true) {
    const message = payload?.error?.message ?? (text.trim() || `Request failed (${response.status}).`)
    const error = new Error(message)
    error.code = payload?.error?.code
    error.status = response.status
    throw error
  }
  return payload
}

async function jsonRequest(suffix, { method = 'GET', query, body, signal } = {}) {
  const response = await fetch(routeUrl(suffix, query), {
    method,
    headers: {
      accept: 'application/json',
      ...(body === undefined ? {} : { 'content-type': 'application/json' })
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin',
    signal
  })
  return parseJsonResponse(response, await response.text())
}

async function uploadFileTo(directory, file, { relative, signal } = {}) {
  const query = relative === undefined ? { path: directory, name: file.name } : { path: directory, relative }
  const response = await fetch(routeUrl('upload', query), {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/octet-stream' },
    body: file,
    credentials: 'same-origin',
    signal
  })
  return parseJsonResponse(response, await response.text())
}

function formatBytes(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  return `${value >= 10 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`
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

function CloseGlyph({ size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="m4 4 8 8M12 4l-8 8" />
    </svg>
  )
}

function PlusGlyph({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M8 3v10M3 8h10" />
    </svg>
  )
}

function TrashGlyph({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.8 4.4h10.4M6.2 4.4V3.1c0-.4.3-.7.7-.7h2.2c.4 0 .7.3.7.7v1.3M4 4.4l.6 8.2c0 .4.4.8.9.8h5c.5 0 .9-.4.9-.8l.6-8.2M6.5 6.6v4.3M9.5 6.6v4.3" />
    </svg>
  )
}

function FolderGlyph({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M1.8 4.2c0-.5.4-.9.9-.9h3.1l1.3 1.4h5.2c.5 0 .9.4.9.9v5.9c0 .5-.4.9-.9.9H2.7c-.5 0-.9-.4-.9-.9V4.2Z" />
    </svg>
  )
}

function FileGlyph({ size = 15 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 1.8h5l3 3v9.4H4V1.8Z" />
      <path d="M9 1.8v3h3" />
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

function TerminalScreen({ state, model, label, theme, active }) {
  const element = useRef(null)
  const terminal = useRef(undefined)
  const fit = useRef(undefined)
  const colors = useRef(undefined)
  const lastRevision = useRef(0)
  const fontFamily = terminalFontFamily(theme?.fontFamilies?.terminal ?? '')
  const fontSize = theme?.fontSizes?.terminal ?? 13
  const current = useRef({ state, active, fontFamily, fontSize })
  current.current = { state, active, fontFamily, fontSize }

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
      const live = current.current
      if (!live.active || !live.state.writable || node.clientWidth === 0 || node.clientHeight === 0) return
      fitScreen(xterm, addon, live.state, model)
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
    if (current.current.active && live.writable && node !== null && node.clientWidth > 0 && node.clientHeight > 0) {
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
    if (active && state.writable && node !== null && node.clientWidth > 0 && node.clientHeight > 0) {
      fitScreen(xterm, fit.current, state, model)
    } else if (state.info !== undefined && !state.writable) {
      xterm.resize(state.info.cols, state.info.rows)
    }
  }, [active, state.writable, state.info?.cols, state.info?.rows, model])

  useEffect(() => {
    const xterm = terminal.current
    if (xterm !== undefined) xterm.textarea?.setAttribute('aria-label', label)
  }, [label])

  useEffect(() => {
    if (active && state.writable) terminal.current?.focus()
  }, [active, state.writable, state.phase])

  return (
    <div
      className="stmt-screen"
      ref={element}
      onMouseDown={() => {
        if (active && state.writable) terminal.current?.focus()
      }}
    />
  )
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

function TerminalBody({ view, state, theme, t, active, onNew, onClose }) {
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
        <div className="stmt-emptyActions">
          <button type="button" className="stmt-button stmt-buttonPrimary" onClick={onNew}>
            {t('newTerminal')}
          </button>
          <button type="button" className="stmt-button" onClick={onClose}>
            {t('removeTerminal')}
          </button>
        </div>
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
            <>
              <button type="button" className="stmt-button stmt-buttonPrimary" onClick={onNew}>
                {t('newTerminal')}
              </button>
              <button type="button" className="stmt-button" onClick={onClose}>
                {t('closeTerminal')}
              </button>
            </>
          )}
        </div>
      )}
      {state.info !== undefined && (
        <TerminalScreen state={state} model={view} label={t('terminalLabel')} theme={theme} active={active} />
      )}
      {error !== undefined && (
        <p className="stmt-error" role="alert">
          {t('failed', { message: error })}
        </p>
      )}
    </section>
  )
}

function TerminalPane({ ctx, sessionId, entry, active, theme, t, onKill, onNew, onFolderApplied }) {
  const view = useMemo(() => ctx.webTerminals.view(sessionId, entry.id, entry.id), [ctx, sessionId, entry.id])

  useEffect(() => {
    if (view === undefined) return undefined
    return view.mount()
  }, [view])

  const subscribeState = useMemo(() => (onChange) => view.state.subscribe(onChange), [view])
  const getState = useMemo(() => () => view.state.getSnapshot(), [view])
  const state = useSyncExternalStore(subscribeState, getState, getState)
  const appliedRef = useRef(onFolderApplied)
  appliedRef.current = onFolderApplied
  const holdRetries = useRef(0)

  // The shared terminal service briefly owns window holds for sidebar tabs; a
  // view mounted by this page can lose such a hold while another terminal is
  // being allocated. The shell is still alive, so reattach without asking.
  useEffect(() => {
    if (state.phase === 'connected') {
      holdRetries.current = 0
      return undefined
    }
    if (state.phase !== 'failed' || state.info === undefined || state.info.state !== 'running') return undefined
    const message = state.error ?? ''
    if (!/window hold released/i.test(message)) return undefined
    if (holdRetries.current >= 8) return undefined
    holdRetries.current += 1
    const delay = 120 * Math.min(4, holdRetries.current)
    const timer = window.setTimeout(() => {
      view.connect()
    }, delay)
    return () => {
      window.clearTimeout(timer)
    }
  }, [state.phase, state.error, state.info?.state, view])

  useEffect(() => {
    if (entry.applied !== false || entry.folder === '') return undefined
    if (state.phase !== 'connected' || state.writable !== true) return undefined
    const timer = window.setTimeout(() => {
      view.write('cd -- ' + shellQuote(entry.folder) + '\r', false)
      appliedRef.current(entry.id)
    }, 250)
    return () => {
      window.clearTimeout(timer)
    }
  }, [entry.applied, entry.folder, entry.id, state.phase, state.writable, view])

  return (
    <div className="stmt-pane" style={{ display: active ? undefined : 'none' }}>
      <TerminalBody
        view={view}
        state={state}
        theme={theme}
        t={t}
        active={active}
        onNew={onNew}
        onClose={() => {
          onKill(entry.id)
        }}
      />
    </div>
  )
}

function NameDialog({ title, label, placeholder, initialValue = '', submitLabel, onClose, onSubmit, t }) {
  const inputId = useId()
  const formId = useId()
  const [value, setValue] = useState(initialValue)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(undefined)
  const [touched, setTouched] = useState(false)
  const problem = entryNameProblem(value)
  const validation = problem === null ? undefined : t(problem === 'required' ? 'nameRequired' : 'nameInvalid')
  const validationId = inputId + '-validation'
  const errorId = inputId + '-error'

  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape' || busy) return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
    }
  }, [busy, onClose])

  async function submit(event) {
    event.preventDefault()
    setTouched(true)
    if (problem !== null || busy) return
    setBusy(true)
    setError(undefined)
    try {
      await onSubmit(value)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError))
    } finally {
      setBusy(false)
    }
  }

  function close() {
    if (!busy) onClose()
  }

  const describedBy =
    [touched && validation !== undefined ? validationId : null, error !== undefined ? errorId : null]
      .filter(Boolean)
      .join(' ') || undefined

  return createPortal(
    <div
      className="stmt-modalBackdrop stmt-modalBackdropNested"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="stmt-modal stmt-modalNarrow" role="dialog" aria-modal="true" aria-label={title}>
        <header className="stmt-modalHeader">
          <h2 className="stmt-modalTitle">{title}</h2>
          <button
            type="button"
            className="stmt-iconButton"
            aria-label={t('close')}
            title={t('close')}
            onClick={close}
            disabled={busy}
          >
            <CloseGlyph />
          </button>
        </header>
        <form id={formId} className="stmt-nameForm" onSubmit={submit} noValidate>
          <label className="stmt-fieldLabel" htmlFor={inputId}>
            {label}
          </label>
          <input
            id={inputId}
            className="stmt-pathInput"
            value={value}
            placeholder={placeholder}
            onChange={(event) => {
              setValue(event.currentTarget.value)
              if (error !== undefined) setError(undefined)
            }}
            onBlur={() => {
              setTouched(true)
            }}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
            disabled={busy}
            aria-invalid={touched && validation !== undefined ? 'true' : undefined}
            aria-describedby={describedBy}
          />
          {touched && validation !== undefined ? (
            <p id={validationId} className="stmt-fieldError" role="alert">
              {validation}
            </p>
          ) : null}
          {error !== undefined ? (
            <p id={errorId} className="stmt-fieldError" role="alert">
              {error}
            </p>
          ) : null}
        </form>
        <footer className="stmt-modalFooter">
          <span className="stmt-modalPath" />
          <div className="stmt-modalActions">
            <button type="button" className="stmt-button" onClick={close} disabled={busy}>
              {t('cancel')}
            </button>
            <button
              type="submit"
              form={formId}
              className="stmt-button stmt-buttonPrimary"
              disabled={busy || (touched && validation !== undefined)}
            >
              {submitLabel}
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  )
}

function FolderPicker({ initialPath, t, onCancel, onPick }) {
  const [request, setRequest] = useState({ path: initialPath || '', nonce: 0 })
  const [draft, setDraft] = useState(initialPath || '')
  const [listing, setListing] = useState(undefined)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(undefined)
  const [naming, setNaming] = useState(null)
  const [notice, setNotice] = useState(null)
  const [uploading, setUploading] = useState(null)
  const uploadInputRef = useRef(null)
  const uploadFolderInputRef = useRef(null)
  const uploadAbortRef = useRef(null)
  const noticeSeqRef = useRef(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(undefined)
    setListing(undefined)
    const path = request.path === '' ? undefined : request.path
    Promise.resolve()
      .then(() => jsonRequest('list', { query: { path }, signal: controller.signal }))
      .then((result) => {
        if (controller.signal.aborted) return
        setListing(result)
        setDraft(result.path)
        setLoading(false)
      })
      .catch((reason) => {
        if (controller.signal.aborted) return
        setError(reason instanceof Error ? reason.message : String(reason))
        setLoading(false)
      })
    return () => {
      controller.abort()
    }
  }, [request])

  useEffect(() => {
    uploadFolderInputRef.current?.setAttribute('webkitdirectory', '')
  }, [listing])

  useEffect(() => {
    return () => {
      uploadAbortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (naming !== null) return undefined
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  }, [naming, onCancel])

  function setNoticeMessage(text, tone = 'success') {
    noticeSeqRef.current += 1
    setNotice({ id: noticeSeqRef.current, text, tone })
  }

  function navigate(path) {
    setDraft(path)
    setNotice(null)
    setRequest((previous) => ({ path, nonce: previous.nonce + 1 }))
  }

  function reload(path) {
    if (path === '') return
    setRequest((previous) => ({ path, nonce: previous.nonce + 1 }))
  }

  function submit(event) {
    event.preventDefault()
    if (uploading !== null) return
    navigate(draft.trim())
  }

  const isUploading = uploading !== null
  const canAct = listing !== undefined && !loading && error === undefined && !isUploading

  async function submitCreate(name) {
    if (listing === undefined || naming === null) return
    const kind = naming.kind
    const directory = listing.path
    const result = await jsonRequest('create', {
      method: 'POST',
      body: { dir: directory, name, type: kind }
    })
    setNaming(null)
    setNotice(null)
    setNoticeMessage(t(kind === 'file' ? 'createdFile' : 'createdFolder', { name: result.name }))
    reload(directory)
  }

  function reportUploadResult(uploaded, total, failures) {
    if (failures.length === 0) {
      setNoticeMessage(uploaded === 1 ? t('uploadDoneOne') : t('uploadDoneMany', { count: String(uploaded) }))
      return
    }
    if (total === 1 && failures.length === 1) {
      setNoticeMessage(t('uploadFailed', { message: failures[0].message }), 'error')
      return
    }
    const names =
      failures
        .slice(0, 4)
        .map((item) => item.name)
        .join(', ') + (failures.length > 4 ? '…' : '')
    setNoticeMessage(
      t('uploadPartial', {
        uploaded: String(uploaded),
        total: String(total),
        failed: String(failures.length),
        names
      }),
      'error'
    )
  }

  async function uploadFiles(files, folderUpload) {
    if (listing === undefined || isUploading || files.length === 0) return
    const directory = listing.path
    setNotice(null)
    const controller = new AbortController()
    uploadAbortRef.current = controller
    let uploaded = 0
    const failures = []
    try {
      if (!folderUpload) {
        for (let index = 0; index < files.length; index += 1) {
          if (controller.signal.aborted) break
          const file = files[index]
          setUploading({ current: index + 1, total: files.length, name: file.name })
          try {
            await uploadFileTo(directory, file, { signal: controller.signal })
            uploaded += 1
          } catch (uploadError) {
            if (controller.signal.aborted || uploadError?.name === 'AbortError') break
            failures.push({
              name: file.name,
              message: uploadError instanceof Error ? uploadError.message : String(uploadError)
            })
          }
        }
      } else {
        const entries = []
        for (const file of files) {
          const part = folderUploadPart(file.webkitRelativePath)
          if (part === null) {
            failures.push({
              name: file.name,
              message: t('uploadInvalidPath', { name: file.name })
            })
            continue
          }
          entries.push({ file, part })
        }
        const top = entries[0]?.part.folder
        if (entries.length === 0) {
          setNoticeMessage(failures.length > 0 ? failures[0].message : t('uploadFolderEmpty'), 'error')
          return
        }
        setUploading({ current: 0, total: entries.length, name: top })
        let folder
        for (let index = 0; index < 1000; index += 1) {
          const candidate = numberedName(top, index)
          try {
            folder = await jsonRequest('create', {
              method: 'POST',
              body: { dir: directory, name: candidate, type: 'directory' },
              signal: controller.signal
            })
            break
          } catch (createError) {
            if (createError?.code === 'already-exists') continue
            throw createError
          }
        }
        if (folder === undefined) throw new Error(t('uploadTooLong'))
        for (let index = 0; index < entries.length; index += 1) {
          if (controller.signal.aborted) break
          const { file, part } = entries[index]
          setUploading({
            current: index + 1,
            total: entries.length,
            name: part.folder + '/' + part.relative
          })
          try {
            await uploadFileTo(folder.path, file, { relative: part.relative, signal: controller.signal })
            uploaded += 1
          } catch (uploadError) {
            if (controller.signal.aborted || uploadError?.name === 'AbortError') break
            failures.push({
              name: part.folder + '/' + part.relative,
              message: uploadError instanceof Error ? uploadError.message : String(uploadError)
            })
          }
        }
      }
    } catch (uploadError) {
      if (!controller.signal.aborted) {
        failures.push({
          name: folderUpload ? entriesTop(files) : (files[0]?.name ?? ''),
          message: uploadError instanceof Error ? uploadError.message : String(uploadError)
        })
      }
    } finally {
      if (uploadAbortRef.current === controller) uploadAbortRef.current = null
      setUploading(null)
    }
    if (controller.signal.aborted) return
    reload(directory)
    reportUploadResult(uploaded, files.length, failures)
  }

  function entriesTop(files) {
    const first = folderUploadPart(files[0]?.webkitRelativePath)
    return first === null || first === undefined ? (files[0]?.name ?? '') : first.folder
  }

  function handleUploadInput(event, folderUpload) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    void uploadFiles(files, folderUpload)
  }

  return (
    <div
      className="stmt-modalBackdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div className="stmt-modal" role="dialog" aria-modal="true" aria-label={t('folderPickerTitle')}>
        <header className="stmt-modalHeader">
          <h2 className="stmt-modalTitle">{t('folderPickerTitle')}</h2>
          <button
            type="button"
            className="stmt-iconButton"
            aria-label={t('close')}
            title={t('close')}
            onClick={onCancel}
          >
            <CloseGlyph />
          </button>
        </header>
        <form className="stmt-pathForm" onSubmit={submit}>
          <label className="stmt-srOnly" htmlFor="stmt-folder-path">
            {t('folderPath')}
          </label>
          <input
            id="stmt-folder-path"
            className="stmt-pathInput"
            value={draft}
            disabled={isUploading}
            onChange={(event) => {
              setDraft(event.target.value)
            }}
            aria-label={t('folderPath')}
            placeholder="/path/to/folder"
            spellCheck={false}
            autoFocus
          />
          <button type="submit" className="stmt-button" disabled={isUploading}>
            {t('go')}
          </button>
          <button
            type="button"
            className="stmt-button"
            disabled={isUploading}
            onClick={() => {
              navigate('')
            }}
          >
            {t('home')}
          </button>
        </form>
        {listing !== undefined && (
          <nav className="stmt-crumbs" aria-label={t('folderPath')}>
            {listing.crumbs.map((crumb, index) => (
              <span key={crumb.path} className="stmt-crumbWrap">
                {index > 0 ? (
                  <span className="stmt-crumbSep" aria-hidden="true">
                    ›
                  </span>
                ) : null}
                <button
                  type="button"
                  className="stmt-crumb"
                  disabled={isUploading}
                  onClick={() => {
                    navigate(crumb.path)
                  }}
                >
                  {crumb.name}
                </button>
              </span>
            ))}
          </nav>
        )}
        {listing !== undefined && (
          <div className="stmt-toolbar" role="group" aria-label={t('folderPickerTitle')}>
            <button
              type="button"
              className="stmt-button"
              disabled={!canAct}
              onClick={() => {
                setNotice(null)
                setNaming({ kind: 'file' })
              }}
            >
              {t('newFile')}
            </button>
            <button
              type="button"
              className="stmt-button"
              disabled={!canAct}
              onClick={() => {
                setNotice(null)
                setNaming({ kind: 'directory' })
              }}
            >
              {t('newFolder')}
            </button>
            <button
              type="button"
              className="stmt-button"
              disabled={!canAct}
              onClick={() => uploadInputRef.current?.click()}
            >
              {t('uploadFiles')}
            </button>
            <button
              type="button"
              className="stmt-button"
              title={t('uploadFolderHint')}
              disabled={!canAct}
              onClick={() => uploadFolderInputRef.current?.click()}
            >
              {t('uploadFolder')}
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              multiple
              hidden
              data-testid="stmt-upload-files"
              onChange={(event) => handleUploadInput(event, false)}
            />
            <input
              ref={uploadFolderInputRef}
              type="file"
              multiple
              hidden
              data-testid="stmt-upload-folder"
              onChange={(event) => handleUploadInput(event, true)}
            />
          </div>
        )}
        {notice !== null ? (
          <p
            className={'stmt-notice ' + (notice.tone === 'error' ? 'stmt-noticeError' : 'stmt-noticeSuccess')}
            role={notice.tone === 'error' ? 'alert' : 'status'}
          >
            {notice.text}
          </p>
        ) : null}
        {uploading !== null ? (
          <p className="stmt-uploadStatus" role="status">
            {uploading.current === 0
              ? t('preparingFolder', { name: uploading.name })
              : t('uploading', {
                  current: String(uploading.current),
                  total: String(uploading.total),
                  name: uploading.name
                })}
          </p>
        ) : null}
        <div className="stmt-dirList" role="region" aria-label={t('folderPickerTitle')}>
          {loading ? <p className="stmt-dirStatus">{t('loadingFolders')}</p> : null}
          {!loading && error !== undefined ? (
            <p className="stmt-dirStatus stmt-dirError" role="alert">
              {t('folderLoadError', { message: error })}
            </p>
          ) : null}
          {!loading && error === undefined && listing !== undefined && listing.entries.length === 0 ? (
            <p className="stmt-dirStatus">{t('foldersEmpty')}</p>
          ) : null}
          {!loading && error === undefined && listing !== undefined && listing.truncated ? (
            <p className="stmt-dirStatus">{t('truncatedFolder')}</p>
          ) : null}
          {!loading && error === undefined && listing !== undefined
            ? listing.entries.map((entry) =>
                entry.type === 'directory' ? (
                  <button
                    key={entry.path}
                    type="button"
                    className="stmt-dirRow"
                    disabled={isUploading}
                    onClick={() => {
                      navigate(entry.path)
                    }}
                    title={entry.path}
                  >
                    <span className="stmt-dirIcon" aria-hidden="true">
                      <FolderGlyph size={15} />
                    </span>
                    <span className="stmt-dirName">{entry.name}</span>
                  </button>
                ) : (
                  <div key={entry.path} className="stmt-dirRow stmt-dirRowFile" title={entry.path}>
                    <span className="stmt-dirIcon" aria-hidden="true">
                      <FileGlyph size={15} />
                    </span>
                    <span className="stmt-dirName">{entry.name}</span>
                    {entry.type === 'file' ? <span className="stmt-dirMeta">{formatBytes(entry.size)}</span> : null}
                  </div>
                )
              )
            : null}
        </div>
        <footer className="stmt-modalFooter">
          <span className="stmt-modalPath" title={listing?.path ?? ''}>
            {listing?.path ?? ''}
          </span>
          <div className="stmt-modalActions">
            <button type="button" className="stmt-button" onClick={onCancel}>
              {t('cancel')}
            </button>
            <button
              type="button"
              className="stmt-button stmt-buttonPrimary"
              disabled={listing === undefined || loading || error !== undefined || isUploading}
              onClick={() => {
                if (listing !== undefined) onPick(listing.path)
              }}
            >
              {t('openThisFolder')}
            </button>
          </div>
        </footer>
      </div>
      {naming !== null &&
        createPortal(
          <NameDialog
            key={naming.kind}
            title={t(naming.kind === 'file' ? 'newFile' : 'newFolder')}
            label={t(naming.kind === 'file' ? 'fileNameLabel' : 'folderNameLabel')}
            placeholder={t(naming.kind === 'file' ? 'fileNamePlaceholder' : 'folderNamePlaceholder')}
            submitLabel={t('create')}
            t={t}
            onClose={() => {
              setNaming(null)
            }}
            onSubmit={submitCreate}
          />,
          document.body
        )}
    </div>
  )
}

function ConfirmKillAll({ count, t, onCancel, onConfirm }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
    }
  }, [onCancel])

  return (
    <div
      className="stmt-modalBackdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <div className="stmt-modal stmt-modalNarrow" role="alertdialog" aria-modal="true" aria-label={t('killAllTitle')}>
        <header className="stmt-modalHeader">
          <h2 className="stmt-modalTitle">{t('killAllTitle')}</h2>
          <button
            type="button"
            className="stmt-iconButton"
            aria-label={t('close')}
            title={t('close')}
            onClick={onCancel}
          >
            <CloseGlyph />
          </button>
        </header>
        <div className="stmt-modalBody">
          <p>{t('killAllBody', { count: String(count) })}</p>
        </div>
        <footer className="stmt-modalFooter">
          <div className="stmt-modalActions stmt-modalActionsEnd">
            <button type="button" className="stmt-button" onClick={onCancel}>
              {t('cancel')}
            </button>
            <button type="button" className="stmt-button stmt-buttonDanger" onClick={onConfirm}>
              {t('killAllConfirm')}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

function TerminalWorkspace({ ctx, sessionId, theme, t }) {
  const launches = useSyncExternalStore(subscribeLaunch, getPendingLaunches, getPendingLaunches)
  const [workspace, setWorkspace] = useState(() => loadWorkspace(ctx, sessionId))
  const [picker, setPicker] = useState(null)
  const [confirmKillAll, setConfirmKillAll] = useState(false)
  const handledLaunches = useRef(new Set())
  const { entries } = workspace

  useEffect(() => {
    writeEntries(sessionId, workspace.entries)
    writeActive(sessionId, workspace.activeId)
  }, [workspace, sessionId])

  useEffect(() => {
    const fresh = launches.filter((launch) => !handledLaunches.current.has(launch.id))
    if (fresh.length === 0) return
    for (const launch of fresh) {
      handledLaunches.current.add(launch.id)
      consumeLaunch(launch.id)
    }
    setWorkspace((previous) => {
      const nextEntries = [...previous.entries]
      let last
      for (const launch of fresh) {
        last = makeEntry(nextEntries, launch.path)
        nextEntries.push(last)
      }
      if (last === undefined) return previous
      return { entries: nextEntries, activeId: last.id }
    })
  }, [launches])

  const activeEntry = entries.find((entry) => entry.id === workspace.activeId) ?? entries[0]
  const session = ctx.sessions.list.getSnapshot().byId?.[sessionId]
  const sessionTitle = session?.displayTitle ?? ''

  function addTerminal(folder) {
    setPicker(null)
    setWorkspace((previous) => {
      const entry = makeEntry(previous.entries, folder)
      return { entries: [...previous.entries, entry], activeId: entry.id }
    })
  }

  function openPicker() {
    const current = entries.find((entry) => entry.id === workspace.activeId) ?? entries[0]
    const initialPath = current?.folder || session?.cwd || ''
    setPicker({ initialPath })
  }

  function selectTerminal(id) {
    setWorkspace((previous) => ({ ...previous, activeId: id }))
  }

  function killTerminal(id) {
    ctx.webTerminals.close(sessionId, id, id)
    setWorkspace((previous) => {
      const index = previous.entries.findIndex((entry) => entry.id === id)
      if (index < 0) return previous
      const nextEntries = previous.entries.filter((entry) => entry.id !== id)
      let activeId = previous.activeId
      if (activeId === id) activeId = nextEntries[Math.min(index, nextEntries.length - 1)]?.id
      return { entries: nextEntries, activeId }
    })
  }

  function killAllTerminals() {
    for (const entry of entries) ctx.webTerminals.close(sessionId, entry.id, entry.id)
    setWorkspace({ entries: [], activeId: undefined })
    setConfirmKillAll(false)
  }

  function markFolderApplied(id) {
    setWorkspace((previous) => {
      const index = previous.entries.findIndex((entry) => entry.id === id)
      if (index < 0 || previous.entries[index].applied !== false) return previous
      const nextEntries = previous.entries.slice()
      nextEntries[index] = { ...nextEntries[index], applied: true }
      return { ...previous, entries: nextEntries }
    })
  }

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
      </header>
      <div className="stmt-workspace">
        <div className="stmt-main">
          {entries.length === 0 ? (
            <div className="stmt-empty">
              <span className="stmt-glyph">
                <TerminalGlyph size={36} />
              </span>
              <p className="stmt-emptyTitle">{t('emptyTerminalsTitle')}</p>
              <p>{t('emptyTerminalsBody')}</p>
              <button type="button" className="stmt-button stmt-buttonPrimary" onClick={openPicker}>
                {t('newTerminal')}
              </button>
            </div>
          ) : (
            entries.map((entry) => (
              <TerminalPane
                key={entry.id}
                ctx={ctx}
                sessionId={sessionId}
                entry={entry}
                active={entry.id === activeEntry?.id}
                theme={theme}
                t={t}
                onKill={killTerminal}
                onNew={openPicker}
                onFolderApplied={markFolderApplied}
              />
            ))
          )}
        </div>
        {entries.length > 0 && (
          <aside className="stmt-sidebar" aria-label={t('terminals')}>
            <div className="stmt-sidebarHeader">
              <span className="stmt-sidebarTitle">{t('terminals')}</span>
              <span className="stmt-sidebarCount">{entries.length}</span>
              <span className="stmt-sidebarActions">
                <button
                  type="button"
                  className="stmt-iconButton"
                  aria-label={t('newTerminal')}
                  title={t('newTerminal')}
                  onClick={openPicker}
                >
                  <PlusGlyph />
                </button>
                <button
                  type="button"
                  className="stmt-iconButton"
                  aria-label={t('killAllTerminals')}
                  title={t('killAllTerminals')}
                  onClick={() => {
                    setConfirmKillAll(true)
                  }}
                >
                  <TrashGlyph />
                </button>
              </span>
            </div>
            <ul className="stmt-terminalList">
              {entries.map((entry) => (
                <li
                  key={entry.id}
                  className={'stmt-terminalItem' + (entry.id === activeEntry?.id ? ' stmt-terminalItemActive' : '')}
                >
                  <button
                    type="button"
                    className="stmt-terminalSelect"
                    aria-current={entry.id === activeEntry?.id ? 'true' : undefined}
                    title={entry.folder || entry.title}
                    onClick={() => {
                      selectTerminal(entry.id)
                    }}
                  >
                    <span className="stmt-terminalIcon" aria-hidden="true">
                      <TerminalGlyph size={15} />
                    </span>
                    <span className="stmt-terminalText">
                      <span className="stmt-terminalName">{entry.title}</span>
                      {entry.folder.length > 0 ? (
                        <span className="stmt-terminalPath" title={entry.folder}>
                          {entry.folder}
                        </span>
                      ) : null}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="stmt-terminalKill"
                    aria-label={t('killTerminalNamed', { name: entry.title })}
                    title={t('killTerminal')}
                    onClick={() => {
                      killTerminal(entry.id)
                    }}
                  >
                    <CloseGlyph />
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        )}
      </div>
      {picker !== null &&
        createPortal(
          <FolderPicker
            initialPath={picker.initialPath}
            t={t}
            onCancel={() => {
              setPicker(null)
            }}
            onPick={addTerminal}
          />,
          document.body
        )}
      {confirmKillAll &&
        createPortal(
          <ConfirmKillAll
            count={entries.length}
            t={t}
            onCancel={() => {
              setConfirmKillAll(false)
            }}
            onConfirm={killAllTerminals}
          />,
          document.body
        )}
    </section>
  )
}

function makePage(ctx) {
  return function SystemTerminalPage({ t: injectedT }) {
    const t = injectedT ?? ctx.locale.bind(NS)
    const sessionId = useResolvedSession(ctx)
    const theme = useThemeSnapshot(ctx)
    if (sessionId === undefined) {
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
            </div>
          </header>
          <div className="stmt-empty">
            <span className="stmt-glyph">
              <TerminalGlyph size={36} />
            </span>
            <p>{t('noSession')}</p>
          </div>
        </section>
      )
    }
    return <TerminalWorkspace key={sessionId} ctx={ctx} sessionId={sessionId} theme={theme} t={t} />
  }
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
  // and listens for the two availability events. Either plugin can be installed
  // without the other. Older Files releases used the DOM event below.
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
  }, 'system-terminal: open-at event')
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
