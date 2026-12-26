import * as React from 'react'
import { languageForPath } from '../../shared/language.js'
import { STRINGS, t } from '../strings.js'
import { updateTab } from '../session.js'
import { loadDiffTab, openCommitTab, openFile } from '../documents.js'
import { formatByteSize } from '../format.js'
import { loadMonaco, watchMonacoTheme, MONACO_FONT_FAMILY } from '../monaco.js'
import { ArrowLeftIcon, ArrowRightIcon, RefreshIcon, WarningIcon } from './icons.jsx'

const { useEffect, useRef, useState } = React

function badgeFor(tab) {
  if (tab.conflict === true || tab.status === 'conflicts') return STRINGS.diffStatusConflict
  if (tab.status === 'untracked') return STRINGS.diffStatusUntracked
  if (tab.mode === 'staged' || tab.status === 'staged') return STRINGS.diffStatusStaged
  if (tab.mode === 'commit') return STRINGS.diffStatusCommit
  return STRINGS.diffStatusWorkingTree
}

function diffPathLabel(tab) {
  if (tab.oldPath !== null && tab.oldPath !== undefined) return tab.oldPath + ' → ' + tab.path
  return tab.path
}

export function DiffView({ sessionId, tab, settings, active = false }) {
  const [monaco, setMonaco] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [width, setWidth] = useState(0)
  const hostRef = useRef(null)
  const editorRef = useRef(null)
  const modelsRef = useRef([])
  const generationRef = useRef(0)

  const diff = tab.diff
  const oldText = diff?.old?.text
  const newText = diff?.new?.text
  const hasText = typeof oldText === 'string' && typeof newText === 'string'
  const emptyBoth = hasText && oldText === '' && newText === ''
  const canDisplay =
    diff !== null && diff !== undefined && diff.binary !== true && diff.truncated !== true && hasText && !emptyBoth
  const style = tab.style ?? settings.diffStyle
  const sideBySide = style === 'split' || (style === 'auto' && width >= 720)
  const labels = diff !== null && diff !== undefined ? (diff.old?.label ?? '') + ' → ' + (diff.new?.label ?? '') : ''
  const canNavigate = canDisplay
  const hasChanges = diff !== null && diff !== undefined && diff.added !== undefined && diff.removed !== undefined

  useEffect(() => {
    let cancelled = false
    setLoadError(null)
    loadMonaco()
      .then((value) => {
        if (!cancelled) setMonaco(value)
      })
      .catch(() => {
        if (!cancelled) setLoadError(STRINGS.editorLoadError)
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  useEffect(() => {
    if (monaco === null) return undefined
    return watchMonacoTheme(monaco)
  }, [monaco])

  useEffect(() => {
    if (!canDisplay) return undefined
    const node = hostRef.current
    if (node === null) return undefined
    const update = () => {
      const next = Math.round(node.getBoundingClientRect().width)
      setWidth((previous) => (previous === next ? previous : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [canDisplay, tab.id])

  useEffect(() => {
    if (monaco === null || !canDisplay || hostRef.current === null) return undefined
    const editor = monaco.editor.createDiffEditor(hostRef.current, {
      readOnly: true,
      originalEditable: false,
      occurrencesHighlight: 'off',
      automaticLayout: true,
      renderSideBySide: sideBySide,
      useInlineViewWhenSpaceIsLimited: false,
      fontFamily: MONACO_FONT_FAMILY,
      fontSize: settings.fontSize,
      wordWrap: settings.wordWrap,
      minimap: { enabled: false },
      lineNumbers: 'on',
      scrollBeyondLastLine: false,
      fixedOverflowWidgets: true
    })
    editorRef.current = editor
    return () => {
      editor.dispose()
      editorRef.current = null
      for (const model of modelsRef.current) {
        try {
          model.dispose()
        } catch {
          /* already disposed */
        }
      }
      modelsRef.current = []
    }
  }, [monaco, canDisplay, tab.id])

  useEffect(() => {
    const editor = editorRef.current
    if (monaco === null || editor === null || !canDisplay || diff === null || diff === undefined) return
    const language = diff.language ?? tab.language ?? languageForPath(tab.path)
    const original = monaco.editor.createModel(
      diff.old?.text ?? '',
      language,
      monaco.Uri.parse('inmemory://dsh-code-diff/' + tab.id + '/original/' + ++generationRef.current)
    )
    const modified = monaco.editor.createModel(
      diff.new?.text ?? '',
      language,
      monaco.Uri.parse('inmemory://dsh-code-diff/' + tab.id + '/modified/' + ++generationRef.current)
    )
    editor.setModel({ original, modified })
    const previous = modelsRef.current
    modelsRef.current = [original, modified]
    for (const model of previous) {
      try {
        model.dispose()
      } catch {
        /* already disposed */
      }
    }
  }, [monaco, canDisplay, tab.id, tab.language, tab.path, diff?.old?.text, diff?.new?.text, diff?.language])

  useEffect(() => {
    const editor = editorRef.current
    if (editor === null) return
    editor.updateOptions({
      renderSideBySide: sideBySide,
      useInlineViewWhenSpaceIsLimited: false,
      fontFamily: MONACO_FONT_FAMILY,
      fontSize: settings.fontSize,
      wordWrap: settings.wordWrap,
      readOnly: true,
      originalEditable: false,
      occurrencesHighlight: 'off'
    })
  }, [monaco, sideBySide, settings.fontSize, settings.wordWrap, canDisplay])

  useEffect(() => {
    if (!active) return undefined
    const onKeyDown = (event) => {
      if (event.key !== 'F7' || !canNavigate) return
      const target = document.activeElement
      if (!(target instanceof Element) || target.closest('[data-dsh-code]') === null) return
      event.preventDefault()
      editorRef.current?.goToDiff(event.shiftKey ? 'previous' : 'next')
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, canNavigate])

  const changeStyle = (next) => {
    updateTab(sessionId, tab.id, (current) => ({ ...current, style: next }))
  }

  const message = (title, body) => (
    <div className="dsh-code-diffMessage" role="status">
      <WarningIcon size={16} />
      <div className="dsh-code-diffMessageText">
        <div className="dsh-code-diffMessageTitle">{title}</div>
        {body !== undefined && body !== null && body !== '' && <div className="dsh-code-diffMessageBody">{body}</div>}
        {diff !== null && diff !== undefined && (
          <div className="dsh-code-diffMessageMeta">
            {diff.old?.label}: {formatByteSize(diff.old?.size ?? 0)} · {diff.new?.label}:{' '}
            {formatByteSize(diff.new?.size ?? 0)}
          </div>
        )}
      </div>
      <button
        type="button"
        className="dsh-code-button dsh-code-buttonSmall"
        onClick={() => void openFile(sessionId, tab.path)}
      >
        {STRINGS.diffOpenFile}
      </button>
    </div>
  )

  return (
    <div className="dsh-code-diff">
      <div className="dsh-code-diffToolbar">
        <div className="dsh-code-diffInfo">
          {tab.mode === 'commit' && tab.commit !== null && (
            <button
              type="button"
              className="dsh-code-iconButton"
              title={STRINGS.commitBack}
              aria-label={STRINGS.commitBack}
              onClick={() =>
                void openCommitTab(sessionId, {
                  repoRootRel: tab.repoRootRel,
                  commit: tab.commit,
                  shortSha: String(tab.commit).slice(0, 7)
                })
              }
            >
              <ArrowLeftIcon size={14} />
            </button>
          )}
          <span className="dsh-code-diffPath" title={diffPathLabel(tab)}>
            {diffPathLabel(tab)}
          </span>
          <span className="dsh-code-badge">{badgeFor(tab)}</span>
          {diff !== null && diff !== undefined && <span className="dsh-code-diffLabels">{labels}</span>}
          {hasChanges && (
            <span className="dsh-code-diffCounts" aria-label={'+' + diff.added + ', -' + diff.removed}>
              <span className="dsh-code-diffAdded">{t('diffAddedCount', { count: diff.added })}</span>
              <span className="dsh-code-diffRemoved">{t('diffRemovedCount', { count: diff.removed })}</span>
            </span>
          )}
        </div>
        <div className="dsh-code-diffControls">
          <div className="dsh-code-segmented" role="group" aria-label={STRINGS.diffStyleLabel}>
            {[
              ['auto', STRINGS.diffAuto],
              ['inline', STRINGS.diffInline],
              ['split', STRINGS.diffSideBySide]
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={'dsh-code-segmentButton' + (style === value ? ' dsh-code-segmentActive' : '')}
                aria-pressed={style === value}
                onClick={() => changeStyle(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.diffPreviousChange}
            aria-label={STRINGS.diffPreviousChange}
            disabled={!canNavigate}
            onClick={() => editorRef.current?.goToDiff('previous')}
          >
            <ArrowLeftIcon size={14} />
          </button>
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.diffNextChange}
            aria-label={STRINGS.diffNextChange}
            disabled={!canNavigate}
            onClick={() => editorRef.current?.goToDiff('next')}
          >
            <ArrowRightIcon size={14} />
          </button>
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.diffRefreshAction}
            aria-label={STRINGS.diffRefreshAction}
            disabled={tab.loading === true}
            onClick={() => void loadDiffTab(sessionId, tab.id)}
          >
            <RefreshIcon size={14} />
          </button>
        </div>
      </div>
      {tab.conflict === true && (
        <div className="dsh-code-diffBanner dsh-code-diffBannerWarning" role="status">
          <WarningIcon size={15} />
          <span>{STRINGS.diffConflictNotice}</span>
        </div>
      )}
      {diff?.note !== undefined && diff.note !== null && diff.note !== '' && (
        <div className="dsh-code-diffBanner" role="status">
          {diff.note}
        </div>
      )}
      {tab.error !== null && tab.error !== undefined && (
        <div className="dsh-code-diffBanner dsh-code-diffBannerError" role="alert">
          <WarningIcon size={15} />
          <span>{t('diffError', { message: tab.error })}</span>
          {diff === null && (
            <button
              type="button"
              className="dsh-code-button dsh-code-buttonSmall"
              onClick={() => void loadDiffTab(sessionId, tab.id)}
            >
              {STRINGS.retry}
            </button>
          )}
        </div>
      )}
      {canDisplay ? (
        <div className="dsh-code-diffBody">
          <div ref={hostRef} className="dsh-code-diffHost" aria-label={STRINGS.diffReadOnlyLabel} />
          {monaco === null && loadError === null && tab.loading !== true && (
            <div className="dsh-code-editorLoading" role="status">
              {STRINGS.loading}
            </div>
          )}
          {loadError !== null && (
            <div className="dsh-code-editorLoadError" role="alert">
              <WarningIcon size={16} />
              <span>{loadError}</span>
              <button
                type="button"
                className="dsh-code-button dsh-code-buttonSmall"
                onClick={() => setAttempt((current) => current + 1)}
              >
                {STRINGS.retry}
              </button>
            </div>
          )}
        </div>
      ) : tab.loading === true && diff === null ? (
        <div className="dsh-code-sidebarMessage" role="status">
          {STRINGS.diffLoading}
        </div>
      ) : diff === null && tab.error === null ? (
        <div className="dsh-code-sidebarMessage" role="status">
          {STRINGS.diffLoading}
        </div>
      ) : diff !== null && diff !== undefined ? (
        diff.binary === true ? (
          message(STRINGS.diffBinaryNotice, diff.truncated === true ? STRINGS.diffTooLargeNotice : null)
        ) : diff.truncated === true ? (
          message(STRINGS.diffTooLarge, STRINGS.diffTooLargeNotice)
        ) : (
          message(STRINGS.diffNoTextChanges, null)
        )
      ) : null}
    </div>
  )
}
