import * as React from 'react'
import { STRINGS, t } from '../strings.js'

// The classic JSX transform references React.createElement directly.
const _jsx = React.createElement
import { absoluteDate } from '../dates.js'
import { loadCommitTab, openDiffTab } from '../documents.js'
import { FileGlyph } from './FileGlyph.jsx'
import { WarningIcon } from './icons.jsx'

export function CommitView({ sessionId, tab }) {
  const data = tab.data
  if (tab.loading && (data === null || data === undefined)) {
    return (
      <div className="dsh-code-sidebarMessage" role="status">
        {STRINGS.commitLoading}
      </div>
    )
  }
  if (tab.error !== null && tab.error !== undefined && (data === null || data === undefined)) {
    return (
      <div className="dsh-code-infoState" role="alert">
        <WarningIcon size={22} />
        <div className="dsh-code-infoStateTitle">{t('commitLoadError', { message: tab.error })}</div>
        <button type="button" className="dsh-code-button" onClick={() => void loadCommitTab(sessionId, tab.id)}>
          {STRINGS.retry}
        </button>
      </div>
    )
  }
  if (data === null || data === undefined) {
    return (
      <div className="dsh-code-sidebarMessage" role="status">
        {STRINGS.commitLoading}
      </div>
    )
  }
  const commit = data.commit
  const files = data.files ?? []
  const mergeNote = data.note
  return (
    <div className="dsh-code-commitView">
      {tab.error !== null && tab.error !== undefined && (
        <div className="dsh-code-editorBanner dsh-code-editorBannerError" role="alert">
          <WarningIcon size={15} />
          <span className="dsh-code-editorBannerText">{t('commitLoadError', { message: tab.error })}</span>
          <span className="dsh-code-editorBannerActions">
            <button
              type="button"
              className="dsh-code-button dsh-code-buttonSmall"
              onClick={() => void loadCommitTab(sessionId, tab.id)}
            >
              {STRINGS.retry}
            </button>
          </span>
        </div>
      )}
      <header className="dsh-code-commitHeader">
        <h2 className="dsh-code-commitSummary">{commit.summary || commit.shortSha}</h2>
        <div className="dsh-code-commitMeta">
          <span className="dsh-code-commitSha" title={commit.sha}>
            {commit.shortSha ?? String(commit.sha).slice(0, 7)}
          </span>
          <span>
            {STRINGS.commitAuthorLabel}: {commit.author}
          </span>
          <span title={commit.date}>
            {STRINGS.commitDateLabel}: {absoluteDate(commit.date)}
          </span>
          {typeof commit.refs === 'string' && commit.refs.length > 0 && (
            <span className="dsh-code-commitRefs">{commit.refs}</span>
          )}
        </div>
        {mergeNote !== undefined && mergeNote !== null && mergeNote !== '' && (
          <div className="dsh-code-commitNote" role="status">
            {mergeNote}
          </div>
        )}
        {typeof commit.body === 'string' && commit.body.trim().length > 0 && (
          <pre className="dsh-code-commitBody">{commit.body.trim()}</pre>
        )}
      </header>
      <section className="dsh-code-commitFilesSection" aria-label={STRINGS.commitChangedFilesLabel}>
        <h3 className="dsh-code-commitFilesTitle">{STRINGS.commitChangedFilesLabel}</h3>
        {files.length === 0 ? (
          <div className="dsh-code-sidebarMessage">{STRINGS.commitNoWorkspaceFiles}</div>
        ) : (
          <div className="dsh-code-commitFiles">
            {files.map((file) => (
              <button
                key={file.path + ':' + (file.oldPath ?? '') + ':' + file.status}
                type="button"
                className="dsh-code-commitFileRow"
                title={
                  file.oldPath !== null && file.oldPath !== undefined ? file.oldPath + ' → ' + file.path : file.path
                }
                onClick={() =>
                  void openDiffTab(sessionId, {
                    repoRootRel: tab.repoRootRel,
                    path: file.path,
                    oldPath: file.oldPath ?? null,
                    mode: 'commit',
                    commit: commit.sha,
                    status: 'commit'
                  })
                }
              >
                <span className="dsh-code-gitStatus dsh-code-gitStatus-commit" aria-hidden="true">
                  {file.status}
                </span>
                <FileGlyph path={file.path} />
                <span className="dsh-code-commitFilePath">
                  {file.oldPath !== null && file.oldPath !== undefined ? (
                    <>
                      <span className="dsh-code-gitOldPath">{file.oldPath}</span>
                      <span className="dsh-code-gitArrow" aria-hidden="true">
                        {' '}
                        →{' '}
                      </span>
                      <span>{file.path}</span>
                    </>
                  ) : (
                    file.path
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
