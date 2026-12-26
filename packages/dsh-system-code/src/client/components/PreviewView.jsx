import * as React from 'react'
import { STRINGS, t } from '../strings.js'
import { hasUnsavedEdits, loadPreviewTab, openFile, openPreviewTab } from '../documents.js'
import { renderMarkdownHtml } from '../markdown.js'
import { previewKindForPath } from '../preview-types.js'
import { previewFileUrl, pdfViewerUrl } from '../urls.js'
import { formatByteSize } from '../format.js'
import { baseName } from '../paths.js'
import { RefreshIcon, WarningIcon } from './icons.jsx'

const { useEffect, useState } = React

export function PreviewView({ sessionId, session, tab }) {
  const [markdownMode, setMarkdownMode] = useState('preview')
  const [imageZoom, setImageZoom] = useState('fit')
  const [dimensions, setDimensions] = useState(null)
  const [imageError, setImageError] = useState(false)
  const [reloadNonce, setReloadNonce] = useState(0)

  useEffect(() => {
    setMarkdownMode('preview')
    setImageZoom('fit')
    setDimensions(null)
    setImageError(false)
    setReloadNonce(0)
  }, [tab.id])

  useEffect(() => {
    setImageError(false)
  }, [tab.revision, tab.path])

  const kind = tab.previewKind
  const data = tab.data
  const ready = data !== null && data !== undefined
  const version = (tab.revision ?? '') + (reloadNonce > 0 ? '-r' + reloadNonce : '')

  function retry() {
    setImageError(false)
    setReloadNonce((current) => current + 1)
    void loadPreviewTab(sessionId, tab.id)
  }

  if (tab.loading && !ready) {
    return (
      <div className="dsh-code-sidebarMessage" role="status">
        {STRINGS.previewLoading}
      </div>
    )
  }
  if (tab.error !== null && tab.error !== undefined && !ready) {
    return (
      <div className="dsh-code-infoState" role="alert">
        <WarningIcon size={22} />
        <div className="dsh-code-infoStateTitle">{t('previewError', { message: tab.error })}</div>
        <button type="button" className="dsh-code-button" onClick={() => void loadPreviewTab(sessionId, tab.id)}>
          {STRINGS.retry}
        </button>
      </div>
    )
  }
  if (!ready) {
    return (
      <div className="dsh-code-sidebarMessage" role="status">
        {STRINGS.previewLoading}
      </div>
    )
  }
  if (kind === null || kind === undefined) {
    return (
      <div className="dsh-code-infoState" role="status">
        <WarningIcon size={22} />
        <div className="dsh-code-infoStateBody">{STRINGS.previewUnsupported}</div>
      </div>
    )
  }

  if (kind === 'markdown') {
    const content = typeof data.content === 'string' ? data.content : ''
    let html = ''
    let renderFailed = false
    try {
      html = renderMarkdownHtml({
        sessionId,
        markdownPath: tab.path,
        content
      })
    } catch {
      renderFailed = true
    }
    const dirtyOpen = session.tabs.some(
      (candidate) =>
        candidate.kind === 'file' && candidate.path === tab.path && hasUnsavedEdits(candidate.id, candidate)
    )
    const onMarkdownClick = (event) => {
      const target = event.target instanceof Element ? event.target.closest('a[data-dsh-code-workspace]') : null
      if (target === null) return
      event.preventDefault()
      const targetPath = target.getAttribute('data-dsh-code-workspace')
      if (targetPath === null || targetPath.length === 0) return
      if (previewKindForPath(targetPath) !== null) void openPreviewTab(sessionId, targetPath)
      else void openFile(sessionId, targetPath)
    }
    return (
      <div className="dsh-code-preview">
        <div className="dsh-code-previewToolbar">
          <div className="dsh-code-segmented" role="group" aria-label={STRINGS.previewPreview}>
            <button
              type="button"
              className={'dsh-code-segmentButton' + (markdownMode === 'source' ? ' dsh-code-segmentActive' : '')}
              aria-pressed={markdownMode === 'source'}
              onClick={() => setMarkdownMode('source')}
            >
              {STRINGS.previewSource}
            </button>
            <button
              type="button"
              className={'dsh-code-segmentButton' + (markdownMode === 'preview' ? ' dsh-code-segmentActive' : '')}
              aria-pressed={markdownMode === 'preview'}
              onClick={() => setMarkdownMode('preview')}
            >
              {STRINGS.previewPreview}
            </button>
          </div>
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.previewReloadAction}
            aria-label={STRINGS.previewReloadAction}
            onClick={() => void loadPreviewTab(sessionId, tab.id)}
          >
            <RefreshIcon size={14} />
          </button>
        </div>
        {tab.error !== null && tab.error !== undefined && (
          <div className="dsh-code-editorBanner dsh-code-editorBannerError" role="alert">
            <WarningIcon size={15} />
            <span className="dsh-code-editorBannerText">{t('previewError', { message: tab.error })}</span>
            <span className="dsh-code-editorBannerActions">
              <button
                type="button"
                className="dsh-code-button dsh-code-buttonSmall"
                onClick={() => void loadPreviewTab(sessionId, tab.id)}
              >
                {STRINGS.retry}
              </button>
            </span>
          </div>
        )}
        {dirtyOpen && (
          <div className="dsh-code-previewNotice" role="status">
            {STRINGS.previewUnsavedNotice}
          </div>
        )}
        {renderFailed ? (
          <div className="dsh-code-infoState" role="alert">
            <WarningIcon size={22} />
            <div className="dsh-code-infoStateBody">{STRINGS.previewUnsupported}</div>
          </div>
        ) : markdownMode === 'source' ? (
          <pre className="dsh-code-markdownSource" aria-label={STRINGS.previewSource}>
            {content}
          </pre>
        ) : (
          <div
            className="dsh-code-markdown"
            aria-label={STRINGS.previewPreview}
            onClick={onMarkdownClick}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}
      </div>
    )
  }

  if (kind === 'image') {
    const size = formatByteSize(tab.size ?? 0)
    return (
      <div className="dsh-code-preview">
        <div className="dsh-code-previewToolbar">
          <div className="dsh-code-segmented" role="group" aria-label={STRINGS.previewImageLabel}>
            <button
              type="button"
              className={'dsh-code-segmentButton' + (imageZoom === 'fit' ? ' dsh-code-segmentActive' : '')}
              aria-pressed={imageZoom === 'fit'}
              onClick={() => setImageZoom('fit')}
            >
              {STRINGS.previewImageFit}
            </button>
            <button
              type="button"
              className={'dsh-code-segmentButton' + (imageZoom === 'actual' ? ' dsh-code-segmentActive' : '')}
              aria-pressed={imageZoom === 'actual'}
              onClick={() => setImageZoom('actual')}
            >
              {STRINGS.previewImageActual}
            </button>
          </div>
          {dimensions !== null && (
            <span className="dsh-code-previewMeta">
              {t('previewImageDimensions', { width: dimensions.width, height: dimensions.height })}
            </span>
          )}
          {size !== '' && <span className="dsh-code-previewMeta">{size}</span>}
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.previewReloadAction}
            aria-label={STRINGS.previewReloadAction}
            onClick={retry}
          >
            <RefreshIcon size={14} />
          </button>
        </div>
        {tab.error !== null && tab.error !== undefined && (
          <div className="dsh-code-editorBanner dsh-code-editorBannerError" role="alert">
            <WarningIcon size={15} />
            <span className="dsh-code-editorBannerText">{t('previewError', { message: tab.error })}</span>
            <span className="dsh-code-editorBannerActions">
              <button
                type="button"
                className="dsh-code-button dsh-code-buttonSmall"
                onClick={() => void loadPreviewTab(sessionId, tab.id)}
              >
                {STRINGS.retry}
              </button>
            </span>
          </div>
        )}
        <div className="dsh-code-previewBody dsh-code-imageBody">
          {imageError ? (
            <div className="dsh-code-infoState" role="alert">
              <WarningIcon size={22} />
              <div className="dsh-code-infoStateTitle">{STRINGS.previewImageError}</div>
              <button type="button" className="dsh-code-button" onClick={retry}>
                {STRINGS.retry}
              </button>
            </div>
          ) : (
            <div className={'dsh-code-imageViewport' + (imageZoom === 'actual' ? ' dsh-code-imageViewportActual' : '')}>
              <img
                className="dsh-code-previewImage"
                src={previewFileUrl(sessionId, tab.path, version)}
                alt={t('previewImageAlt', { name: baseName(tab.path) })}
                onLoad={(event) => {
                  setImageError(false)
                  const image = event.currentTarget
                  if (image.naturalWidth > 0 && image.naturalHeight > 0) {
                    setDimensions({ width: image.naturalWidth, height: image.naturalHeight })
                  }
                }}
                onError={() => setImageError(true)}
              />
            </div>
          )}
        </div>
      </div>
    )
  }

  if (kind === 'pdf') {
    const size = formatByteSize(tab.size ?? 0)
    return (
      <div className="dsh-code-preview dsh-code-previewPdf">
        <div className="dsh-code-previewToolbar">
          <span className="dsh-code-previewMeta">{STRINGS.previewPdfTitle}</span>
          {size !== '' && <span className="dsh-code-previewMeta">{size}</span>}
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.previewReloadAction}
            aria-label={STRINGS.previewReloadAction}
            onClick={() => void loadPreviewTab(sessionId, tab.id)}
          >
            <RefreshIcon size={14} />
          </button>
        </div>
        {tab.error !== null && tab.error !== undefined && (
          <div className="dsh-code-editorBanner dsh-code-editorBannerError" role="alert">
            <WarningIcon size={15} />
            <span className="dsh-code-editorBannerText">{t('previewError', { message: tab.error })}</span>
            <span className="dsh-code-editorBannerActions">
              <button
                type="button"
                className="dsh-code-button dsh-code-buttonSmall"
                onClick={() => void loadPreviewTab(sessionId, tab.id)}
              >
                {STRINGS.retry}
              </button>
            </span>
          </div>
        )}
        <iframe
          className="dsh-code-pdfFrame"
          title={t('previewPdfTitle') + ': ' + baseName(tab.path)}
          src={pdfViewerUrl(sessionId, tab.path, version)}
          referrerPolicy="no-referrer"
        />
      </div>
    )
  }

  return null
}
