import * as React from 'react'
import { STRINGS } from '../strings.js'
import { focusTab, setActivePane } from '../session.js'
import { closeTab, openPreviewTab, saveTab } from '../documents.js'
import { previewKindForPath } from '../preview-types.js'
import { FileGlyph } from './FileGlyph.jsx'
import { FileEditorSurface } from './FileEditor.jsx'
import { DiffView } from './DiffView.jsx'
import { CommitView } from './CommitView.jsx'
import { PreviewView } from './PreviewView.jsx'
import { CloseIcon, CodeFileIcon, GitBranchIcon, PreviewIcon, SaveIcon } from './icons.jsx'

function breadcrumbFor(tab) {
  if (tab.path === undefined || tab.path === null || tab.path === '') {
    return <span className="dsh-code-breadcrumbLeaf">{tab.title}</span>
  }
  const segments = tab.path.split('/')
  return segments.map((segment, index) => (
    <React.Fragment key={index + ':' + segment}>
      {index > 0 && (
        <span className="dsh-code-breadcrumbSeparator" aria-hidden="true">
          {' / '}
        </span>
      )}
      <span className={index === segments.length - 1 ? 'dsh-code-breadcrumbLeaf' : 'dsh-code-breadcrumbSegment'}>
        {segment}
      </span>
    </React.Fragment>
  ))
}

function tabIcon(tab) {
  if (tab.kind === 'commit') return <GitBranchIcon size={14} />
  return <FileGlyph path={tab.path ?? tab.title} />
}

export function EditorPane({ sessionId, session, settings, pane, active, onTabContextMenu }) {
  const paneTabs = session.tabs.filter((tab) => tab.pane === pane)
  const activeId = session.activeByPane[pane]
  const activeTab = paneTabs.find((tab) => tab.id === activeId)
  const paneLabel = pane === 'primary' ? STRINGS.primaryPaneLabel : STRINGS.secondaryPaneLabel

  const activatePane = () => {
    if (!active) setActivePane(sessionId, pane)
  }

  function renderActive() {
    if (activeTab === undefined) {
      return (
        <div className="dsh-code-editorEmpty" aria-label={paneLabel}>
          <span className="dsh-code-editorEmptyIcon">
            <CodeFileIcon size={36} />
          </span>
          <div className="dsh-code-editorEmptyTitle">{STRINGS.chooseFile}</div>
          <div className="dsh-code-editorEmptyHint">{STRINGS.editorEmptyShortcuts}</div>
        </div>
      )
    }
    if (activeTab.kind === 'file') {
      return <FileEditorSurface sessionId={sessionId} pane={pane} tab={activeTab} settings={settings} />
    }
    if (activeTab.kind === 'diff') {
      return <DiffView key={activeTab.id} sessionId={sessionId} tab={activeTab} settings={settings} active={active} />
    }
    if (activeTab.kind === 'commit') {
      return <CommitView key={activeTab.id} sessionId={sessionId} tab={activeTab} />
    }
    if (activeTab.kind === 'preview') {
      return <PreviewView key={activeTab.id} sessionId={sessionId} session={session} tab={activeTab} />
    }
    return null
  }

  const activeFile = activeTab !== undefined && activeTab.kind === 'file' ? activeTab : null
  const canSave =
    activeFile !== null &&
    activeFile.dirty === true &&
    activeFile.readOnly !== true &&
    activeFile.binary !== true &&
    activeFile.tooLarge !== true &&
    activeFile.loading !== true
  const previewable = activeFile !== null && previewKindForPath(activeFile.path) !== null

  return (
    <div
      className={'dsh-code-pane' + (active ? ' dsh-code-paneActive' : '')}
      data-dsh-code-pane={pane}
      onPointerDown={activatePane}
      onFocusCapture={activatePane}
    >
      <div
        className="dsh-code-tabstrip"
        role="tablist"
        aria-label={STRINGS.editorTabsLabel}
        aria-orientation="horizontal"
      >
        {paneTabs.length === 0 ? (
          <span className="dsh-code-tabstripEmpty">{STRINGS.noOpenEditors}</span>
        ) : (
          paneTabs.map((tab) => {
            const isActive = tab.id === activeId
            const dirty = tab.kind === 'file' && tab.dirty === true
            const label = tab.title + (dirty ? ', ' + STRINGS.unsavedChangesLabel : '')
            return (
              <div
                key={tab.id}
                className={
                  'dsh-code-tab' + (isActive ? ' dsh-code-tabActive' : '') + (dirty ? ' dsh-code-tabDirty' : '')
                }
                role="presentation"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className="dsh-code-tabMain"
                  title={tab.path ?? tab.title}
                  aria-label={label}
                  onClick={() => focusTab(sessionId, tab.id)}
                  onMouseDown={(event) => {
                    if (event.button === 1) {
                      event.preventDefault()
                      void closeTab(sessionId, tab.id)
                    }
                  }}
                  onContextMenu={(event) => onTabContextMenu(event, tab)}
                >
                  <span className="dsh-code-tabIcon" aria-hidden="true">
                    {tabIcon(tab)}
                  </span>
                  <span className="dsh-code-tabName">{tab.title}</span>
                  {dirty && (
                    <span className="dsh-code-tabDirtyDot" aria-hidden="true" title={STRINGS.unsavedChangesLabel}>
                      ●
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  className="dsh-code-tabClose"
                  aria-label={STRINGS.closeEditorTab + ': ' + tab.title}
                  title={STRINGS.closeEditorTab}
                  onClick={(event) => {
                    event.stopPropagation()
                    void closeTab(sessionId, tab.id)
                  }}
                >
                  <CloseIcon size={11} />
                </button>
              </div>
            )
          })
        )}
      </div>
      <div className="dsh-code-breadcrumbRow">
        <div className="dsh-code-breadcrumb" title={activeTab?.path ?? activeTab?.title}>
          {activeTab === undefined ? (
            <span className="dsh-code-breadcrumbEmpty">{STRINGS.breadcrumbNoFile}</span>
          ) : (
            breadcrumbFor(activeTab)
          )}
        </div>
        {activeFile !== null && (
          <div className="dsh-code-paneActions">
            {previewable && (
              <button
                type="button"
                className="dsh-code-iconButton"
                title={STRINGS.openPreviewAction}
                aria-label={STRINGS.openPreviewAction}
                onClick={() => void openPreviewTab(sessionId, activeFile.path)}
              >
                <PreviewIcon size={15} />
              </button>
            )}
            <button
              type="button"
              className="dsh-code-iconButton"
              title={STRINGS.saveFileAction}
              aria-label={STRINGS.saveFileAction}
              disabled={!canSave}
              onClick={() => void saveTab(sessionId, activeFile.id)}
            >
              <SaveIcon size={15} />
            </button>
          </div>
        )}
      </div>
      <div className="dsh-code-paneBody" role="tabpanel" aria-label={paneLabel}>
        {renderActive()}
      </div>
    </div>
  )
}
