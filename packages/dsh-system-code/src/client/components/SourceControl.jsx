import * as React from 'react'
import { LIMITS } from '../../shared/protocol.js'
import { groupGitFiles } from '../../shared/git-status.js'
import { STRINGS, t } from '../strings.js'
import { absoluteDate, relativeDate } from '../dates.js'
import { pushErrorToast } from '../state.js'
import { selectedRepoOf } from '../git.js'
import { getSessionState, noteSessionRefresh, setRepoSelection, updateSession } from '../session.js'
import {
  commitChanges,
  createBranch,
  discardPaths,
  fetchRemote,
  loadBranches,
  loadHistory,
  pullRemote,
  pushRemote,
  stagePaths,
  switchBranch,
  unstagePaths
} from '../git-actions.js'
import { confirmDialog, promptDialog } from '../dialogs.js'
import { openCommitTab, openDiffTab } from '../documents.js'
import { ContextMenu } from './ContextMenu.jsx'
import {
  ArrowLeftIcon,
  ChevronDownIcon,
  GitBranchIcon,
  PlusIcon,
  RefreshIcon,
  TrashIcon,
  WarningIcon
} from './icons.jsx'

const { useEffect, useRef, useState } = React

function emptyHistory() {
  return { commits: [], nextCursor: null, loading: false, loaded: false, error: null }
}

function statusLetter(file, group) {
  if (group === 'conflicts') return '!'
  if (group === 'untracked') return 'U'
  if (group === 'staged') return file.indexStatus ?? 'M'
  return file.worktreeStatus ?? 'M'
}

function repositoryOptionLabel(repo, repos) {
  const duplicates = repos.filter((candidate) => candidate.name === repo.name).length > 1
  if (!duplicates) return repo.name
  return repo.name + ' (' + (repo.rootRel === '' ? '.' : repo.rootRel) + ')'
}

export function SourceControl({ sessionId, session }) {
  const [segment, setSegment] = useState('changes')
  const [busy, setBusy] = useState(null)
  const busyRef = useRef(null)
  const [branchMenu, setBranchMenu] = useState(null)
  const [branchBusy, setBranchBusy] = useState(false)
  const [history, setHistory] = useState(emptyHistory)
  const [historyRetry, setHistoryRetry] = useState(0)
  const historyTicket = useRef(0)
  const aliveRef = useRef(true)

  const selectedRepo = selectedRepoOf(session)
  const selectedRootRel = selectedRepo === null ? null : selectedRepo.rootRel
  const repos = session.git.repos
  const git = session.git
  const groups = selectedRepo === null ? null : groupGitFiles(selectedRepo.files)
  const stagedCount = groups === null ? 0 : groups.staged.length
  const commitMessage = session.commitMessage ?? ''
  const canCommit =
    selectedRepo !== null &&
    selectedRepo.detached !== true &&
    stagedCount > 0 &&
    commitMessage.trim().length > 0 &&
    busy === null

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      historyTicket.current += 1
    }
  }, [])

  useEffect(() => {
    setBranchMenu(null)
  }, [selectedRootRel])

  useEffect(() => {
    historyTicket.current += 1
    const ticket = historyTicket.current
    if (segment !== 'history' || selectedRootRel === null) {
      setHistory(emptyHistory())
      return undefined
    }
    setHistory({ commits: [], nextCursor: null, loading: true, loaded: false, error: null })
    loadHistory(sessionId, selectedRootRel)
      .then((value) => {
        if (!aliveRef.current || historyTicket.current !== ticket) return
        setHistory({
          commits: value.commits,
          nextCursor: value.nextCursor,
          loading: false,
          loaded: true,
          error: null
        })
      })
      .catch((error) => {
        if (!aliveRef.current || historyTicket.current !== ticket) return
        setHistory({
          commits: [],
          nextCursor: null,
          loading: false,
          loaded: true,
          error: error?.message ?? STRINGS.requestFailed
        })
      })
    return () => {
      historyTicket.current += 1
    }
  }, [sessionId, selectedRootRel, segment, session.gitVersion, historyRetry])

  function loadMoreHistory() {
    if (selectedRootRel === null || history.nextCursor === null || history.loading) return
    const ticket = historyTicket.current + 1
    historyTicket.current = ticket
    setHistory((current) => ({ ...current, loading: true, error: null }))
    loadHistory(sessionId, selectedRootRel, { cursor: history.nextCursor })
      .then((value) => {
        if (!aliveRef.current || historyTicket.current !== ticket) return
        setHistory((current) => ({
          ...current,
          commits: [...current.commits, ...value.commits],
          nextCursor: value.nextCursor,
          loading: false,
          loaded: true,
          error: null
        }))
      })
      .catch((error) => {
        if (!aliveRef.current || historyTicket.current !== ticket) return
        setHistory((current) => ({
          ...current,
          loading: false,
          error: error?.message ?? STRINGS.requestFailed
        }))
      })
  }

  async function perform(kind, work) {
    if (busyRef.current !== null) return
    busyRef.current = kind
    setBusy(kind)
    try {
      await work()
    } finally {
      busyRef.current = null
      if (aliveRef.current) setBusy(null)
    }
  }

  function stageFile(file, rootRel) {
    void perform('stage', () => stagePaths(sessionId, rootRel, [file.path]))
  }

  function unstageFile(file, rootRel) {
    void perform('unstage', () => unstagePaths(sessionId, rootRel, [file.path]))
  }

  async function discardFile(file, rootRel) {
    const untracked = file.untracked === true
    const confirmed = await confirmDialog({
      title: untracked
        ? t('discardUntrackedTitle', { name: file.path })
        : t('discardChangesTitle', { name: file.path }),
      body: untracked ? STRINGS.discardUntrackedBody : STRINGS.discardChangesBody,
      confirmLabel: untracked ? STRINGS.deleteAction : STRINGS.discardAction,
      tone: 'danger'
    })
    if (!confirmed) return
    void perform('discard', () => discardPaths(sessionId, rootRel, [file.path]))
  }

  function openDiff(file, group, rootRel) {
    const mode = group === 'staged' ? 'staged' : 'unstaged'
    void openDiffTab(sessionId, {
      repoRootRel: rootRel,
      path: file.path,
      oldPath: file.origPath ?? null,
      mode,
      conflict: file.conflict === true,
      status: group
    })
  }

  function stageAll(rootRel) {
    if (groups === null) return
    const paths = [
      ...new Set(
        [...groups.unstaged, ...groups.untracked].filter((file) => file.conflict !== true).map((file) => file.path)
      )
    ]
    if (paths.length === 0) return
    void perform('stage-all', () => stagePaths(sessionId, rootRel, paths))
  }

  function unstageAll(rootRel) {
    if (groups === null) return
    const paths = groups.staged.map((file) => file.path)
    if (paths.length === 0) return
    void perform('unstage-all', () => unstagePaths(sessionId, rootRel, paths))
  }

  function submitCommit(rootRel) {
    if (!canCommit) return
    const message = commitMessage.trim()
    void perform('commit', async () => {
      const result = await commitChanges(sessionId, rootRel, message)
      if (result.ok) {
        updateSession(sessionId, (current) => ({ ...current, commitMessage: '' }))
      }
    })
  }

  function fetchNow(rootRel) {
    void perform('fetch', () => fetchRemote(sessionId, rootRel))
  }

  async function pullNow(rootRel) {
    const confirmed = await confirmDialog({
      title: STRINGS.pullConfirmTitle,
      body: STRINGS.pullConfirmBody,
      confirmLabel: STRINGS.pullAction,
      tone: 'primary'
    })
    if (!confirmed) return
    void perform('pull', () => pullRemote(sessionId, rootRel))
  }

  async function pushNow(rootRel) {
    const confirmed = await confirmDialog({
      title: STRINGS.pushConfirmTitle,
      body: STRINGS.pushConfirmBody,
      confirmLabel: STRINGS.pushAction,
      tone: 'primary'
    })
    if (!confirmed) return
    void perform('push', () => pushRemote(sessionId, rootRel))
  }

  async function openBranchMenu(event) {
    if (selectedRepo === null || branchBusy) return
    const button = event.currentTarget
    const rect = button.getBoundingClientRect()
    const rootRel = selectedRepo.rootRel
    setBranchBusy(true)
    try {
      const value = await loadBranches(sessionId, rootRel)
      if (!aliveRef.current) return
      const now = selectedRepoOf(getSessionState(sessionId))
      if (now === null || now.rootRel !== rootRel) return
      setBranchMenu({
        x: rect.left,
        y: rect.bottom + 2,
        repoRootRel: rootRel,
        branches: value.branches,
        current: value.current
      })
    } catch (error) {
      pushErrorToast(
        t('gitActionFailed', {
          action: STRINGS.branchMenuLabel,
          message: error?.message ?? STRINGS.requestFailed
        })
      )
    } finally {
      if (aliveRef.current) setBranchBusy(false)
    }
  }

  function branchMenuItems(menu) {
    const items = menu.branches.map((branch) => ({
      id: 'branch-' + branch.name,
      label: (branch.current ? '✓ ' : '') + branch.name,
      disabled: branch.current === true,
      onSelect: () => {
        void perform('branch-switch', () => switchBranch(sessionId, menu.repoRootRel, branch.name))
      }
    }))
    if (items.length > 0) items.push({ separator: true })
    items.push({
      id: 'branch-create',
      label: STRINGS.branchCreateAction,
      onSelect: () => {
        void promptCreateBranch(menu.repoRootRel)
      }
    })
    return items
  }

  async function promptCreateBranch(rootRel) {
    const name = await promptDialog({
      title: STRINGS.branchCreateTitle,
      label: STRINGS.branchNameLabel,
      placeholder: STRINGS.branchNamePlaceholder,
      confirmLabel: STRINGS.branchCreateButton
    })
    if (name === null) return
    void perform('branch-create', () => createBranch(sessionId, rootRel, name.trim()))
  }

  function renderFileRow(file, group, rootRel) {
    const letter = statusLetter(file, group)
    const label = file.origPath !== null && file.origPath !== undefined ? file.origPath + ' → ' + file.path : file.path
    const canStage = group === 'unstaged' || group === 'untracked'
    const canDiscard = canStage && file.indexStatus === null && file.conflict !== true
    return (
      <div key={group + ':' + file.path} className="dsh-code-gitRow" role="group" aria-label={label}>
        <button
          type="button"
          className="dsh-code-gitFileButton"
          title={label}
          onClick={() => openDiff(file, group, rootRel)}
        >
          <span className={'dsh-code-gitStatus dsh-code-gitStatus-' + group} aria-hidden="true">
            {letter}
          </span>
          <span className="dsh-code-gitPath">
            {file.origPath !== null && file.origPath !== undefined ? (
              <>
                <span className="dsh-code-gitOldPath">{file.origPath}</span>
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
        {(canStage || group === 'staged') && (
          <span className="dsh-code-gitRowActions">
            {group === 'staged' && (
              <button
                type="button"
                className="dsh-code-iconButton dsh-code-gitAction"
                disabled={busy !== null}
                title={STRINGS.unstageAction + ': ' + file.path}
                aria-label={STRINGS.unstageAction + ': ' + file.path}
                onClick={() => unstageFile(file, rootRel)}
              >
                <ArrowLeftIcon size={14} />
              </button>
            )}
            {canStage && (
              <button
                type="button"
                className="dsh-code-iconButton dsh-code-gitAction"
                disabled={busy !== null}
                title={STRINGS.stageAction + ': ' + file.path}
                aria-label={STRINGS.stageAction + ': ' + file.path}
                onClick={() => stageFile(file, rootRel)}
              >
                <PlusIcon size={14} />
              </button>
            )}
            {canDiscard && (
              <button
                type="button"
                className="dsh-code-iconButton dsh-code-gitAction dsh-code-gitActionDanger"
                disabled={busy !== null}
                title={STRINGS.discardAction + ': ' + file.path}
                aria-label={STRINGS.discardAction + ': ' + file.path}
                onClick={() => void discardFile(file, rootRel)}
              >
                <TrashIcon size={14} />
              </button>
            )}
          </span>
        )}
      </div>
    )
  }

  function renderGroup(title, files, group, rootRel) {
    if (files.length === 0) return null
    return (
      <section key={group} className="dsh-code-gitGroup" aria-label={title}>
        <div className="dsh-code-gitGroupHeader">
          <h3 className="dsh-code-gitGroupTitle">{title}</h3>
          <span className="dsh-code-countBadge" aria-label={title + ': ' + files.length}>
            {files.length}
          </span>
        </div>
        {files.map((file) => renderFileRow(file, group, rootRel))}
      </section>
    )
  }

  function renderChanges(repo) {
    if (groups === null) return null
    const stageable = [
      ...new Set(
        [...groups.unstaged, ...groups.untracked].filter((file) => file.conflict !== true).map((file) => file.path)
      )
    ]
    const rootRel = repo.rootRel
    const sections = [
      renderGroup(STRINGS.groupConflicts, groups.conflicts, 'conflicts', rootRel),
      renderGroup(STRINGS.groupStaged, groups.staged, 'staged', rootRel),
      renderGroup(STRINGS.groupChanges, groups.unstaged, 'unstaged', rootRel),
      renderGroup(STRINGS.groupUntracked, groups.untracked, 'untracked', rootRel)
    ].filter((section) => section !== null)
    return (
      <>
        {repo.detached === true && (
          <div className="dsh-code-gitNotice" role="status">
            <WarningIcon size={14} />
            <span>{t('detachedHeadNotice', { sha: String(repo.oid ?? '').slice(0, 7) })}</span>
          </div>
        )}
        <div className="dsh-code-gitBulkActions">
          <button
            type="button"
            className="dsh-code-linkButton"
            disabled={busy !== null || stageable.length === 0}
            title={STRINGS.stageAllTitle}
            onClick={() => stageAll(rootRel)}
          >
            {STRINGS.stageAllAction}
          </button>
          <button
            type="button"
            className="dsh-code-linkButton"
            disabled={busy !== null || stagedCount === 0}
            title={STRINGS.unstageAllTitle}
            onClick={() => unstageAll(rootRel)}
          >
            {STRINGS.unstageAllAction}
          </button>
        </div>
        {sections.length === 0 ? (
          <div className="dsh-code-sidebarMessage">{STRINGS.noUncommittedChanges}</div>
        ) : (
          sections
        )}
        <div className="dsh-code-commitBox">
          <textarea
            className="dsh-code-commitInput"
            rows={3}
            maxLength={LIMITS.COMMIT_MESSAGE_LENGTH}
            placeholder={STRINGS.commitPlaceholder}
            aria-label={STRINGS.commitPlaceholder}
            value={commitMessage}
            onChange={(event) =>
              updateSession(sessionId, (current) => ({
                ...current,
                commitMessage: event.target.value
              }))
            }
            onKeyDown={(event) => {
              if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                event.preventDefault()
                submitCommit(rootRel)
              }
            }}
          />
          <button
            type="button"
            className="dsh-code-button dsh-code-buttonPrimary dsh-code-commitButton"
            disabled={!canCommit}
            onClick={() => submitCommit(rootRel)}
          >
            {STRINGS.commitAction}
          </button>
        </div>
      </>
    )
  }

  function renderHistory(repo) {
    const rootRel = repo.rootRel
    return (
      <div className="dsh-code-history">
        {history.loading && history.commits.length === 0 && (
          <div className="dsh-code-sidebarMessage" role="status">
            {STRINGS.historyLoading}
          </div>
        )}
        {history.error !== null && (
          <div className="dsh-code-gitErrorMessage" role="alert">
            <WarningIcon size={14} />
            <span>{t('historyError', { message: history.error })}</span>
            <button
              type="button"
              className="dsh-code-linkButton"
              onClick={() => {
                if (history.commits.length === 0) setHistoryRetry((current) => current + 1)
                else loadMoreHistory()
              }}
            >
              {STRINGS.retry}
            </button>
          </div>
        )}
        {history.loaded && history.commits.length === 0 && history.error === null && (
          <div className="dsh-code-sidebarMessage">{STRINGS.historyEmpty}</div>
        )}
        {history.commits.length > 0 && (
          <div className="dsh-code-historyList">
            {history.commits.map((commit) => (
              <button
                key={commit.sha}
                type="button"
                className="dsh-code-historyItem"
                title={absoluteDate(commit.date)}
                onClick={() =>
                  void openCommitTab(sessionId, {
                    repoRootRel: rootRel,
                    commit: commit.sha,
                    shortSha: commit.shortSha
                  })
                }
              >
                <span className="dsh-code-historySummary">{commit.summary || commit.shortSha}</span>
                <span className="dsh-code-historyMeta">
                  <span className="dsh-code-historyAuthor">{commit.author}</span>
                  <span className="dsh-code-historyDate">{relativeDate(commit.date)}</span>
                  <span className="dsh-code-historySha">{commit.shortSha}</span>
                </span>
              </button>
            ))}
          </div>
        )}
        {history.nextCursor !== null && (
          <button
            type="button"
            className="dsh-code-button dsh-code-historyMore"
            disabled={history.loading}
            onClick={loadMoreHistory}
          >
            {history.loading ? STRINGS.loading : STRINGS.historyLoadMore}
          </button>
        )}
      </div>
    )
  }

  function renderLayout(repo) {
    const branchText = repo.branch ?? STRINGS.detachedHeadLabel
    const shortSha = String(repo.oid ?? '').slice(0, 7)
    const meta =
      repo.detached === true
        ? t('detachedHeadNotice', { sha: shortSha })
        : repo.upstream
          ? t('upstreamLabel', { upstream: repo.upstream }) +
            (repo.ahead > 0 || repo.behind > 0
              ? ' · ' + t('aheadBehindLabel', { ahead: repo.ahead, behind: repo.behind })
              : '')
          : STRINGS.noUpstream
    return (
      <>
        {git.loading && (
          <div className="dsh-code-gitLoading" role="status">
            {STRINGS.gitLoading}
          </div>
        )}
        {git.error !== null && (
          <div className="dsh-code-gitErrorMessage" role="alert">
            <WarningIcon size={14} />
            <span>{t('gitError', { message: git.error })}</span>
            <button type="button" className="dsh-code-linkButton" onClick={() => noteSessionRefresh(sessionId)}>
              {STRINGS.retry}
            </button>
          </div>
        )}
        {repos.length > 1 && (
          <label className="dsh-code-repoSelect">
            <span className="dsh-code-srOnly">{STRINGS.repoSelectorLabel}</span>
            <select
              className="dsh-code-select"
              aria-label={STRINGS.repoSelectorLabel}
              value={repo.rootRel}
              onChange={(event) => setRepoSelection(sessionId, event.target.value)}
            >
              {repos.map((candidate) => (
                <option key={candidate.rootRel} value={candidate.rootRel}>
                  {repositoryOptionLabel(candidate, repos)}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="dsh-code-gitBranchRow">
          <button
            type="button"
            className="dsh-code-branchButton"
            aria-haspopup="menu"
            aria-expanded={branchMenu !== null}
            aria-busy={branchBusy}
            disabled={branchBusy}
            title={STRINGS.branchMenuLabel}
            onClick={(event) => void openBranchMenu(event)}
          >
            <GitBranchIcon size={15} />
            <span className="dsh-code-branchName">{branchText}</span>
            {repo.detached === true && shortSha.length > 0 && <span className="dsh-code-branchSha">{shortSha}</span>}
            <ChevronDownIcon size={13} />
          </button>
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.refreshSourceControl}
            aria-label={STRINGS.refreshSourceControl}
            onClick={() => noteSessionRefresh(sessionId)}
          >
            <RefreshIcon size={15} />
          </button>
        </div>
        <div className="dsh-code-branchMeta" title={meta}>
          {repo.detached === true ? (
            <span className="dsh-code-gitNoticeText">{meta}</span>
          ) : repo.unborn === true ? (
            <span>{STRINGS.noCommitsYet}</span>
          ) : (
            <span>{meta}</span>
          )}
        </div>
        <div className="dsh-code-gitSync" role="group" aria-label={STRINGS.sourceControl}>
          <button
            type="button"
            className="dsh-code-syncButton"
            disabled={busy !== null}
            aria-busy={busy === 'fetch'}
            title={STRINGS.fetchTitle}
            onClick={() => fetchNow(repo.rootRel)}
          >
            {STRINGS.fetchAction}
          </button>
          <button
            type="button"
            className="dsh-code-syncButton"
            disabled={busy !== null}
            aria-busy={busy === 'pull'}
            title={STRINGS.pullTitle}
            onClick={() => void pullNow(repo.rootRel)}
          >
            {STRINGS.pullAction}
          </button>
          <button
            type="button"
            className="dsh-code-syncButton"
            disabled={busy !== null}
            aria-busy={busy === 'push'}
            title={STRINGS.pushTitle}
            onClick={() => void pushNow(repo.rootRel)}
          >
            {STRINGS.pushAction}
          </button>
        </div>
        <div className="dsh-code-segments" role="group" aria-label={STRINGS.sourceControl}>
          <button
            type="button"
            className={'dsh-code-segmentButton' + (segment === 'changes' ? ' dsh-code-segmentActive' : '')}
            aria-pressed={segment === 'changes'}
            onClick={() => setSegment('changes')}
          >
            {STRINGS.changesTab}
          </button>
          <button
            type="button"
            className={'dsh-code-segmentButton' + (segment === 'history' ? ' dsh-code-segmentActive' : '')}
            aria-pressed={segment === 'history'}
            onClick={() => setSegment('history')}
          >
            {STRINGS.historyTab}
          </button>
        </div>
        {segment === 'changes' ? renderChanges(repo) : renderHistory(repo)}
        {branchMenu !== null && (
          <ContextMenu
            x={branchMenu.x}
            y={branchMenu.y}
            label={STRINGS.branchListLabel}
            items={branchMenuItems(branchMenu)}
            onClose={() => setBranchMenu(null)}
          />
        )}
      </>
    )
  }

  if (git.repos.length === 0) {
    if (git.error !== null) {
      return (
        <div className="dsh-code-sourceControl">
          <div className="dsh-code-gitErrorMessage" role="alert">
            <WarningIcon size={14} />
            <span>{t('gitError', { message: git.error })}</span>
            <button type="button" className="dsh-code-linkButton" onClick={() => noteSessionRefresh(sessionId)}>
              {STRINGS.retry}
            </button>
          </div>
        </div>
      )
    }
    if (!git.loaded) {
      return (
        <div className="dsh-code-sourceControl">
          <div className="dsh-code-sidebarMessage" role="status">
            {STRINGS.gitLoading}
          </div>
        </div>
      )
    }
    return (
      <div className="dsh-code-sourceControl">
        <div className="dsh-code-sidebarMessage">{STRINGS.notGitRepository}</div>
      </div>
    )
  }

  if (selectedRepo === null) {
    return (
      <div className="dsh-code-sourceControl">
        <div className="dsh-code-sidebarMessage">{STRINGS.notGitRepository}</div>
      </div>
    )
  }

  return <div className="dsh-code-sourceControl">{renderLayout(selectedRepo)}</div>
}
