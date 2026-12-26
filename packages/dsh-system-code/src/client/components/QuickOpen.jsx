import * as React from 'react'
import { createPortal } from 'react-dom'
import { API_METHODS } from '../../shared/protocol.js'
import { api } from '../api.js'
import { STRINGS, t } from '../strings.js'
import { openFile } from '../documents.js'
import { baseName } from '../paths.js'
import { FileGlyph } from './FileGlyph.jsx'
import { WarningIcon } from './icons.jsx'

const { useEffect, useId, useRef, useState } = React

function rankFiles(files, query) {
  const needle = query.toLowerCase()
  if (needle.length === 0) return files
  const ranked = files.map((file) => {
    const path = file.path.toLowerCase()
    const name = baseName(path)
    let score = 3
    if (name.startsWith(needle)) score = 0
    else if (name.includes(needle)) score = 1
    else if (path.includes(needle)) score = 2
    return { file, score, length: file.path.length }
  })
  ranked.sort(
    (left, right) =>
      left.score - right.score || left.length - right.length || left.file.path.localeCompare(right.file.path)
  )
  return ranked.map((entry) => entry.file)
}

export function QuickOpen({ sessionId, onClose }) {
  const [query, setQuery] = useState('')
  const [files, setFiles] = useState([])
  const [truncated, setTruncated] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(0)
  const inputRef = useRef(null)
  const listId = useId()
  const tokenRef = useRef(0)

  useEffect(() => {
    if (inputRef.current !== null) inputRef.current.focus()
  }, [])

  useEffect(() => {
    const token = tokenRef.current + 1
    tokenRef.current = token
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(null)
      api
        .post(API_METHODS.fsFind, { sessionId, query, limit: 100 }, { signal: controller.signal })
        .then((value) => {
          if (tokenRef.current !== token) return
          setFiles(rankFiles(value.files, query))
          setTruncated(value.truncated === true)
          setLoading(false)
        })
        .catch((failure) => {
          if (failure?.name === 'AbortError' || tokenRef.current !== token) return
          setError(failure?.message ?? STRINGS.requestFailed)
          setFiles([])
          setLoading(false)
        })
    }, 150)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [sessionId, query])

  useEffect(() => {
    setSelected(0)
  }, [query])

  const selectedFile = files[Math.min(selected, Math.max(0, files.length - 1))]

  function choose(file) {
    onClose()
    void openFile(sessionId, file.path)
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (files.length > 0) setSelected((current) => (current + 1) % files.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (files.length > 0) setSelected((current) => (current - 1 + files.length) % files.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (selectedFile !== undefined) choose(selectedFile)
    }
  }

  return createPortal(
    <div
      className="dsh-code-paletteBackdrop dsh-code-scope"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="dsh-code-palette"
        role="dialog"
        aria-modal="true"
        aria-label={STRINGS.quickOpenTitle}
        onKeyDown={onKeyDown}
      >
        <div className="dsh-code-paletteHeader">
          <span className="dsh-code-paletteTitle">{STRINGS.quickOpenTitle}</span>
        </div>
        <input
          ref={inputRef}
          className="dsh-code-paletteInput"
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={STRINGS.quickOpenInputLabel}
          placeholder={STRINGS.quickOpenPlaceholder}
          spellCheck={false}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div id={listId} className="dsh-code-paletteList" role="listbox" aria-label={STRINGS.quickOpenTitle}>
          {loading && (
            <div className="dsh-code-paletteMessage" role="status">
              {STRINGS.quickOpenLoading}
            </div>
          )}
          {error !== null && (
            <div className="dsh-code-paletteMessage dsh-code-paletteError" role="alert">
              <WarningIcon size={14} />
              <span>{t('quickOpenError', { message: error })}</span>
            </div>
          )}
          {!loading && error === null && files.length === 0 && (
            <div className="dsh-code-paletteMessage">{STRINGS.quickOpenNoResults}</div>
          )}
          {!loading &&
            error === null &&
            files.map((file, index) => (
              <button
                key={file.path}
                type="button"
                role="option"
                aria-selected={index === selected}
                tabIndex={-1}
                className={'dsh-code-paletteItem' + (index === selected ? ' dsh-code-paletteItemActive' : '')}
                title={file.path}
                onMouseDown={(event) => {
                  event.preventDefault()
                  choose(file)
                }}
                onMouseEnter={() => setSelected(index)}
              >
                <FileGlyph path={file.path} />
                <span className="dsh-code-palettePath">{file.path}</span>
              </button>
            ))}
          {truncated && !loading && (
            <div className="dsh-code-paletteMessage dsh-code-paletteNotice" role="status">
              {STRINGS.quickOpenTruncated}
            </div>
          )}
        </div>
        <div className="dsh-code-paletteFooter">{STRINGS.quickOpenHint}</div>
      </div>
    </div>,
    document.body
  )
}
