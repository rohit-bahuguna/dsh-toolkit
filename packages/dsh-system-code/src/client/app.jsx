import * as React from 'react'
import { API_METHODS } from '../shared/protocol.js'
import { languageForPath, languageLabelForPath } from '../shared/language.js'
import { api } from './api.js'
import { applyPlacement, openTabForSession } from './controller.js'
import { subscribeFocusRefresh, subscribeWorkspaceEvents } from './events.js'
import { pushErrorToast, pushToast, settingsStore, useSettings } from './state.js'
import { STRINGS, t } from './strings.js'
import { Resizer } from './components/Resizer.jsx'
import { SettingsDialog } from './components/SettingsDialog.jsx'
import { Explorer } from './components/Explorer.jsx'
import { SearchView } from './components/SearchView.jsx'
import { SourceControl } from './components/SourceControl.jsx'
import { EditorArea } from './components/EditorArea.jsx'
import { TerminalPanel } from './components/TerminalPanel.jsx'
import { ProblemsPanel } from './components/ProblemsPanel.jsx'
import { QuickOpen } from './components/QuickOpen.jsx'
import { Palette } from './components/Palette.jsx'
import { DialogHost } from './components/DialogHost.jsx'
import {
  BottomPanelIcon,
  BrandIcon,
  CloseIcon,
  ErrorIcon,
  ExplorerIcon,
  GitBranchIcon,
  MaximizeIcon,
  MinimizeIcon,
  PopOutIcon,
  RefreshIcon,
  RestoreIcon,
  SearchIcon,
  SettingsIcon,
  SidebarToggleIcon,
  SourceControlIcon,
  WarningIcon
} from './components/icons.jsx'
import {
  activeTabOf,
  closeSplitState,
  getSessionState,
  markSessionStale,
  noteSessionRefresh,
  setActiveView,
  splitEditorState,
  useSessionState
} from './session.js'
import { refreshGitStatus, selectedRepoOf } from './git.js'
import {
  closeTab,
  closeTabs,
  copyPathAction,
  newFileFlow,
  newFolderFlow,
  openFile,
  openFileToSide,
  openPreviewTab,
  prepareCloseWorkbench,
  prepareNewTab,
  refreshOpenDiffs,
  refreshOpenPreviews,
  refreshOpenTabs,
  revealFileAtLine,
  revealPath,
  saveTab
} from './documents.js'
import { promptDialog } from './dialogs.js'
import { dirName } from './paths.js'
import { previewKindForPath } from './preview-types.js'
import { useEditorPosition } from './editor-status.js'
import { useEditorProblems } from './diagnostics.js'
import { getPaneEditor } from './editor-registry.js'

const { useCallback, useEffect, useRef, useState } = React

const FORMAT_LANGUAGES = new Set(['javascript', 'typescript', 'json', 'css', 'scss', 'less', 'html'])

/**
 * Load workspace.info for one session. Refreshes on window focus while the
 * autoRefresh setting is on; aborting the previous request on each change and
 * on unmount prevents stale responses and leaked listeners.
 */
export function useWorkspaceInfo(sessionId, autoRefresh) {
  const [state, setState] = useState({
    status: typeof sessionId === 'string' && sessionId.length > 0 ? 'loading' : 'idle',
    value: null,
    error: null
  })
  const abortRef = useRef(null)

  const refresh = useCallback(async () => {
    if (typeof sessionId !== 'string' || sessionId.length === 0) {
      abortRef.current?.abort()
      setState({ status: 'idle', value: null, error: null })
      return { ok: false }
    }
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setState((previous) => ({
      ...previous,
      status: previous.value === null ? 'loading' : 'refreshing',
      error: null
    }))
    try {
      const value = await api.post(API_METHODS.workspaceInfo, { sessionId }, { signal: controller.signal })
      if (controller.signal.aborted) return { ok: false }
      setState({ status: 'ready', value, error: null })
      return { ok: true, value }
    } catch (error) {
      if (controller.signal.aborted || (error !== null && error?.name === 'AbortError')) {
        return { ok: false }
      }
      const normalized = {
        code: typeof error?.code === 'string' ? error.code : 'request-failed',
        message: typeof error?.message === 'string' && error.message.length > 0 ? error.message : STRINGS.requestFailed
      }
      setState({ status: 'error', value: null, error: normalized })
      return { ok: false, error: normalized }
    }
  }, [sessionId])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(
    () => () => {
      abortRef.current?.abort()
    },
    []
  )

  useEffect(() => {
    if (!autoRefresh || typeof sessionId !== 'string' || sessionId.length === 0) return undefined
    return subscribeFocusRefresh(() => {
      refresh()
    })
  }, [autoRefresh, sessionId, refresh])

  return { ...state, refresh }
}

function SidebarNote({ children }) {
  return <p className="dsh-code-sidebarNote">{children}</p>
}

const VIEW_ORDER = ['explorer', 'search', 'sourceControl']

const VIEWS = {
  explorer: {
    label: STRINGS.explorer,
    header: STRINGS.explorerHeader,
    Icon: ExplorerIcon
  },
  search: {
    label: STRINGS.search,
    header: STRINGS.searchHeader,
    Icon: SearchIcon
  },
  sourceControl: {
    label: STRINGS.sourceControl,
    header: STRINGS.sourceControlHeader,
    Icon: SourceControlIcon
  }
}

function workspaceLabel(workspace) {
  if (workspace.value !== null) return workspace.value
  if (workspace.status === 'loading' || workspace.status === 'refreshing') {
    return { name: STRINGS.workspaceLoading, path: '' }
  }
  if (workspace.status === 'error') return { name: STRINGS.workspaceUnavailable, path: '' }
  return { name: STRINGS.workspaceUnavailable, path: '' }
}

function changedFileCount(repo) {
  if (repo === null || repo === undefined) return 0
  return new Set(repo.files.map((file) => file.path)).size
}

function ActivityButton({ active, label, onClick, badge = 0, children }) {
  const described =
    badge > 0
      ? label + ', ' + (badge === 1 ? STRINGS.sourceControlBadgeOne : t('sourceControlBadge', { count: badge }))
      : label
  return (
    <button
      type="button"
      className={'dsh-code-iconButton dsh-code-activityButton' + (active ? ' is-active' : '')}
      aria-label={described}
      title={described}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
      {badge > 0 && (
        <span className="dsh-code-activityBadge" aria-hidden="true">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  )
}

/**
 * The shared workbench body rendered by every placement shell.
 */
export function Workbench({
  ctx,
  sessionId,
  shell,
  currentPlacement,
  maximized = false,
  onToggleMaximize,
  onPopOut,
  onClose,
  onMinimize,
  onApplyPlacement,
  onTopbarPointerDown
}) {
  const settings = useSettings()
  const workspace = useWorkspaceInfo(sessionId, settings.autoRefresh)
  const session = useSessionState(sessionId)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [quickOpenOpen, setQuickOpenOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const rootRef = useRef(null)
  const [bottomPanelView, setBottomPanelView] = useState('terminal')
  const activeTab = activeTabOf(session, session.activePane)
  const activePosition = useEditorPosition(sessionId, session.activePane, activeTab?.id)
  const diagnostics = useEditorProblems(session.tabs)
  const diagnosticsRef = useRef(diagnostics)
  diagnosticsRef.current = diagnostics

  const selectedRepo = selectedRepoOf(session)
  const changedCount = changedFileCount(selectedRepo)
  const isTab = shell === 'tab'
  const showMaximize = typeof onToggleMaximize === 'function'
  const hidePaths = shell === 'narrow'
  const label = workspaceLabel(workspace)
  const view = VIEWS[session.activeView] ?? VIEWS.explorer
  const sidebarVisible = settings.sidebarVisible
  const bottomPanelVisible = settings.bottomPanelVisible
  const repoBranch = selectedRepo
    ? selectedRepo.detached === true
      ? STRINGS.detachedHeadLabel
      : (selectedRepo.branch ?? STRINGS.detachedHeadLabel)
    : null
  const repoOidShort = String(selectedRepo?.oid ?? '').slice(0, 7)

  useEffect(() => {
    void refreshGitStatus(sessionId)
  }, [sessionId, session.gitVersion])

  useEffect(() => {
    void refreshOpenTabs(sessionId)
    void refreshOpenPreviews(sessionId)
  }, [sessionId, session.fsVersion])

  useEffect(() => {
    void refreshOpenDiffs(sessionId)
  }, [sessionId, session.gitVersion])

  useEffect(
    () =>
      subscribeWorkspaceEvents({
        sessionId,
        onEvent: (event) => {
          if (event.type === 'resume') {
            noteSessionRefresh(sessionId)
            return
          }
          if (settingsStore.getSnapshot().autoRefresh) noteSessionRefresh(sessionId)
          else markSessionStale(sessionId)
        }
      }),
    [sessionId]
  )

  useEffect(
    () =>
      subscribeFocusRefresh(() => {
        noteSessionRefresh(sessionId)
      }),
    [sessionId]
  )

  const refreshManually = () => {
    noteSessionRefresh(sessionId)
    workspace.refresh().then((result) => {
      if (result.ok) {
        pushToast({ text: STRINGS.refreshDone, tone: 'success', duration: 2000 })
      }
    })
  }

  const focusView = (viewId) => {
    const current = settingsStore.getSnapshot()
    if (!current.sidebarVisible) settingsStore.update({ sidebarVisible: true })
    setActiveView(sessionId, viewId)
    requestAnimationFrame(() => {
      const node = rootRef.current?.querySelector('.dsh-code-sidebarBody')
      if (node instanceof HTMLElement) node.focus()
    })
  }

  async function popOutSafely() {
    const proceed = await prepareNewTab(sessionId)
    if (!proceed) return
    if (typeof onPopOut === 'function') onPopOut()
    else openTabForSession(sessionId)
  }

  async function closeWorkbenchSafely() {
    const proceed = await prepareCloseWorkbench(sessionId)
    if (!proceed) return
    if (typeof onClose === 'function') onClose()
  }

  async function applyPlacementNow() {
    const target = settingsStore.getSnapshot().placement
    if (target === 'tab') {
      const proceed = await prepareNewTab(sessionId)
      if (!proceed) {
        if (typeof currentPlacement === 'string' && currentPlacement.length > 0) {
          settingsStore.update({ placement: currentPlacement })
        }
        return false
      }
    }
    const apply = onApplyPlacement ?? (() => applyPlacement(ctx))
    return Boolean(await apply())
  }

  const openProblem = useCallback(
    (problem) => {
      void openFile(sessionId, problem.path, { line: problem.line, column: problem.column })
    },
    [sessionId]
  )

  const showProblems = useCallback(() => {
    settingsStore.update({ bottomPanelVisible: true })
    setBottomPanelView('problems')
    window.setTimeout(() => {
      const root = rootRef.current
      const target =
        root?.querySelector('.dsh-code-problemRow') ?? root?.querySelector('[data-dsh-code-bottom-tab="problems"]')
      if (target instanceof HTMLElement) target.focus()
    }, 0)
  }, [])

  const navigateProblem = useCallback(
    (direction) => {
      const list = diagnosticsRef.current.problems
      if (list.length === 0) return
      const state = getSessionState(sessionId)
      const active = activeTabOf(state, state.activePane)
      const activePath = active !== undefined && active.kind === 'file' ? active.path : null
      const editor = getPaneEditor(sessionId, state.activePane)
      const position = editor?.getPosition?.() ?? null
      const line = position?.lineNumber ?? 1
      const column = position?.column ?? 1
      let target = null
      if (direction > 0) {
        target =
          activePath === null
            ? list[0]
            : (list.find(
                (problem) =>
                  problem.path > activePath ||
                  (problem.path === activePath &&
                    (problem.line > line || (problem.line === line && problem.column > column)))
              ) ?? list[0])
      } else if (activePath === null) {
        target = list[list.length - 1]
      } else {
        for (const problem of list) {
          if (
            problem.path < activePath ||
            (problem.path === activePath && (problem.line < line || (problem.line === line && problem.column < column)))
          ) {
            target = problem
          }
        }
        if (target === null) target = list[list.length - 1]
      }
      if (target !== null) void openFile(sessionId, target.path, { line: target.line, column: target.column })
    },
    [sessionId]
  )

  useEffect(() => {
    const node = rootRef.current
    if (node === null) return undefined
    const onKeyDown = (event) => {
      if (event.isComposing) return
      const target = event.target instanceof Element ? event.target : null
      if (target !== null && target.closest('.xterm') !== null) return
      if (event.key === 'F8' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault()
        event.stopPropagation()
        navigateProblem(event.shiftKey ? -1 : 1)
        return
      }
      if (event.defaultPrevented || event.altKey || event.isComposing) return
      if (!event.ctrlKey && !event.metaKey) return
      const key = typeof event.key === 'string' ? event.key.toLowerCase() : ''
      const consume = () => {
        event.preventDefault()
        event.stopPropagation()
      }
      if (event.shiftKey) {
        if (key === 'p') {
          consume()
          setPaletteOpen(true)
        } else if (key === 'g') {
          consume()
          focusView('sourceControl')
        }
        return
      }
      if (key === 'p') {
        consume()
        setQuickOpenOpen(true)
      } else if (key === 's') {
        consume()
        const state = getSessionState(sessionId)
        const tab = activeTabOf(state, state.activePane)
        if (tab !== undefined && tab.kind === 'file') void saveTab(sessionId, tab.id)
      } else if (key === 'b') {
        consume()
        settingsStore.update({ sidebarVisible: !settingsStore.getSnapshot().sidebarVisible })
      } else if (key === 'j') {
        consume()
        settingsStore.update({ bottomPanelVisible: !settingsStore.getSnapshot().bottomPanelVisible })
      } else if (key === 'g') {
        if (target !== null && target.closest('.monaco-editor') !== null) return
        const state = getSessionState(sessionId)
        const tab = activeTabOf(state, state.activePane)
        if (tab === undefined || tab.kind !== 'file' || tab.binary === true) return
        consume()
        void promptDialog({
          title: STRINGS.goToLineTitle,
          label: STRINGS.goToLineLabel,
          placeholder: STRINGS.goToLinePlaceholder,
          confirmLabel: STRINGS.goToLineAction
        }).then((value) => {
          if (value === null) return
          const line = Number(value.trim())
          if (!Number.isInteger(line) || line < 1) {
            pushErrorToast(STRINGS.goToLineInvalid)
            return
          }
          revealFileAtLine(sessionId, tab.id, line, 1)
        })
      }
    }
    node.addEventListener('keydown', onKeyDown, true)
    return () => node.removeEventListener('keydown', onKeyDown, true)
  }, [sessionId, navigateProblem])

  const panelMax = Math.max(
    120,
    Math.min(800, Math.round((typeof window !== 'undefined' ? window.innerHeight : 800) * 0.6))
  )
  const panelHeight = Math.min(settings.bottomPanelHeight, panelMax)

  function renderSidebar() {
    if (workspace.value === null) {
      if (workspace.status === 'loading' || workspace.status === 'refreshing') {
        return <SidebarNote>{STRINGS.workspaceLoading}</SidebarNote>
      }
      return (
        <>
          <SidebarNote>{STRINGS.workspaceUnavailableBody}</SidebarNote>
          <SidebarNote>{STRINGS.workspaceUnavailableHint}</SidebarNote>
        </>
      )
    }
    if (session.activeView === 'explorer') {
      return <Explorer key={sessionId} sessionId={sessionId} workspace={workspace.value} session={session} />
    }
    if (session.activeView === 'search') {
      return <SearchView key={sessionId} sessionId={sessionId} />
    }
    if (session.activeView === 'sourceControl') {
      return <SourceControl key={sessionId} sessionId={sessionId} session={session} />
    }
    return null
  }

  function buildCommands() {
    const state = getSessionState(sessionId)
    const tab = activeTabOf(state, state.activePane)
    const path = tab?.path
    const previewable = typeof path === 'string' && previewKindForPath(path) !== null
    const editableFile =
      tab !== undefined && tab.kind === 'file' && tab.readOnly !== true && tab.binary !== true && tab.tooLarge !== true
    const activeLanguage = tab?.kind === 'file' ? (tab.language ?? languageForPath(tab.path)) : ''
    const activeEditor = getPaneEditor(sessionId, state.activePane)
    const formattable = editableFile && activeEditor !== null && FORMAT_LANGUAGES.has(activeLanguage)
    const otherIds = state.tabs
      .filter((candidate) => candidate.pane === state.activePane && candidate.id !== tab?.id)
      .map((candidate) => candidate.id)
    const allIds = state.tabs.map((candidate) => candidate.id)
    const directory = typeof path === 'string' ? dirName(path) : ''
    return [
      {
        id: 'quick-open',
        label: STRINGS.commandOpenFile,
        enabled: true,
        run: () => setQuickOpenOpen(true)
      },
      {
        id: 'open-preview',
        label: STRINGS.commandOpenPreview,
        enabled: Boolean(previewable),
        run: () => {
          if (previewable) void openPreviewTab(sessionId, path)
        }
      },
      {
        id: 'save',
        label: STRINGS.commandSave,
        enabled: editableFile,
        run: () => {
          if (editableFile) void saveTab(sessionId, tab.id)
        }
      },
      {
        id: 'format-document',
        label: STRINGS.commandFormatDocument,
        enabled: formattable,
        run: () => {
          if (!formattable) return
          const action = activeEditor.getAction('editor.action.formatDocument')
          if (action) void action.run()
        }
      },
      {
        id: 'show-problems',
        label: STRINGS.commandShowProblems,
        enabled: true,
        run: showProblems
      },
      {
        id: 'next-problem',
        label: STRINGS.commandNextProblem,
        enabled: diagnostics.problems.length > 0,
        run: () => navigateProblem(1)
      },
      {
        id: 'previous-problem',
        label: STRINGS.commandPreviousProblem,
        enabled: diagnostics.problems.length > 0,
        run: () => navigateProblem(-1)
      },
      {
        id: 'reveal',
        label: STRINGS.commandRevealInExplorer,
        enabled: typeof path === 'string',
        run: () => {
          if (typeof path === 'string') revealPath(sessionId, path)
        }
      },
      {
        id: 'copy-path',
        label: STRINGS.commandCopyPath,
        enabled: typeof path === 'string',
        run: () => {
          if (typeof path === 'string') void copyPathAction(sessionId, path, false)
        }
      },
      {
        id: 'copy-relative',
        label: STRINGS.commandCopyRelativePath,
        enabled: typeof path === 'string',
        run: () => {
          if (typeof path === 'string') void copyPathAction(sessionId, path, true)
        }
      },
      {
        id: 'open-side',
        label: STRINGS.commandOpenToSide,
        enabled: tab !== undefined && tab.kind === 'file' && typeof path === 'string',
        run: () => {
          if (tab !== undefined && tab.kind === 'file' && typeof path === 'string') {
            void openFileToSide(sessionId, path)
          }
        }
      },
      {
        id: 'show-explorer',
        label: STRINGS.commandShowExplorer,
        enabled: true,
        run: () => setActiveView(sessionId, 'explorer')
      },
      {
        id: 'show-search',
        label: STRINGS.commandShowSearch,
        enabled: true,
        run: () => setActiveView(sessionId, 'search')
      },
      {
        id: 'show-sc',
        label: STRINGS.commandShowSourceControl,
        enabled: true,
        run: () => setActiveView(sessionId, 'sourceControl')
      },
      {
        id: 'open-settings',
        label: STRINGS.commandOpenSettings,
        enabled: true,
        run: () => setSettingsOpen(true)
      },
      {
        id: 'toggle-sidebar',
        label: STRINGS.commandToggleSidebar,
        enabled: true,
        run: () =>
          settingsStore.update({
            sidebarVisible: !settingsStore.getSnapshot().sidebarVisible
          })
      },
      {
        id: 'toggle-bottom',
        label: STRINGS.commandToggleBottomPanel,
        enabled: true,
        run: () =>
          settingsStore.update({
            bottomPanelVisible: !settingsStore.getSnapshot().bottomPanelVisible
          })
      },
      {
        id: 'split-right',
        label: STRINGS.commandSplitRight,
        enabled: true,
        run: () => splitEditorState(sessionId, 'vertical')
      },
      {
        id: 'split-down',
        label: STRINGS.commandSplitDown,
        enabled: true,
        run: () => splitEditorState(sessionId, 'horizontal')
      },
      {
        id: 'close-split',
        label: STRINGS.commandCloseSplit,
        enabled: state.split.enabled === true,
        run: () => closeSplitState(sessionId)
      },
      {
        id: 'close-tab',
        label: STRINGS.commandCloseTab,
        enabled: tab !== undefined,
        run: () => {
          if (tab !== undefined) void closeTab(sessionId, tab.id)
        }
      },
      {
        id: 'close-others',
        label: STRINGS.commandCloseOthers,
        enabled: otherIds.length > 0,
        run: () => void closeTabs(sessionId, otherIds)
      },
      {
        id: 'close-all',
        label: STRINGS.commandCloseAll,
        enabled: allIds.length > 0,
        run: () => void closeTabs(sessionId, allIds)
      },
      {
        id: 'refresh',
        label: STRINGS.commandRefresh,
        enabled: true,
        run: refreshManually
      },
      {
        id: 'new-file',
        label: STRINGS.commandNewFile,
        enabled: true,
        run: () => void newFileFlow(sessionId, directory)
      },
      {
        id: 'new-folder',
        label: STRINGS.commandNewFolder,
        enabled: true,
        run: () => void newFolderFlow(sessionId, directory)
      }
    ]
  }

  const activeFileForStatus = activeTab !== undefined && activeTab.kind === 'file' ? activeTab : null
  const positionText =
    activeFileForStatus !== null && activePosition !== null
      ? t('statusPosition', { line: activePosition.line, column: activePosition.column })
      : STRINGS.statusLnCol
  const eolText =
    activeFileForStatus === null
      ? STRINGS.statusEolLf
      : activeFileForStatus.eol === 'crlf'
        ? STRINGS.statusEolCrlf
        : activeFileForStatus.eolMixed === true
          ? STRINGS.statusEolMixed
          : STRINGS.statusEolLf
  const languageText =
    activeTab !== undefined && typeof activeTab.path === 'string'
      ? languageLabelForPath(activeTab.path)
      : STRINGS.statusLanguage
  const statusTitle = activeTab?.path ?? workspace.value?.displayPath ?? ''

  return (
    <section
      ref={rootRef}
      className="dsh-code-root"
      data-dsh-code
      data-dsh-code-shell={shell}
      aria-label={STRINGS.appName}
      aria-busy={workspace.status === 'loading' || workspace.status === 'refreshing'}
    >
      <header className="dsh-code-topbar" onPointerDown={onTopbarPointerDown}>
        <div className="dsh-code-brand">
          <span className="dsh-code-brandMark">
            <BrandIcon size={18} />
          </span>
          <span>{STRINGS.appName}</span>
        </div>
        <div className="dsh-code-workspace">
          <span className="dsh-code-workspaceName" title={workspace.value?.displayPath}>
            {label.name}
          </span>
          {label.path !== '' && <span className="dsh-code-srOnly">{label.path}</span>}
          {!hidePaths && label.path !== '' && (
            <span className="dsh-code-workspacePath" aria-hidden="true" title={workspace.value?.displayPath}>
              {label.path}
            </span>
          )}
        </div>
        {selectedRepo !== null && repoBranch !== null && (
          <span
            className="dsh-code-topbarBranch"
            title={
              selectedRepo.detached === true
                ? t('detachedHeadNotice', { sha: repoOidShort })
                : selectedRepo.upstream
                  ? t('upstreamLabel', { upstream: selectedRepo.upstream })
                  : STRINGS.noUpstream
            }
          >
            <GitBranchIcon size={13} />
            <span>{repoBranch}</span>
          </span>
        )}
        {selectedRepo !== null && (
          <button
            type="button"
            className="dsh-code-topbarChanges"
            title={t('sourceControlBadge', { count: changedCount })}
            aria-label={t('topbarChanges', { count: changedCount })}
            onClick={() => setActiveView(sessionId, 'sourceControl')}
          >
            {t('topbarChanges', { count: changedCount })}
          </button>
        )}
        <div className="dsh-code-topbarActions">
          <button
            type="button"
            className={'dsh-code-iconButton' + (session.stale ? ' dsh-code-iconButtonStale' : '')}
            aria-label={session.stale ? STRINGS.refreshStale : STRINGS.refreshWorkspace}
            title={session.stale ? STRINGS.refreshStale : STRINGS.refreshWorkspace}
            onClick={refreshManually}
          >
            <RefreshIcon />
            {session.stale && <span className="dsh-code-staleDot" aria-hidden="true" />}
          </button>
          <button
            type="button"
            className="dsh-code-iconButton"
            aria-label={STRINGS.openSettings}
            title={STRINGS.openSettings}
            aria-haspopup="dialog"
            onClick={() => setSettingsOpen(true)}
          >
            <SettingsIcon />
          </button>
          <button
            type="button"
            className="dsh-code-iconButton"
            aria-label={sidebarVisible ? STRINGS.toggleSidebarHide : STRINGS.toggleSidebarShow}
            title={sidebarVisible ? STRINGS.toggleSidebarHide : STRINGS.toggleSidebarShow}
            aria-pressed={sidebarVisible}
            onClick={() => settingsStore.update({ sidebarVisible: !sidebarVisible })}
          >
            <SidebarToggleIcon />
          </button>
          <button
            type="button"
            className="dsh-code-iconButton"
            aria-label={bottomPanelVisible ? STRINGS.toggleBottomPanelHide : STRINGS.toggleBottomPanelShow}
            title={bottomPanelVisible ? STRINGS.toggleBottomPanelHide : STRINGS.toggleBottomPanelShow}
            aria-pressed={bottomPanelVisible}
            onClick={() => settingsStore.update({ bottomPanelVisible: !bottomPanelVisible })}
          >
            <BottomPanelIcon />
          </button>
          {shell === 'floating' && typeof onMinimize === 'function' && (
            <button
              type="button"
              className="dsh-code-iconButton"
              aria-label={STRINGS.minimize}
              title={STRINGS.minimize}
              onClick={onMinimize}
            >
              <MinimizeIcon />
            </button>
          )}
          {showMaximize && !isTab && (
            <button
              type="button"
              className="dsh-code-iconButton"
              aria-label={maximized ? STRINGS.restore : STRINGS.maximize}
              title={maximized ? STRINGS.restore : STRINGS.maximize}
              onClick={onToggleMaximize}
            >
              {maximized ? <RestoreIcon /> : <MaximizeIcon />}
            </button>
          )}
          {!isTab && (
            <button
              type="button"
              className="dsh-code-iconButton"
              aria-label={STRINGS.popOut}
              title={STRINGS.popOut}
              onClick={() => void popOutSafely()}
            >
              <PopOutIcon />
            </button>
          )}
          {isTab && (
            <a className="dsh-code-topbarLink" href="/" title={STRINGS.openChat}>
              {STRINGS.chat}
            </a>
          )}
          <button
            type="button"
            className="dsh-code-iconButton"
            aria-label={isTab ? STRINGS.closeTab : STRINGS.closeCode}
            title={isTab ? STRINGS.closeTab : STRINGS.closeCode}
            onClick={() => void closeWorkbenchSafely()}
          >
            <CloseIcon />
          </button>
        </div>
      </header>

      {workspace.error !== null && (
        <div className="dsh-code-banner" role="alert">
          <div className="dsh-code-bannerContent">{workspace.error.message}</div>
          <div className="dsh-code-bannerActions">
            {workspace.error.code === 'unauthorized' ? (
              <button type="button" className="dsh-code-button" onClick={() => window.location.reload()}>
                {STRINGS.reloadPage}
              </button>
            ) : (
              <button type="button" className="dsh-code-button" onClick={refreshManually}>
                {STRINGS.retry}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="dsh-code-body">
        <nav className="dsh-code-activity" aria-label={STRINGS.activityBarLabel}>
          {VIEW_ORDER.map((viewId) => {
            const item = VIEWS[viewId]
            const Icon = item.Icon
            return (
              <ActivityButton
                key={viewId}
                active={session.activeView === viewId}
                label={item.label}
                badge={viewId === 'sourceControl' ? changedCount : 0}
                onClick={() => setActiveView(sessionId, viewId)}
              >
                <Icon />
              </ActivityButton>
            )
          })}
          <div className="dsh-code-activitySpacer" />
          <ActivityButton active={false} label={STRINGS.settings} onClick={() => setSettingsOpen(true)}>
            <SettingsIcon />
          </ActivityButton>
        </nav>

        {sidebarVisible && (
          <>
            <aside
              className="dsh-code-sidebar"
              style={{ width: settings.sidebarWidth }}
              aria-label={STRINGS.sidebarLabel}
            >
              <div className="dsh-code-sidebarHeader">{view.header}</div>
              <div className="dsh-code-sidebarBody" data-dsh-code-view={session.activeView} tabIndex={-1}>
                {renderSidebar()}
              </div>
            </aside>
            <Resizer
              orientation="vertical"
              value={settings.sidebarWidth}
              min={160}
              max={480}
              label={STRINGS.resizeSidebar}
              onChange={(value, { persist }) => {
                settingsStore.update({ sidebarWidth: value }, { persist })
              }}
            />
          </>
        )}

        <EditorArea sessionId={sessionId} session={session} settings={settings} />
      </div>

      {bottomPanelVisible && (
        <div className="dsh-code-bottomPanel" style={{ height: panelHeight }}>
          <Resizer
            orientation="horizontal"
            value={panelHeight}
            min={120}
            max={panelMax}
            direction={-1}
            label={STRINGS.resizeBottomPanel}
            onChange={(value, { persist }) => {
              settingsStore.update({ bottomPanelHeight: value }, { persist })
            }}
          />
          <div className="dsh-code-bottomPanelHeader">
            <div className="dsh-code-bottomPanelTabs" role="tablist" aria-label={STRINGS.bottomPanelViewLabel}>
              <button
                type="button"
                role="tab"
                aria-selected={bottomPanelView === 'terminal'}
                className={'dsh-code-bottomPanelTab' + (bottomPanelView === 'terminal' ? ' is-active' : '')}
                data-dsh-code-bottom-tab="terminal"
                onClick={() => setBottomPanelView('terminal')}
              >
                {STRINGS.bottomPanelTerminal}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={bottomPanelView === 'problems'}
                className={'dsh-code-bottomPanelTab' + (bottomPanelView === 'problems' ? ' is-active' : '')}
                data-dsh-code-bottom-tab="problems"
                onClick={() => setBottomPanelView('problems')}
              >
                <span>{STRINGS.bottomPanelProblems}</span>
                {diagnostics.counts.errors + diagnostics.counts.warnings > 0 && (
                  <span className="dsh-code-bottomPanelBadge" aria-hidden="true">
                    {diagnostics.counts.errors + diagnostics.counts.warnings}
                  </span>
                )}
              </button>
            </div>
            <button
              type="button"
              className="dsh-code-iconButton"
              aria-label={STRINGS.bottomPanelClose}
              title={STRINGS.bottomPanelClose}
              onClick={() => settingsStore.update({ bottomPanelVisible: false })}
            >
              <CloseIcon size={14} />
            </button>
          </div>
          <div
            className="dsh-code-bottomPanelBody"
            role="tabpanel"
            aria-label={bottomPanelView === 'problems' ? STRINGS.bottomPanelProblems : STRINGS.bottomPanelTerminal}
            data-dsh-code-bottom-view={bottomPanelView}
          >
            {bottomPanelView === 'problems' ? (
              <ProblemsPanel problems={diagnostics.problems} counts={diagnostics.counts} onSelect={openProblem} />
            ) : (
              <TerminalPanel ctx={ctx} sessionId={sessionId} />
            )}
          </div>
        </div>
      )}

      <footer className="dsh-code-statusbar" aria-label={STRINGS.statusBarLabel}>
        <div className="dsh-code-statusGroup" title={statusTitle}>
          <span className="dsh-code-statusItem">
            {selectedRepo !== null && repoBranch !== null
              ? repoBranch + (selectedRepo.detached === true && repoOidShort !== '' ? ' ' + repoOidShort : '')
              : STRINGS.statusBranchUnknown}
          </span>
          {selectedRepo !== null && selectedRepo.upstream && (
            <span className="dsh-code-statusItem">
              {t('upstreamLabel', { upstream: selectedRepo.upstream })}
              {selectedRepo.ahead > 0 || selectedRepo.behind > 0
                ? ' · ' + t('aheadBehindLabel', { ahead: selectedRepo.ahead, behind: selectedRepo.behind })
                : ''}
            </span>
          )}
          {selectedRepo !== null && !selectedRepo.upstream && selectedRepo.detached !== true && (
            <span className="dsh-code-statusItem">{STRINGS.noUpstream}</span>
          )}
        </div>
        <div className="dsh-code-statusGroup" title={statusTitle}>
          <button
            type="button"
            className="dsh-code-statusProblems"
            aria-label={t('statusProblemsLabel', {
              errors: diagnostics.counts.errors,
              warnings: diagnostics.counts.warnings
            })}
            title={STRINGS.statusProblemsTitle}
            onClick={showProblems}
          >
            <span
              className={
                'dsh-code-statusProblemCount dsh-code-statusProblemErrors' +
                (diagnostics.counts.errors > 0 ? ' has-diagnostics' : '')
              }
            >
              <ErrorIcon size={12} />
              {diagnostics.counts.errors}
            </span>
            <span
              className={
                'dsh-code-statusProblemCount dsh-code-statusProblemWarnings' +
                (diagnostics.counts.warnings > 0 ? ' has-diagnostics' : '')
              }
            >
              <WarningIcon size={12} />
              {diagnostics.counts.warnings}
            </span>
          </button>
          <span className="dsh-code-statusItem">{positionText}</span>
          <span className="dsh-code-statusItem">{STRINGS.statusSpaces}</span>
          <span className="dsh-code-statusItem">{eolText}</span>
          <span className="dsh-code-statusItem">{STRINGS.statusEncoding}</span>
          <span className="dsh-code-statusItem">{languageText}</span>
        </div>
      </footer>

      {quickOpenOpen && <QuickOpen sessionId={sessionId} onClose={() => setQuickOpenOpen(false)} />}
      {paletteOpen && <Palette commands={buildCommands()} onClose={() => setPaletteOpen(false)} />}
      {settingsOpen && (
        <SettingsDialog
          currentPlacement={currentPlacement}
          onClose={() => setSettingsOpen(false)}
          onApplyPlacement={applyPlacementNow}
        />
      )}
      <DialogHost />
    </section>
  )
}
