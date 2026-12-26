import * as React from 'react'
import { languageForPath } from '../../shared/language.js'
import { STRINGS, t } from '../strings.js'
import { confirmDialog } from '../dialogs.js'
import { hasUnsavedEdits, openPreviewTab, reloadTabFromDisk, saveTab, syncTabDirty } from '../documents.js'
import { updateTab } from '../session.js'
import { isOfficePath, previewKindForPath } from '../preview-types.js'
import { loadMonaco, watchMonacoTheme, MONACO_FONT_FAMILY } from '../monaco.js'
import { attachModel, detachModel, ensureFileModel, modelEntry } from '../editor-models.js'
import { clearPaneEditor, setPaneEditor } from '../editor-registry.js'
import { setEditorPosition } from '../editor-status.js'
import { CodeFileIcon, WarningIcon } from './icons.jsx'

const { useEffect, useRef, useState } = React

const viewStates = new Map()

function optionsFor(tab, settings) {
  return {
    readOnly: tab.readOnly === true,
    domReadOnly: tab.readOnly === true,
    occurrencesHighlight: 'off',
    fontFamily: MONACO_FONT_FAMILY,
    fontSize: settings.fontSize,
    wordWrap: settings.wordWrap,
    minimap: { enabled: false },
    lineNumbers: 'on',
    tabSize: 4,
    insertSpaces: true,
    automaticLayout: true,
    scrollBeyondLastLine: false,
    fixedOverflowWidgets: true,
    renderWhitespace: 'selection',
    smoothScrolling: false
  }
}

function MonacoFileEditor({ sessionId, pane, tab, settings }) {
  const [monaco, setMonaco] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const hostRef = useRef(null)
  const editorRef = useRef(null)
  const currentTabIdRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    setLoadError(null)
    loadMonaco()
      .then((value) => {
        if (cancelled) return
        setMonaco(value)
      })
      .catch(() => {
        if (cancelled) return
        setLoadError(STRINGS.editorLoadError)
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
    if (monaco === null || hostRef.current === null) return undefined
    const editor = monaco.editor.create(hostRef.current, {
      ...optionsFor(tab, settings),
      model: null
    })
    editorRef.current = editor
    setPaneEditor(sessionId, pane, editor)
    const contentDisposable = editor.onDidChangeModelContent(() => {
      const tabId = currentTabIdRef.current
      if (tabId !== null) syncTabDirty(sessionId, tabId)
    })
    const cursorDisposable = editor.onDidChangeCursorPosition((event) => {
      const tabId = currentTabIdRef.current
      if (tabId !== null) {
        setEditorPosition(sessionId, pane, tabId, event.position.lineNumber, event.position.column)
      }
    })
    return () => {
      const tabId = currentTabIdRef.current
      if (tabId !== null) {
        try {
          viewStates.set(tabId, editor.saveViewState())
        } catch {
          /* editor had no view state */
        }
        const model = editor.getModel()
        if (model !== null) editor.setModel(null)
        detachModel(tabId)
        currentTabIdRef.current = null
      }
      clearPaneEditor(sessionId, pane, editor)
      contentDisposable.dispose()
      cursorDisposable.dispose()
      editor.dispose()
      editorRef.current = null
    }
    // The editor instance is created once per mounted surface; tab options are
    // updated by the effects below.
  }, [monaco, pane, sessionId])

  useEffect(() => {
    const editor = editorRef.current
    if (monaco === null || editor === null) return
    const previousId = currentTabIdRef.current
    if (previousId === tab.id) {
      const entry = modelEntry(tab.id)
      if (entry !== undefined) {
        monaco.editor.setModelLanguage(entry.model, tab.language ?? languageForPath(tab.path))
      }
      return
    }
    if (previousId !== null) {
      const previousModel = editor.getModel()
      if (previousModel !== null) {
        try {
          viewStates.set(previousId, editor.saveViewState())
        } catch {
          /* editor had no view state */
        }
      }
    }
    const entry = ensureFileModel(sessionId, tab, monaco)
    editor.setModel(entry.model)
    currentTabIdRef.current = tab.id
    if (previousId !== null) detachModel(previousId)
    attachModel(tab.id)
    monaco.editor.setModelLanguage(entry.model, tab.language ?? languageForPath(tab.path))
    editor.updateOptions(optionsFor(tab, settings))
    const savedView = viewStates.get(tab.id)
    if (savedView !== undefined && savedView !== null) {
      try {
        editor.restoreViewState(savedView)
      } catch {
        /* the stored view state belonged to a different model */
      }
    }
    const position = editor.getPosition()
    if (position !== null) {
      setEditorPosition(sessionId, pane, tab.id, position.lineNumber, position.column)
    }
  }, [monaco, tab.id, tab.language, tab.path, sessionId, pane])

  useEffect(() => {
    const editor = editorRef.current
    if (editor === null) return
    editor.updateOptions(optionsFor(tab, settings))
  }, [monaco, tab.id, tab.readOnly, tab.language, tab.path, settings.fontSize, settings.wordWrap])

  useEffect(() => {
    const editor = editorRef.current
    const reveal = tab.reveal
    if (monaco === null || editor === null || reveal === undefined || reveal === null) return
    const model = editor.getModel()
    if (model === null) return
    const line = Math.min(Math.max(1, reveal.line), model.getLineCount())
    const column = Math.min(Math.max(1, reveal.column), model.getLineMaxColumn(line))
    editor.setPosition({ lineNumber: line, column })
    editor.revealLineInCenter(line)
    editor.focus()
    updateTab(sessionId, tab.id, (current) =>
      current.reveal?.nonce === reveal.nonce ? { ...current, reveal: null } : current
    )
  }, [monaco, sessionId, tab.id, tab.reveal?.nonce, tab.reveal?.line, tab.reveal?.column])

  return (
    <div className="dsh-code-monacoWrap">
      <div ref={hostRef} className="dsh-code-monacoHost" aria-label={t('editorAreaLabel', { file: tab.path })} />
      {monaco === null && loadError === null && (
        <div className="dsh-code-editorLoading" role="status">
          {STRINGS.loading}
        </div>
      )}
      {loadError !== null && (
        <div className="dsh-code-editorLoadError" role="alert">
          <WarningIcon size={16} />
          <span>{loadError}</span>
          <button type="button" className="dsh-code-button" onClick={() => setAttempt((current) => current + 1)}>
            {STRINGS.retry}
          </button>
        </div>
      )}
    </div>
  )
}

async function reloadWithConfirm(sessionId, tab) {
  if (hasUnsavedEdits(tab.id, tab)) {
    const confirmed = await confirmDialog({
      title: t('discardDraftTitle', { name: tab.title }),
      body: STRINGS.discardDraftBody,
      confirmLabel: STRINGS.reloadFromDisk,
      tone: 'danger'
    })
    if (!confirmed) return
  }
  await reloadTabFromDisk(sessionId, tab.id)
}

export function FileEditorSurface({ sessionId, pane, tab, settings }) {
  if (tab.loading && tab.content === undefined && tab.binary !== true) {
    return (
      <div className="dsh-code-editorLoading" role="status">
        {STRINGS.loadingFile}
      </div>
    )
  }
  if (tab.error !== null && tab.error !== undefined && tab.content === undefined && tab.binary !== true) {
    return (
      <div className="dsh-code-infoState" role="alert">
        <WarningIcon size={22} />
        <div className="dsh-code-infoStateTitle">{STRINGS.fileLoadErrorTitle}</div>
        <div className="dsh-code-infoStateBody">{t('fileOpenError', { message: tab.error })}</div>
        <button type="button" className="dsh-code-button" onClick={() => void reloadTabFromDisk(sessionId, tab.id)}>
          {STRINGS.retry}
        </button>
      </div>
    )
  }
  if (tab.binary === true && tab.content === undefined) {
    const previewable = previewKindForPath(tab.path) !== null
    const message = isOfficePath(tab.path)
      ? STRINGS.previewOfficeUnsupported
      : tab.reason === 'unsupported-encoding'
        ? STRINGS.unsupportedEncodingNotice
        : STRINGS.binaryFileCannotDisplay
    return (
      <div className="dsh-code-infoState" role="status">
        <CodeFileIcon size={36} />
        <div className="dsh-code-infoStateTitle">{message}</div>
        {previewable && (
          <button
            type="button"
            className="dsh-code-button dsh-code-buttonPrimary"
            onClick={() => void openPreviewTab(sessionId, tab.path)}
          >
            {STRINGS.openPreviewAction}
          </button>
        )}
      </div>
    )
  }
  if (tab.content === undefined) {
    return (
      <div className="dsh-code-editorLoading" role="status">
        {STRINGS.loadingFile}
      </div>
    )
  }
  const readOnlyNotice =
    tab.reason === 'too-large'
      ? STRINGS.fileTooLargeNotice
      : tab.reason === 'symbolic-link'
        ? STRINGS.symbolicLinkNotice
        : null
  const showDiskBanner = tab.diskChanged === true || tab.deleted === true
  return (
    <div className="dsh-code-fileSurface">
      {showDiskBanner && (
        <div className="dsh-code-editorBanner dsh-code-editorBannerWarning" role="status">
          <WarningIcon size={15} />
          <span className="dsh-code-editorBannerText">
            {tab.deleted === true ? STRINGS.fileDeletedNotice : STRINGS.fileChangedOnDisk}
          </span>
          <span className="dsh-code-editorBannerActions">
            <button
              type="button"
              className="dsh-code-button dsh-code-buttonSmall"
              onClick={() => void reloadWithConfirm(sessionId, tab)}
            >
              {STRINGS.reloadFromDisk}
            </button>
            {hasUnsavedEdits(tab.id, tab) && tab.readOnly !== true && (
              <button
                type="button"
                className="dsh-code-button dsh-code-buttonPrimary dsh-code-buttonSmall"
                onClick={() => void saveTab(sessionId, tab.id)}
              >
                {STRINGS.save}
              </button>
            )}
          </span>
        </div>
      )}
      {tab.error !== null && tab.error !== undefined && (
        <div className="dsh-code-editorBanner dsh-code-editorBannerError" role="alert">
          <WarningIcon size={15} />
          <span className="dsh-code-editorBannerText">{t('fileOpenError', { message: tab.error })}</span>
          <span className="dsh-code-editorBannerActions">
            <button
              type="button"
              className="dsh-code-button dsh-code-buttonSmall"
              onClick={() => void reloadTabFromDisk(sessionId, tab.id)}
            >
              {STRINGS.retry}
            </button>
          </span>
        </div>
      )}
      {tab.readOnly === true && readOnlyNotice !== null && (
        <div className="dsh-code-editorBanner dsh-code-editorBannerInfo" role="status">
          <WarningIcon size={15} />
          <span className="dsh-code-editorBannerText">{readOnlyNotice}</span>
          <span className="dsh-code-badge">{STRINGS.readOnlyLabel}</span>
        </div>
      )}
      <MonacoFileEditor sessionId={sessionId} pane={pane} tab={tab} settings={settings} />
    </div>
  )
}
