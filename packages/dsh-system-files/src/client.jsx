import * as React from 'react'
import { createPortal } from 'react-dom'
import { CSS } from './styles.js'
import { en, zh } from './locales.js'
import { parentDirectory } from './paths.js'

const { useEffect, useId, useMemo, useRef, useState } = React

const PANEL_ID = 'system-files'
const NS = 'fileManager'
const API_ROOT = 'api/file-manager'
const DATE_FORMATTER = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function cx(...values) {
  return values.filter(Boolean).join(' ')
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

async function uploadFile(directory, file, signal) {
  const response = await fetch(routeUrl('upload', { path: directory, name: file.name }), {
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

function formatDate(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return '—'
  try {
    return DATE_FORMATTER.format(new Date(ms))
  } catch {
    return '—'
  }
}

function hasTerminalBridge() {
  return typeof window.__dshToolkitSystemTerminal?.openAt === 'function'
}

function looksAbsolutePath(value) {
  return (
    value === '~' ||
    value.startsWith('~/') ||
    value.startsWith('/') ||
    /^[A-Za-z]:[\\/]/.test(value) ||
    value.startsWith('\\\\')
  )
}

function nameProblem(value) {
  if (value === '') return 'required'
  // Confirming the absence of control characters is the purpose of this test.
  // eslint-disable-next-line no-control-regex
  if (value === '.' || value === '..' || /[\\/]/.test(value) || /[\u0000-\u001f\u007f]/.test(value)) return 'invalid'
  if (new TextEncoder().encode(value).length > 255) return 'invalid'
  return null
}

function Icon({ name, size = 16, className }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: 'false',
    className
  }
  switch (name) {
    case 'folder':
      return (
        <svg {...common}>
          <path d="M2 4.6c0-.6.4-1 1-1h3l1.2 1.3h5.2c.6 0 1 .4 1 1v5.6c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1V4.6Z" />
        </svg>
      )
    case 'file':
      return (
        <svg {...common}>
          <path d="M4 1.8h5l3 3v9.4H4V1.8Z" />
          <path d="M9 1.8v3h3" />
        </svg>
      )
    case 'terminal':
      return (
        <svg {...common}>
          <rect x="1.9" y="2.9" width="12.2" height="10.2" rx="2" />
          <path d="m4.8 6.2 2.2 2.1-2.2 2.1M8 10.4h3" />
        </svg>
      )
    case 'link':
      return (
        <svg {...common}>
          <path d="M6.5 9.5 9.5 6.5" />
          <path d="M5.3 11.2 4.2 12.3a2 2 0 0 1-2.8-2.8l2.2-2.2a2 2 0 0 1 2.8 0" />
          <path d="M10.7 4.8 11.8 3.7a2 2 0 0 1 2.8 2.8l-2.2 2.2a2 2 0 0 1-2.8 0" />
        </svg>
      )
    case 'chevronRight':
      return (
        <svg {...common}>
          <path d="m6 3.5 4.5 4.5L6 12.5" />
        </svg>
      )
    case 'home':
      return (
        <svg {...common}>
          <path d="M2.2 7.3 8 2.3l5.8 5" />
          <path d="M3.6 6.6v6.6h8.8V6.6" />
        </svg>
      )
    case 'up':
      return (
        <svg {...common}>
          <path d="M8 13V3M4.5 6.5 8 3l3.5 3.5" />
        </svg>
      )
    case 'hdd':
      return (
        <svg {...common}>
          <rect x="1.8" y="4.2" width="12.4" height="7.6" rx="1.4" />
          <path d="M4 8h.01M6 8h.01M10 7.2h2" />
        </svg>
      )
    case 'refresh':
      return (
        <svg {...common}>
          <path d="M2.5 8A5.5 5.5 0 0 1 12.1 4.3" />
          <path d="M13.5 8a5.5 5.5 0 0 1-9.6 3.7" />
          <path d="M12.4 1.8v2.8H9.6" />
          <path d="M3.6 14.2v-2.8h2.8" />
        </svg>
      )
    case 'search':
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="4.2" />
          <path d="m10.2 10.2 3.3 3.3" />
        </svg>
      )
    case 'close':
      return (
        <svg {...common}>
          <path d="m4 4 8 8M12 4l-8 8" />
        </svg>
      )
    case 'download':
      return (
        <svg {...common}>
          <path d="M8 2.2v8.2M4.8 7.5 8 10.7l3.2-3.2" />
          <path d="M3 13.2h10" />
        </svg>
      )
    case 'trash':
      return (
        <svg {...common}>
          <path d="M2.5 4.2h11" />
          <path d="M6 4.2V2.8h4v1.4" />
          <path d="M4 4.2l.6 8.2h6.8l.6-8.2" />
        </svg>
      )
    case 'pencil':
      return (
        <svg {...common}>
          <path d="m2.6 13.4.8-3.2 7.4-7.4 2.4 2.4-7.4 7.4-3.2.8Z" />
          <path d="m9.8 3.8 2.4 2.4" />
        </svg>
      )
    case 'eye':
      return (
        <svg {...common}>
          <path d="M1.5 8s2.4-4.2 6.5-4.2S14.5 8 14.5 8 12.1 12.2 8 12.2 1.5 8 1.5 8Z" />
          <circle cx="8" cy="8" r="1.9" />
        </svg>
      )
    case 'filePlus':
      return (
        <svg {...common}>
          <path d="M3.4 1.8h5.8l3.4 3.4v9H3.4V1.8Z" />
          <path d="M9.2 1.8v3.4h3.4" />
          <path d="M8 8v4M6 10h4" />
        </svg>
      )
    case 'folderPlus':
      return (
        <svg {...common}>
          <path d="M2 4.6c0-.6.4-1 1-1h3l1.2 1.3h5.2c.6 0 1 .4 1 1v5.6c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1V4.6Z" />
          <path d="M8 7v4M6 9h4" />
        </svg>
      )
    case 'upload':
      return (
        <svg {...common}>
          <path d="M8 13.2V4.4M4.8 7.6 8 4.4l3.2 3.2" />
          <path d="M3 2.2h10" />
        </svg>
      )
    case 'external':
      return (
        <svg {...common}>
          <path d="M9.2 2.5h4.3v4.3" />
          <path d="m13.5 2.5-6.3 6.3" />
          <path d="M7.5 3.2H3.5v9.3h9.3V8.5" />
        </svg>
      )
    case 'info':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="5.5" />
          <path d="M8 7.2v3.4M8 5.2h.01" />
        </svg>
      )
    case 'warning':
      return (
        <svg {...common}>
          <path d="M8 2 14 13H2L8 2Z" />
          <path d="M8 6v3.2M8 11.3h.01" />
        </svg>
      )
    case 'check':
      return (
        <svg {...common}>
          <path d="m3 8.2 3.2 3.2L13 4.5" />
        </svg>
      )
    default:
      return null
  }
}

function Dialog({ title, onClose, children, footer, wide = false, closeDisabled = false, t, testId }) {
  const titleId = useId()
  const panelRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const closeDisabledRef = useRef(closeDisabled)
  onCloseRef.current = onClose
  closeDisabledRef.current = closeDisabled

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const panel = panelRef.current
    if (panel === null) return undefined
    const autofocus = panel.querySelector('[data-autofocus]')
    if (autofocus instanceof HTMLElement) autofocus.focus({ preventScroll: true })
    else panel.focus({ preventScroll: true })
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        if (!closeDisabledRef.current) onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const candidates = Array.from(
        panel.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), ' +
            'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      )
      const focusables = candidates.filter(
        (element) => element instanceof HTMLElement && element.getClientRects().length > 0
      )
      if (focusables.length === 0) {
        event.preventDefault()
        panel.focus({ preventScroll: true })
        return
      }
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement
      if (active === panel) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
        return
      }
      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault()
          last.focus()
        }
      } else if (active === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.removeEventListener('keydown', onKeyDown, true)
      document.body.style.overflow = previousOverflow
      if (opener !== null && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  return createPortal(
    <div
      className="dsfm-modalBackdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closeDisabled) onClose()
      }}
    >
      <div
        ref={panelRef}
        className={cx('dsfm-modal', wide && 'dsfm-modalWide')}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-testid={testId}
      >
        <div className="dsfm-modalHeader">
          <h2 id={titleId} className="dsfm-modalTitle">
            {title}
          </h2>
          <button
            type="button"
            className="dsfm-iconButton dsfm-closeButton"
            aria-label={t('close')}
            title={t('close')}
            disabled={closeDisabled}
            onClick={onClose}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
        <div className="dsfm-modalBody">{children}</div>
        {footer ? <div className="dsfm-modalFooter">{footer}</div> : null}
      </div>
    </div>,
    document.body
  )
}

function NameDialog({
  title,
  label,
  initialValue = '',
  placeholder = '',
  submitLabel,
  mode = 'name',
  onSubmit,
  onClose,
  t
}) {
  const inputId = useId()
  const formId = useId()
  const [value, setValue] = useState(initialValue)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [touched, setTouched] = useState(false)
  const candidate = value
  const problem =
    mode === 'path'
      ? candidate === ''
        ? 'required'
        : looksAbsolutePath(candidate)
          ? null
          : 'invalid'
      : nameProblem(candidate)
  const validation =
    problem === null
      ? null
      : problem === 'required'
        ? t(mode === 'path' ? 'pathRequired' : 'nameRequired')
        : t(mode === 'path' ? 'pathInvalid' : 'nameInvalid')
  const validationId = `${inputId}-validation`
  const submitErrorId = `${inputId}-submit`
  const describedBy =
    [touched && validation !== null ? validationId : null, error !== null ? submitErrorId : null]
      .filter(Boolean)
      .join(' ') || undefined

  const close = () => {
    if (!busy) onClose()
  }

  async function submit(event) {
    event.preventDefault()
    setTouched(true)
    if (validation !== null || busy) return
    setBusy(true)
    setError(null)
    try {
      await onSubmit(candidate)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError))
    } finally {
      setBusy(false)
    }
  }

  const footer = (
    <>
      <button type="button" className="dsfm-button" onClick={close} disabled={busy}>
        {t('cancel')}
      </button>
      <button
        type="submit"
        form={formId}
        className="dsfm-button dsfm-buttonPrimary"
        disabled={busy || (touched && validation !== null)}
      >
        {busy ? <span className="dsfm-spinner dsfm-inlineSpinner" aria-hidden="true" /> : null}
        {submitLabel}
      </button>
    </>
  )

  return (
    <Dialog title={title} onClose={close} footer={footer} closeDisabled={busy} t={t}>
      <form id={formId} className="dsfm-field" onSubmit={submit} noValidate>
        <label className="dsfm-fieldLabel" htmlFor={inputId}>
          {label}
        </label>
        <input
          id={inputId}
          className="dsfm-input"
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(event) => {
            setValue(event.currentTarget.value)
            if (error !== null) setError(null)
          }}
          onBlur={() => setTouched(true)}
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          data-autofocus=""
          aria-invalid={touched && validation !== null ? 'true' : undefined}
          aria-describedby={describedBy}
          disabled={busy}
        />
        {touched && validation !== null ? (
          <p id={validationId} className="dsfm-fieldError" role="alert">
            {validation}
          </p>
        ) : null}
        {error !== null ? (
          <p id={submitErrorId} className="dsfm-fieldError" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </Dialog>
  )
}

function DeleteDialog({ entry, onConfirm, onClose, t }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const close = () => {
    if (!busy) onClose()
  }

  async function confirm() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await onConfirm(entry)
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError))
    } finally {
      setBusy(false)
    }
  }

  const footer = (
    <>
      <button type="button" className="dsfm-button" onClick={close} disabled={busy} data-autofocus="">
        {t('cancel')}
      </button>
      <button
        type="button"
        className="dsfm-button dsfm-buttonDangerFilled"
        onClick={confirm}
        disabled={busy}
        data-testid="files-delete-confirm"
      >
        {busy ? (
          <span className="dsfm-spinner dsfm-inlineSpinner" aria-hidden="true" />
        ) : (
          <Icon name="trash" size={14} />
        )}
        {t('delete')}
      </button>
    </>
  )

  return (
    <Dialog title={t('deleteTitle', { name: entry.name })} onClose={close} footer={footer} closeDisabled={busy} t={t}>
      <div className="dsfm-banner dsfm-bannerInfo">
        <span className="dsfm-bannerIcon" aria-hidden="true">
          <Icon name="warning" size={16} />
        </span>
        <span className="dsfm-bannerText">
          {entry.type === 'directory' && !entry.symbolic ? t('deleteFolderBody') : t('deleteBody')}
        </span>
      </div>
      <div className="dsfm-meta">
        <div className="dsfm-metaItem dsfm-metaItemFull">
          <span className="dsfm-metaLabel">{t('path')}</span>
          <span className="dsfm-metaValue">
            <code>{entry.path}</code>
          </span>
        </div>
      </div>
      {error !== null ? (
        <div className="dsfm-banner dsfm-bannerError" role="alert">
          <span className="dsfm-bannerIcon" aria-hidden="true">
            <Icon name="warning" size={16} />
          </span>
          <span className="dsfm-bannerText">
            {t('deleteFailed')} {error}
          </span>
        </div>
      ) : null}
    </Dialog>
  )
}

function PreviewDialog({ entry, initialMode = 'view', onSaved, onDownload, onClose, t }) {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [mode, setMode] = useState('view')
  const [draft, setDraft] = useState('')
  const [original, setOriginal] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [conflict, setConflict] = useState(false)
  const [discardIntent, setDiscardIntent] = useState(null)
  const [showSaved, setShowSaved] = useState(false)
  const [mediaFailed, setMediaFailed] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setLoadError(null)
    setFile(null)
    setSaving(false)
    setSaveError(null)
    setConflict(false)
    setDiscardIntent(null)
    setShowSaved(false)
    setMediaFailed(false)
    jsonRequest('read', { query: { path: entry.path }, signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return
        setFile(result)
        setMode(initialMode === 'edit' && result.editable ? 'edit' : 'view')
        setDraft(result.text ?? '')
        setOriginal(result.text ?? '')
        setLoading(false)
      })
      .catch((error) => {
        if (error?.name === 'AbortError' || controller.signal.aborted) return
        setLoadError(error instanceof Error ? error.message : String(error))
        setLoading(false)
      })
    return () => controller.abort()
  }, [entry.path, initialMode, reloadToken])

  useEffect(() => {
    if (!showSaved) return undefined
    const timer = window.setTimeout(() => setShowSaved(false), 2500)
    return () => window.clearTimeout(timer)
  }, [showSaved])

  const dirty = mode === 'edit' && draft !== original

  function attemptClose() {
    if (discardIntent !== null) {
      setDiscardIntent(null)
      return
    }
    if (mode === 'edit' && dirty) {
      setDiscardIntent('close')
      return
    }
    onClose()
  }

  function cancelEdit() {
    if (!dirty) {
      setMode('view')
      setDraft(original)
      setDiscardIntent(null)
      setSaveError(null)
      setConflict(false)
      return
    }
    setDiscardIntent('cancel')
  }

  function confirmDiscard() {
    const intent = discardIntent
    setDiscardIntent(null)
    if (intent === 'close') {
      onClose()
      return
    }
    if (intent === 'cancel') {
      setMode('view')
      setDraft(original)
      setSaveError(null)
      setConflict(false)
      return
    }
    if (intent === 'reload') setReloadToken((value) => value + 1)
  }

  function startEdit() {
    setDraft(original)
    setMode('edit')
    setSaveError(null)
    setConflict(false)
    setShowSaved(false)
  }

  function requestReload() {
    if (mode === 'edit' && dirty) {
      setDiscardIntent('reload')
      return
    }
    setReloadToken((value) => value + 1)
  }

  async function save(force = false) {
    if (file === null || saving) return
    setSaving(true)
    setSaveError(null)
    setConflict(false)
    setShowSaved(false)
    try {
      const result = await jsonRequest('write', {
        method: 'POST',
        body: {
          path: file.path,
          content: draft,
          ...(force ? {} : { expectedMtimeMs: file.mtimeMs })
        }
      })
      setFile({
        ...file,
        size: result.size,
        mtimeMs: result.mtimeMs,
        permissions: result.permissions,
        ...(file.preview === 'text' ? { text: draft, truncated: false } : {})
      })
      setOriginal(draft)
      setMode('view')
      setShowSaved(true)
      setConflict(false)
      if (typeof onSaved === 'function') onSaved()
    } catch (error) {
      if (error?.code === 'conflict') {
        setConflict(true)
        setSaveError(t('saveConflict'))
      } else {
        setSaveError(`${t('saveFailed')} ${error instanceof Error ? error.message : String(error)}`)
      }
    } finally {
      setSaving(false)
    }
  }

  const inlineHref = file === null ? undefined : routeUrl('download', { path: file.path }).href

  let content
  if (loading) {
    content = (
      <div className="dsfm-loading">
        <span className="dsfm-spinner" aria-hidden="true" />
        {t('previewLoading')}
      </div>
    )
  } else if (loadError !== null || file === null) {
    content = (
      <div className="dsfm-banner dsfm-bannerError" role="alert">
        <span className="dsfm-bannerIcon" aria-hidden="true">
          <Icon name="warning" size={16} />
        </span>
        <span className="dsfm-bannerText">
          {t('previewError')} {loadError ?? ''}
        </span>
        <span className="dsfm-bannerActions">
          <button
            type="button"
            className="dsfm-button dsfm-buttonSmall"
            onClick={() => setReloadToken((value) => value + 1)}
          >
            {t('retry')}
          </button>
        </span>
      </div>
    )
  } else {
    content = (
      <>
        {showSaved ? (
          <div className="dsfm-banner dsfm-bannerSuccess" role="status">
            <span className="dsfm-bannerIcon" aria-hidden="true">
              <Icon name="check" size={16} />
            </span>
            <span className="dsfm-bannerText">{t('saved')}</span>
          </div>
        ) : null}
        {discardIntent !== null ? (
          <div className="dsfm-discard" role="alert">
            <span>{t('discardQuestion')}</span>
            <span className="dsfm-discardActions">
              <button
                type="button"
                className="dsfm-button dsfm-buttonSmall"
                onClick={() => setDiscardIntent(null)}
                autoFocus
              >
                {t('keepEditing')}
              </button>
              <button
                type="button"
                className="dsfm-button dsfm-buttonSmall dsfm-buttonDangerFilled"
                onClick={confirmDiscard}
              >
                {t('discard')}
              </button>
            </span>
          </div>
        ) : null}
        {saveError !== null && mode === 'edit' ? (
          <div className="dsfm-banner dsfm-bannerError dsfm-bannerSticky" role="alert">
            <span className="dsfm-bannerIcon" aria-hidden="true">
              <Icon name="warning" size={16} />
            </span>
            <span className="dsfm-bannerText">{saveError}</span>
            <span className="dsfm-bannerActions">
              {conflict ? (
                <>
                  <button type="button" className="dsfm-button dsfm-buttonSmall" onClick={requestReload}>
                    {t('reload')}
                  </button>
                  <button
                    type="button"
                    className="dsfm-button dsfm-buttonSmall dsfm-buttonDanger"
                    disabled={saving}
                    onClick={() => void save(true)}
                  >
                    {t('overwrite')}
                  </button>
                </>
              ) : null}
            </span>
          </div>
        ) : null}
        <div className="dsfm-meta">
          <div className="dsfm-metaItem dsfm-metaItemFull">
            <span className="dsfm-metaLabel">{t('path')}</span>
            <span className="dsfm-metaValue">
              <code>{file.path}</code>
            </span>
          </div>
          <div className="dsfm-metaItem">
            <span className="dsfm-metaLabel">{t('size')}</span>
            <span className="dsfm-metaValue">{formatBytes(file.size)}</span>
          </div>
          <div className="dsfm-metaItem">
            <span className="dsfm-metaLabel">{t('modified')}</span>
            <span className="dsfm-metaValue">{formatDate(file.mtimeMs)}</span>
          </div>
          <div className="dsfm-metaItem">
            <span className="dsfm-metaLabel">{t('permissions')}</span>
            <span className="dsfm-metaValue">
              <code>{file.permissions}</code>
            </span>
          </div>
          {file.symbolic && file.linkTarget !== undefined ? (
            <div className="dsfm-metaItem dsfm-metaItemFull">
              <span className="dsfm-metaLabel">{t('symlinkLabel')}</span>
              <span className="dsfm-metaValue">
                <code>{file.linkTarget}</code>
              </span>
            </div>
          ) : null}
        </div>

        {file.preview === 'text' ? (
          mode === 'edit' ? (
            <>
              <div className="dsfm-editBar">
                <span>{t('lines', { count: String(draft.split('\n').length) })}</span>
                {dirty ? <span>{t('unsaved')}</span> : null}
              </div>
              <textarea
                className="dsfm-editor"
                data-testid="files-editor"
                value={draft}
                onChange={(event) => setDraft(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
                    event.preventDefault()
                    if (dirty && !conflict && !saving) void save()
                  }
                }}
                autoFocus
                spellCheck={false}
                wrap="off"
                aria-label={t('edit')}
              />
            </>
          ) : (
            <>
              {file.truncated ? (
                <div className="dsfm-banner dsfm-bannerInfo">
                  <span className="dsfm-bannerIcon" aria-hidden="true">
                    <Icon name="info" size={16} />
                  </span>
                  <span className="dsfm-bannerText">{t('truncatedNote')}</span>
                </div>
              ) : null}
              {file.text === '' ? (
                <div className="dsfm-previewPlaceholder">
                  <Icon name="file" size={32} />
                  <span>{t('fileEmpty')}</span>
                </div>
              ) : (
                <pre className="dsfm-textView" tabIndex={0}>
                  {file.text}
                </pre>
              )}
            </>
          )
        ) : null}

        {file.preview === 'image' ? (
          <div className="dsfm-media">
            {mediaFailed ? (
              <div className="dsfm-previewPlaceholder">
                <Icon name="warning" size={28} />
                <span>{t('mediaFailed')}</span>
              </div>
            ) : (
              <img src={inlineHref} alt={t('imageAlt', { name: file.name })} onError={() => setMediaFailed(true)} />
            )}
          </div>
        ) : null}

        {file.preview === 'audio' ? (
          <div className="dsfm-media">
            {mediaFailed ? (
              <div className="dsfm-previewPlaceholder">
                <Icon name="warning" size={28} />
                <span>{t('mediaFailed')}</span>
              </div>
            ) : (
              <audio controls preload="metadata" src={inlineHref} onError={() => setMediaFailed(true)} />
            )}
          </div>
        ) : null}

        {file.preview === 'video' ? (
          <div className="dsfm-media">
            {mediaFailed ? (
              <div className="dsfm-previewPlaceholder">
                <Icon name="warning" size={28} />
                <span>{t('mediaFailed')}</span>
              </div>
            ) : (
              <video controls preload="metadata" src={inlineHref} onError={() => setMediaFailed(true)} />
            )}
          </div>
        ) : null}

        {file.preview === 'pdf' ? (
          <div className="dsfm-previewPlaceholder">
            <Icon name="file" size={32} />
            <span>{t('pdfNote')}</span>
          </div>
        ) : null}

        {file.preview === 'binary' ? (
          <div className="dsfm-previewPlaceholder">
            <Icon name="file" size={32} />
            <span>{t('binaryNote')}</span>
          </div>
        ) : null}
      </>
    )
  }

  let footer
  if (loading || file === null) {
    footer = (
      <button type="button" className="dsfm-button" onClick={attemptClose} disabled={saving}>
        {t('close')}
      </button>
    )
  } else if (mode === 'edit') {
    footer = (
      <>
        <button type="button" className="dsfm-button" onClick={cancelEdit} disabled={saving}>
          {t('cancel')}
        </button>
        <button
          type="button"
          className="dsfm-button dsfm-buttonPrimary"
          data-testid="files-save"
          disabled={saving || !dirty || conflict}
          onClick={() => void save()}
        >
          {saving ? (
            <span className="dsfm-spinner dsfm-inlineSpinner" aria-hidden="true" />
          ) : (
            <Icon name="check" size={14} />
          )}
          {t('save')}
        </button>
      </>
    )
  } else {
    footer = (
      <>
        {file.preview !== 'text' ? (
          <a className="dsfm-button" href={inlineHref} target="_blank" rel="noopener noreferrer">
            <Icon name="external" size={14} />
            {t('openNewTab')}
          </a>
        ) : null}
        <button type="button" className="dsfm-button" onClick={() => onDownload(file.path, file.name)}>
          <Icon name="download" size={14} />
          {t('download')}
        </button>
        {file.editable ? (
          <button type="button" className="dsfm-button dsfm-buttonPrimary" onClick={startEdit} disabled={saving}>
            <Icon name="pencil" size={14} />
            {t('edit')}
          </button>
        ) : null}
        <button type="button" className="dsfm-button" onClick={attemptClose}>
          {t('close')}
        </button>
      </>
    )
  }

  return (
    <Dialog
      title={file?.name ?? entry.name}
      onClose={attemptClose}
      footer={footer}
      closeDisabled={saving}
      wide
      t={t}
      testId="files-preview-dialog"
    >
      {content}
    </Dialog>
  )
}

function FilesPanelIcon({ size }) {
  return <Icon name="folder" size={size} />
}

function FileManagerPage({ t }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('')
  const [showHidden, setShowHidden] = useState(false)
  const [dialog, setDialog] = useState(null)
  const [toast, setToast] = useState(null)
  const [uploading, setUploading] = useState(null)
  const [terminalAvailable, setTerminalAvailable] = useState(hasTerminalBridge)
  const listRequestRef = useRef(0)
  const lastTargetRef = useRef(undefined)
  const uploadInputRef = useRef(null)
  const uploadAbortRef = useRef(null)
  const downloadAnchorRef = useRef(null)
  const crumbsRef = useRef(null)
  const toastSeqRef = useRef(0)
  const currentPathRef = useRef(null)
  currentPathRef.current = data?.path ?? null

  useEffect(
    () => () => {
      uploadAbortRef.current?.abort()
    },
    []
  )

  useEffect(() => {
    const update = () => setTerminalAvailable(hasTerminalBridge())
    window.addEventListener('dsh-toolkit:terminal-available', update)
    window.addEventListener('dsh-toolkit:terminal-unavailable', update)
    update()
    return () => {
      window.removeEventListener('dsh-toolkit:terminal-available', update)
      window.removeEventListener('dsh-toolkit:terminal-unavailable', update)
    }
  }, [])

  useEffect(() => {
    const nav = crumbsRef.current
    if (nav !== null) nav.scrollLeft = nav.scrollWidth
  }, [data?.path])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(
      () => setToast((current) => (current?.id === toast.id ? null : current)),
      toast.tone === 'error' ? 7000 : 3200
    )
    return () => window.clearTimeout(timer)
  }, [toast])

  function showToast(text, tone = 'success') {
    toastSeqRef.current += 1
    setToast({ id: toastSeqRef.current, text, tone })
  }

  async function startDownload(path, suggestedName) {
    try {
      await jsonRequest('download', { query: { path, probe: '1' } })
      const anchor = downloadAnchorRef.current
      if (anchor === null) return
      anchor.href = routeUrl('download', { path, download: '1' }).href
      anchor.download = suggestedName
      anchor.click()
    } catch (downloadError) {
      showToast(
        t('downloadFailed', {
          message: downloadError instanceof Error ? downloadError.message : String(downloadError)
        }),
        'error'
      )
    }
  }

  async function loadList(target, { resetFilter = true, reportError = true } = {}) {
    const requestId = ++listRequestRef.current
    lastTargetRef.current = target
    if (data === null) setLoading(true)
    else setRefreshing(true)
    if (reportError) setError(null)
    try {
      const result = await jsonRequest('list', {
        query: target === undefined ? undefined : { path: target }
      })
      if (requestId !== listRequestRef.current) return result
      setData(result)
      setError(null)
      if (resetFilter) setFilter('')
      return result
    } catch (requestError) {
      if (requestId === listRequestRef.current && reportError) {
        setError(requestError instanceof Error ? requestError.message : String(requestError))
      }
      throw requestError
    } finally {
      if (requestId === listRequestRef.current) {
        setLoading(false)
        setRefreshing(false)
      }
    }
  }

  useEffect(() => {
    void loadList(undefined).catch(() => {
      // A missing or unreadable home directory must not trap the panel: root still gives a starting point.
      void loadList('/').catch(() => {})
    })
    // The first list is intentionally started once; later loads come from user actions.
  }, [])

  const visibleEntries = useMemo(() => {
    if (data === null) return []
    const query = filter.trim().toLowerCase()
    return data.entries.filter((entry) => {
      if (!showHidden && entry.hidden) return false
      if (query === '') return true
      return entry.name.toLowerCase().includes(query)
    })
  }, [data, filter, showHidden])

  const query = filter.trim()

  function navigate(path) {
    void loadList(path, { resetFilter: true }).catch(() => {})
  }

  function goHome() {
    void loadList(undefined, { resetFilter: true }).catch(() => {})
  }

  function goUp() {
    if (data?.parent !== null && data?.parent !== undefined) navigate(data.parent)
  }

  function refresh() {
    if (data === null) return
    void loadList(data.path, { resetFilter: false }).catch(() => {})
  }

  function retryLast() {
    void loadList(lastTargetRef.current, { resetFilter: false }).catch(() => {})
  }

  function openPreview(entry, initialMode = 'view') {
    setDialog({ type: 'preview', entry, initialMode })
  }

  async function createItem(name, kind) {
    if (data === null) return
    const result = await jsonRequest('create', {
      method: 'POST',
      body: { dir: data.path, name, type: kind }
    })
    showToast(t('created', { name: result.name }))
    if (kind === 'file') {
      setDialog({
        type: 'preview',
        initialMode: 'edit',
        entry: { path: result.path, name: result.name, type: 'file' }
      })
    } else {
      setDialog(null)
    }
    void loadList(data.path, { resetFilter: false }).catch(() => {})
  }

  async function renameItem(entry, name) {
    if (data === null) return
    const result = await jsonRequest('rename', {
      method: 'POST',
      body: { path: entry.path, name }
    })
    setDialog(null)
    showToast(t('renamed', { name: result.name }))
    void loadList(data.path, { resetFilter: false }).catch(() => {})
  }

  async function deleteItem(entry) {
    if (data === null) return
    await jsonRequest('delete', {
      method: 'POST',
      body: { path: entry.path }
    })
    setDialog(null)
    showToast(t('deleted', { name: entry.name }))
    void loadList(data.path, { resetFilter: false }).catch(() => {})
  }

  function openNameDialog(type, entry, initialValue, label, placeholder, submitLabel, mode) {
    setDialog({ type, entry, initialValue, label, placeholder, submitLabel, mode })
  }

  async function submitPath(value) {
    await loadList(value, { resetFilter: true, reportError: false })
    setDialog(null)
  }

  async function handleUploadInput(event) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0 || data === null) return
    const directory = data.path
    const controller = new AbortController()
    uploadAbortRef.current = controller
    let uploaded = 0
    const failures = []
    try {
      for (let index = 0; index < files.length; index += 1) {
        if (controller.signal.aborted) break
        const file = files[index]
        setUploading({ current: index + 1, total: files.length, name: file.name })
        try {
          await uploadFile(directory, file, controller.signal)
          uploaded += 1
        } catch (uploadError) {
          if (controller.signal.aborted || uploadError?.name === 'AbortError') break
          failures.push({
            name: file.name,
            message: uploadError instanceof Error ? uploadError.message : String(uploadError)
          })
        }
      }
    } finally {
      if (uploadAbortRef.current === controller) uploadAbortRef.current = null
      setUploading(null)
    }
    if (controller.signal.aborted) return
    if (uploaded > 0 && currentPathRef.current === directory) {
      void loadList(directory, { resetFilter: false }).catch(() => {})
    }
    if (failures.length === 0) {
      if (uploaded > 0) {
        showToast(uploaded === 1 ? t('uploadDoneOne') : t('uploadDoneMany', { count: String(uploaded) }))
      }
      return
    }
    if (files.length === 1 && failures.length === 1) {
      showToast(t('uploadFailed', { name: failures[0].name, message: failures[0].message }), 'error')
      return
    }
    const names =
      failures
        .slice(0, 4)
        .map((item) => item.name)
        .join(', ') + (failures.length > 4 ? '…' : '')
    showToast(
      t('uploadPartial', {
        uploaded: String(uploaded),
        total: String(files.length),
        failed: String(failures.length),
        names
      }),
      'error'
    )
  }

  function openTerminalAt(directory) {
    const bridge = window.__dshToolkitSystemTerminal
    if (bridge !== undefined && typeof bridge.openAt === 'function') bridge.openAt(directory)
  }

  const rowActions = (entry) => {
    const isDirectory = entry.type === 'directory'
    const isFile = entry.type === 'file'
    const linkTitle =
      entry.symbolic && entry.linkTarget !== undefined ? t('symlinkTo', { target: entry.linkTarget }) : undefined
    const baseLabel = isDirectory ? t('openFolder', { name: entry.name }) : t('viewFile', { name: entry.name })
    const accessibleName = linkTitle === undefined ? baseLabel : `${baseLabel}. ${linkTitle}`
    return (
      <tr key={entry.path} className="dsfm-row">
        <td>
          <div className="dsfm-nameCell">
            {isDirectory || isFile ? (
              <button
                type="button"
                className="dsfm-nameButton"
                title={linkTitle ?? entry.name}
                aria-label={accessibleName}
                onClick={() => {
                  if (isDirectory) navigate(entry.path)
                  else openPreview(entry)
                }}
              >
                <span className={isDirectory ? 'dsfm-glyphFolder' : 'dsfm-glyphFile'} aria-hidden="true">
                  <Icon name={isDirectory ? 'folder' : 'file'} size={16} />
                </span>
                <span className="dsfm-name">{entry.name}</span>
                {entry.symbolic ? (
                  <span className="dsfm-linkGlyph" title={linkTitle} aria-hidden="true">
                    <Icon name="link" size={13} />
                  </span>
                ) : null}
              </button>
            ) : (
              <span className="dsfm-nameStatic" title={linkTitle ?? t('unsupported')}>
                <span className="dsfm-glyphFile" aria-hidden="true">
                  <Icon name="file" size={16} />
                </span>
                <span className="dsfm-name">{entry.name}</span>
                {entry.symbolic ? (
                  <span className="dsfm-linkGlyph" title={linkTitle} aria-hidden="true">
                    <Icon name="link" size={13} />
                  </span>
                ) : null}
                {linkTitle === undefined ? null : <span className="dsfm-srOnly">{linkTitle}</span>}
              </span>
            )}
          </div>
        </td>
        <td className="dsfm-cellSize">{isDirectory ? '—' : formatBytes(entry.size)}</td>
        <td className="dsfm-cellModified">{formatDate(entry.mtimeMs)}</td>
        <td className="dsfm-cellActions">
          <div className="dsfm-rowActions">
            {isFile ? (
              <button
                type="button"
                className="dsfm-rowButton"
                title={t('view')}
                aria-label={`${t('view')} ${entry.name}`}
                onClick={() => openPreview(entry)}
              >
                <Icon name="eye" size={16} />
              </button>
            ) : null}
            {isDirectory || isFile ? (
              <button
                type="button"
                className="dsfm-rowButton"
                title={isDirectory ? t('downloadFolder') : t('download')}
                aria-label={isDirectory ? `${t('downloadFolder')} ${entry.name}` : `${t('download')} ${entry.name}`}
                onClick={() => void startDownload(entry.path, isDirectory ? `${entry.name}.tar.gz` : entry.name)}
              >
                <Icon name="download" size={16} />
              </button>
            ) : null}
            {terminalAvailable && (isDirectory || isFile) ? (
              <button
                type="button"
                className="dsfm-rowButton"
                title={isDirectory ? t('openTerminalFolder', { name: entry.name }) : t('openTerminalFileFolder')}
                aria-label={isDirectory ? t('openTerminalFolder', { name: entry.name }) : t('openTerminalFileFolder')}
                onClick={() => openTerminalAt(isDirectory ? entry.path : parentDirectory(entry.path))}
              >
                <Icon name="terminal" size={16} />
              </button>
            ) : null}
            <button
              type="button"
              className="dsfm-rowButton"
              title={t('rename')}
              aria-label={`${t('rename')} ${entry.name}`}
              onClick={() => openNameDialog('rename', entry, entry.name, t('newName'), entry.name, t('rename'), 'name')}
            >
              <Icon name="pencil" size={16} />
            </button>
            <button
              type="button"
              className="dsfm-rowButton dsfm-rowButtonDanger"
              title={t('delete')}
              aria-label={`${t('delete')} ${entry.name}`}
              onClick={() => setDialog({ type: 'delete', entry })}
            >
              <Icon name="trash" size={16} />
            </button>
          </div>
        </td>
      </tr>
    )
  }

  let emptyTitle = null
  let emptyBody = null
  if (data !== null) {
    if (data.entries.length === 0) {
      emptyTitle = t('emptyTitle')
      emptyBody = t('emptyBody')
    } else if (query !== '') {
      emptyTitle = t('noMatches', { query })
    } else {
      emptyTitle = t('allHidden')
    }
  }

  const countLabel = `${visibleEntries.length} ${visibleEntries.length === 1 ? t('itemOne') : t('itemMany')}`
  const isUploading = uploading !== null

  return (
    <section
      className="dsfm-page"
      data-testid="files-page"
      aria-label={t('title')}
      aria-busy={loading || refreshing || isUploading ? 'true' : undefined}
    >
      <style>{CSS}</style>
      <header className="dsfm-header">
        <div className="dsfm-headerInner">
          <div className="dsfm-titleRow">
            <div className="dsfm-titleGroup">
              <h1 className="dsfm-title">{t('title')}</h1>
              <span className="dsfm-scopeBadge" title={t('scopeHint')}>
                <Icon name="info" size={12} />
                {t('scope')}
              </span>
            </div>
            {data !== null ? (
              <div className="dsfm-actions">
                <button
                  type="button"
                  className="dsfm-button"
                  data-testid="files-new-file"
                  onClick={() =>
                    openNameDialog('newFile', null, '', t('fileName'), t('fileNamePlaceholder'), t('create'), 'name')
                  }
                >
                  <Icon name="filePlus" size={14} />
                  {t('newFile')}
                </button>
                <button
                  type="button"
                  className="dsfm-button"
                  data-testid="files-new-folder"
                  onClick={() =>
                    openNameDialog(
                      'newFolder',
                      null,
                      '',
                      t('folderName'),
                      t('folderNamePlaceholder'),
                      t('create'),
                      'name'
                    )
                  }
                >
                  <Icon name="folderPlus" size={14} />
                  {t('newFolder')}
                </button>
                <button
                  type="button"
                  className="dsfm-button"
                  data-testid="files-upload"
                  onClick={() => uploadInputRef.current?.click()}
                  disabled={isUploading}
                >
                  <Icon name="upload" size={14} />
                  {t('upload')}
                </button>
                <button
                  type="button"
                  className="dsfm-iconButton"
                  data-testid="files-refresh"
                  title={t('refresh')}
                  aria-label={t('refresh')}
                  onClick={refresh}
                  disabled={refreshing}
                >
                  {refreshing ? (
                    <span className="dsfm-spinner dsfm-inlineSpinner" aria-hidden="true" />
                  ) : (
                    <Icon name="refresh" size={16} />
                  )}
                </button>
              </div>
            ) : null}
            {data === null && error !== null ? (
              <div className="dsfm-actions">
                <button
                  type="button"
                  className="dsfm-button"
                  onClick={() => setDialog({ type: 'path', initialValue: '/' })}
                >
                  <Icon name="folder" size={14} />
                  {t('goToPath')}
                </button>
              </div>
            ) : null}
          </div>

          {data !== null ? (
            <>
              <div className="dsfm-pathRow" role="group" aria-label={t('pathLabel')}>
                <div className="dsfm-iconButtons">
                  <button
                    type="button"
                    className="dsfm-iconButton"
                    title={t('home')}
                    aria-label={t('home')}
                    onClick={goHome}
                    disabled={data.path === data.home}
                  >
                    <Icon name="home" size={16} />
                  </button>
                  <button
                    type="button"
                    className="dsfm-iconButton"
                    title={t('root')}
                    aria-label={t('root')}
                    onClick={() => navigate(data.root)}
                    disabled={data.path === data.root}
                  >
                    <Icon name="hdd" size={16} />
                  </button>
                  <button
                    type="button"
                    className="dsfm-iconButton"
                    title={t('up')}
                    aria-label={t('up')}
                    onClick={goUp}
                    disabled={data.parent === null}
                  >
                    <Icon name="up" size={16} />
                  </button>
                </div>
                <nav ref={crumbsRef} className="dsfm-crumbs" aria-label={t('breadcrumbLabel')}>
                  {data.crumbs.map((crumb, index) => (
                    <React.Fragment key={crumb.path}>
                      {index > 0 ? (
                        <span className="dsfm-crumbSep" aria-hidden="true">
                          <Icon name="chevronRight" size={12} />
                        </span>
                      ) : null}
                      <button
                        type="button"
                        className={cx('dsfm-crumb', index === data.crumbs.length - 1 && 'dsfm-crumbCurrent')}
                        title={crumb.path}
                        aria-current={index === data.crumbs.length - 1 ? 'location' : undefined}
                        onClick={() => navigate(crumb.path)}
                      >
                        {crumb.name}
                      </button>
                    </React.Fragment>
                  ))}
                </nav>
                <button
                  type="button"
                  className="dsfm-button dsfm-buttonSmall dsfm-pathEdit"
                  title={t('goToPath')}
                  onClick={() => setDialog({ type: 'path', initialValue: data.path })}
                >
                  <Icon name="folder" size={14} />
                  {t('goToPath')}
                </button>
              </div>

              <div className="dsfm-toolbar">
                <label className="dsfm-search">
                  <Icon name="search" size={14} />
                  <input
                    type="search"
                    value={filter}
                    onChange={(event) => setFilter(event.currentTarget.value)}
                    placeholder={t('filterPlaceholder')}
                    aria-label={t('filterLabel')}
                    data-testid="files-filter"
                    spellCheck={false}
                  />
                </label>
                <label className="dsfm-check">
                  <input
                    type="checkbox"
                    checked={showHidden}
                    onChange={(event) => setShowHidden(event.currentTarget.checked)}
                  />
                  {t('showHidden')}
                </label>
                {isUploading ? (
                  <span className="dsfm-uploadStatus" role="status">
                    <span className="dsfm-spinner dsfm-inlineSpinner" aria-hidden="true" />
                    {t('uploading', {
                      current: String(uploading.current),
                      total: String(uploading.total),
                      name: uploading.name
                    })}
                  </span>
                ) : null}
                <span className="dsfm-count">{countLabel}</span>
              </div>
            </>
          ) : null}
        </div>
      </header>

      <main className="dsfm-content">
        <div className="dsfm-contentInner">
          {data === null && loading ? (
            <div className="dsfm-loading">
              <span className="dsfm-spinner" aria-hidden="true" />
              {t('loading')}
            </div>
          ) : null}
          {data === null && !loading && error !== null ? (
            <div className="dsfm-banner dsfm-bannerError" role="alert">
              <span className="dsfm-bannerIcon" aria-hidden="true">
                <Icon name="warning" size={16} />
              </span>
              <span className="dsfm-bannerText">
                {t('loadError')} {error}
              </span>
              <span className="dsfm-bannerActions">
                <button type="button" className="dsfm-button dsfm-buttonSmall" onClick={retryLast}>
                  {t('retry')}
                </button>
              </span>
            </div>
          ) : null}
          {data !== null && error !== null ? (
            <div className="dsfm-banner dsfm-bannerError" role="alert">
              <span className="dsfm-bannerIcon" aria-hidden="true">
                <Icon name="warning" size={16} />
              </span>
              <span className="dsfm-bannerText">
                {t('loadError')} {error}
              </span>
              <span className="dsfm-bannerActions">
                <button type="button" className="dsfm-button dsfm-buttonSmall" onClick={retryLast}>
                  {t('retry')}
                </button>
              </span>
            </div>
          ) : null}
          {data !== null && data.truncated ? (
            <div className="dsfm-banner dsfm-bannerInfo">
              <span className="dsfm-bannerIcon" aria-hidden="true">
                <Icon name="info" size={16} />
              </span>
              <span className="dsfm-bannerText">{t('truncated', { count: String(data.entries.length) })}</span>
            </div>
          ) : null}

          {data !== null && visibleEntries.length > 0 ? (
            <div className="dsfm-tableWrap">
              <table className="dsfm-table">
                <thead>
                  <tr>
                    <th className="dsfm-colName" scope="col">
                      {t('columnName')}
                    </th>
                    <th className="dsfm-colSize" scope="col">
                      {t('columnSize')}
                    </th>
                    <th className="dsfm-colModified" scope="col">
                      {t('columnModified')}
                    </th>
                    <th className="dsfm-colActions" scope="col">
                      {t('columnActions')}
                    </th>
                  </tr>
                </thead>
                <tbody>{visibleEntries.map((entry) => rowActions(entry))}</tbody>
              </table>
            </div>
          ) : null}

          {data !== null && visibleEntries.length === 0 ? (
            <div className="dsfm-empty">
              <span className="dsfm-emptyGlyph" aria-hidden="true">
                <Icon name="folder" size={28} />
              </span>
              <p className="dsfm-emptyTitle">{emptyTitle}</p>
              {emptyBody !== null ? <p className="dsfm-emptyBody">{emptyBody}</p> : null}
            </div>
          ) : null}
        </div>
      </main>

      <footer className="dsfm-footer">
        <div className="dsfm-footerInner">
          <Icon name="info" size={12} />
          <span>{t('footerNote')}</span>
        </div>
      </footer>

      <a ref={downloadAnchorRef} style={{ display: 'none' }} aria-hidden="true" tabIndex={-1} />

      <input
        ref={uploadInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={(event) => {
          void handleUploadInput(event)
        }}
        disabled={isUploading}
      />

      {dialog?.type === 'newFile' ? (
        <NameDialog
          title={t('newFile')}
          label={t('fileName')}
          placeholder={t('fileNamePlaceholder')}
          submitLabel={t('create')}
          onSubmit={(name) => createItem(name, 'file')}
          onClose={() => setDialog(null)}
          t={t}
        />
      ) : null}
      {dialog?.type === 'newFolder' ? (
        <NameDialog
          title={t('newFolder')}
          label={t('folderName')}
          placeholder={t('folderNamePlaceholder')}
          submitLabel={t('create')}
          onSubmit={(name) => createItem(name, 'directory')}
          onClose={() => setDialog(null)}
          t={t}
        />
      ) : null}
      {dialog?.type === 'rename' && dialog.entry !== null && dialog.entry !== undefined ? (
        <NameDialog
          title={t('rename')}
          label={t('newName')}
          initialValue={dialog.entry.name}
          placeholder={dialog.entry.name}
          submitLabel={t('rename')}
          onSubmit={(name) => renameItem(dialog.entry, name)}
          onClose={() => setDialog(null)}
          t={t}
        />
      ) : null}
      {dialog?.type === 'path' ? (
        <NameDialog
          title={t('goToPath')}
          label={t('pathField')}
          initialValue={dialog.initialValue}
          placeholder={t('pathPlaceholder')}
          submitLabel={t('go')}
          mode="path"
          onSubmit={submitPath}
          onClose={() => setDialog(null)}
          t={t}
        />
      ) : null}
      {dialog?.type === 'delete' && dialog.entry !== null && dialog.entry !== undefined ? (
        <DeleteDialog entry={dialog.entry} onConfirm={deleteItem} onClose={() => setDialog(null)} t={t} />
      ) : null}
      {dialog?.type === 'preview' && dialog.entry !== null && dialog.entry !== undefined ? (
        <PreviewDialog
          entry={dialog.entry}
          initialMode={dialog.initialMode ?? 'view'}
          onDownload={(path, name) => void startDownload(path, name)}
          onClose={() => setDialog(null)}
          onSaved={() => {
            if (currentPathRef.current !== null) {
              void loadList(currentPathRef.current, { resetFilter: false }).catch(() => {})
            }
          }}
          t={t}
        />
      ) : null}

      {toast !== null ? (
        <div
          className={cx(
            'dsfm-toast',
            toast.tone === 'error' && 'dsfm-toastError',
            toast.tone === 'success' && 'dsfm-toastSuccess'
          )}
          role={toast.tone === 'error' ? 'alert' : 'status'}
        >
          <Icon name={toast.tone === 'error' ? 'warning' : 'check'} size={14} />
          <span>{toast.text}</span>
        </div>
      ) : null}
    </section>
  )
}

export const inject = ['slots', 'locale']

export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'system-file-manager: dictionaries')
  const t = ctx.locale.bind(NS)
  ctx.slots.inject('main', () =>
    ctx.slots.register(
      {
        name: 'main',
        key: PANEL_ID,
        locale: NS
      },
      FileManagerPage
    )
  )
  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      {
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 5,
        label: () => t('panel'),
        locale: NS
      },
      FilesPanelIcon
    )
  )
}
