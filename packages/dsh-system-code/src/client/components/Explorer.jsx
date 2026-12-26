import * as React from 'react'
import { API_METHODS } from '../../shared/protocol.js'
import { api } from '../api.js'
import { STRINGS, t } from '../strings.js'
import { pushErrorToast } from '../state.js'
import {
  copyPathAction,
  deleteFlow,
  downloadPath,
  newFileFlow,
  newFolderFlow,
  openFile,
  openFileToSide,
  openPreviewTab,
  renameFlow,
  uploadFileFlow
} from '../documents.js'
import { previewKindForPath } from '../preview-types.js'
import { dirName } from '../paths.js'
import { ContextMenu } from './ContextMenu.jsx'
import { FileGlyph } from './FileGlyph.jsx'
import {
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  FolderOpenIcon,
  PlusIcon,
  RefreshIcon,
  WarningIcon
} from './icons.jsx'

const { useEffect, useRef, useState } = React

function isDirectoryEntry(entry) {
  return entry.type === 'dir' || (entry.type === 'symlink' && entry.targetType === 'dir')
}

function isUsableDirectory(entry) {
  return isDirectoryEntry(entry) && entry.escaped !== true && entry.broken !== true
}

function emptyDirectoryState() {
  return { entries: [], truncated: false, loaded: false, loading: false, error: null }
}

export function Explorer({ sessionId, workspace, session }) {
  const [dirs, setDirs] = useState(() => new Map())
  const [expanded, setExpanded] = useState(() => new Set(['']))
  const [selectedPath, setSelectedPath] = useState(null)
  const [menu, setMenu] = useState(null)
  const [uploading, setUploading] = useState(null)
  const [pendingScroll, setPendingScroll] = useState(null)
  const dirsRef = useRef(dirs)
  const expandedRef = useRef(expanded)
  const requestSeq = useRef(new Map())
  const aliveRef = useRef(true)
  const treeRef = useRef(null)
  const uploadInputRef = useRef(null)
  const uploadTargetRef = useRef('')

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  function replaceDirectory(path, updater) {
    const current = dirsRef.current.get(path) ?? emptyDirectoryState()
    const nextEntry = typeof updater === 'function' ? updater(current) : updater
    if (nextEntry === current) return
    const next = new Map(dirsRef.current)
    next.set(path, nextEntry)
    dirsRef.current = next
    setDirs(next)
  }

  function replaceExpanded(updater) {
    const next = typeof updater === 'function' ? updater(expandedRef.current) : updater
    if (next === expandedRef.current) return
    expandedRef.current = next
    setExpanded(next)
  }

  async function loadDirectory(path, { force = false } = {}) {
    const known = dirsRef.current.get(path)
    if (known !== undefined && !force) {
      if (known.loading) return known
      if (known.loaded && known.error === null) return known
    }
    const sequence = (requestSeq.current.get(path) ?? 0) + 1
    requestSeq.current.set(path, sequence)
    replaceDirectory(path, (current) => ({ ...current, loading: true, error: null }))
    try {
      const value = await api.post(API_METHODS.fsList, { sessionId, path })
      if (!aliveRef.current || requestSeq.current.get(path) !== sequence) return null
      replaceDirectory(path, (current) => ({
        ...current,
        entries: value.entries,
        truncated: value.truncated === true,
        loaded: true,
        loading: false,
        error: null
      }))
      return value
    } catch (error) {
      if (!aliveRef.current || requestSeq.current.get(path) !== sequence) return null
      replaceDirectory(path, (current) => ({
        ...current,
        loading: false,
        error: error?.message ?? STRINGS.requestFailed
      }))
      return null
    }
  }

  function refreshLoadedDirectories() {
    const paths = [...dirsRef.current.keys()]
    if (paths.length === 0) paths.push('')
    for (const path of paths) void loadDirectory(path, { force: true })
  }

  useEffect(() => {
    const paths = [...dirsRef.current.keys()]
    if (paths.length === 0) paths.push('')
    for (const path of paths) void loadDirectory(path, { force: true })
    // The session id is part of the effect so a replaced session starts fresh.
  }, [sessionId, session.fsVersion])

  function expandDirectory(path) {
    replaceExpanded((current) => {
      if (current.has(path)) return current
      const next = new Set(current)
      next.add(path)
      return next
    })
    const known = dirsRef.current.get(path)
    void loadDirectory(path, { force: known?.error !== null && known?.error !== undefined })
  }

  function collapseDirectory(path) {
    replaceExpanded((current) => {
      if (!current.has(path)) return current
      const next = new Set(current)
      next.delete(path)
      return next
    })
  }

  function toggleDirectory(path) {
    if (expandedRef.current.has(path)) collapseDirectory(path)
    else expandDirectory(path)
  }

  function activateEntry(entry) {
    setSelectedPath(entry.path)
    if (entry.type === 'symlink') {
      if (entry.broken === true) {
        pushErrorToast(STRINGS.symlinkBroken)
        return
      }
      if (entry.escaped === true) {
        pushErrorToast(STRINGS.symlinkEscaped)
        return
      }
      if (entry.targetType === 'dir') {
        toggleDirectory(entry.path)
        return
      }
      void openFile(sessionId, entry.path)
      return
    }
    if (entry.type === 'dir') {
      toggleDirectory(entry.path)
      return
    }
    void openFile(sessionId, entry.path)
  }

  function openContextMenuAt(event, entry, directory) {
    event.preventDefault()
    event.stopPropagation()
    setMenu({ x: event.clientX, y: event.clientY, entry, directory })
  }

  function openContextMenuAtNode(event, entry, directory) {
    event.preventDefault()
    event.stopPropagation()
    const rect = event.currentTarget.getBoundingClientRect()
    setMenu({ x: rect.left + 18, y: rect.bottom - 4, entry, directory })
  }

  function beginUpload(directory) {
    uploadTargetRef.current = directory
    const input = uploadInputRef.current
    if (input !== null) {
      input.value = ''
      input.click()
    }
  }

  async function onUploadSelected(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) return
    setUploading({ name: file.name, percent: 0 })
    await uploadFileFlow(sessionId, uploadTargetRef.current, file, (percent) => {
      if (aliveRef.current) setUploading({ name: file.name, percent })
    })
    if (aliveRef.current) setUploading(null)
  }

  useEffect(() => {
    const reveal = session.explorerReveal
    if (reveal === null || reveal === undefined) return undefined
    const targetPath = reveal.path
    setPendingScroll(targetPath)
    if (targetPath === '' || targetPath === undefined) {
      replaceExpanded(new Set(['']))
      setSelectedPath('')
      return undefined
    }
    let cancelled = false
    async function run() {
      const segments = targetPath.split('/')
      const ancestors = []
      let prefix = ''
      for (let index = 0; index < segments.length - 1; index += 1) {
        prefix = prefix === '' ? segments[index] : prefix + '/' + segments[index]
        ancestors.push(prefix)
      }
      const nextExpanded = new Set(expandedRef.current)
      nextExpanded.add('')
      for (const ancestor of ancestors) {
        nextExpanded.add(ancestor)
        await loadDirectory(ancestor)
        if (cancelled) return
      }
      const parent = dirName(targetPath)
      await loadDirectory(parent)
      if (cancelled) return
      const entry = dirsRef.current.get(parent)?.entries?.find((candidate) => candidate.path === targetPath)
      if (entry !== undefined && isUsableDirectory(entry)) {
        nextExpanded.add(targetPath)
        await loadDirectory(targetPath)
        if (cancelled) return
      }
      replaceExpanded(nextExpanded)
      setSelectedPath(targetPath)
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [session.explorerReveal?.nonce])

  useEffect(() => {
    if (pendingScroll === null) return
    const node = treeRef.current
    if (node === null) return
    const matches = Array.from(node.querySelectorAll('[data-dsh-code-path]'))
    const match = matches.find((element) => element.dataset.dshCodePath === pendingScroll)
    if (match === undefined) return
    match.scrollIntoView({ block: 'nearest' })
    match.focus({ preventScroll: true })
    setPendingScroll(null)
  }, [pendingScroll, dirs, expanded])

  function selectedDirectory() {
    if (selectedPath === null || selectedPath === '') return ''
    const parent = dirName(selectedPath)
    const entry = dirsRef.current.get(parent)?.entries?.find((candidate) => candidate.path === selectedPath)
    if (entry !== undefined && entry.type === 'dir') return selectedPath
    return parent
  }

  const toolbarDirectory = selectedDirectory()

  function menuItemsFor(entry, _directory) {
    const items = []
    const add = (id, label, onSelect, options = {}) => {
      items.push({ id, label, onSelect, ...options })
    }
    const addSeparator = () => items.push({ separator: true })
    const copyItems = (path) => {
      add('copyPath', STRINGS.copyPath, () => void copyPathAction(sessionId, path, false))
      add('copyRelative', STRINGS.copyRelativePath, () => void copyPathAction(sessionId, path, true))
    }

    if (entry === null) {
      add('newFile', STRINGS.newFileTitle, () => void newFileFlow(sessionId, ''))
      add('newFolder', STRINGS.newFolderTitle, () => void newFolderFlow(sessionId, ''))
      add('upload', STRINGS.uploadAction, () => beginUpload(''))
      addSeparator()
      add('copyPath', STRINGS.copyPath, () => void copyPathAction(sessionId, '', false))
      return items
    }

    const symlink = entry.type === 'symlink'
    if (symlink && (entry.broken === true || entry.escaped === true)) {
      copyItems(entry.path)
      return items
    }

    if (isDirectoryEntry(entry)) {
      add('open', STRINGS.open, () => toggleDirectory(entry.path))
      if (!symlink) {
        add('newFile', STRINGS.newFileTitle, () => void newFileFlow(sessionId, entry.path))
        add('newFolder', STRINGS.newFolderTitle, () => void newFolderFlow(sessionId, entry.path))
        add('upload', STRINGS.uploadAction, () => beginUpload(entry.path))
      }
      addSeparator()
      copyItems(entry.path)
      if (!symlink) {
        addSeparator()
        add('rename', STRINGS.renameAction, () => void renameFlow(sessionId, entry.path))
        add('delete', STRINGS.deleteAction, () => void deleteFlow(sessionId, entry.path), {
          danger: true
        })
      }
      return items
    }

    add('open', STRINGS.open, () => void openFile(sessionId, entry.path))
    add('openToSide', STRINGS.openToSide, () => void openFileToSide(sessionId, entry.path))
    if (previewKindForPath(entry.path) !== null) {
      add('preview', STRINGS.openPreviewAction, () => void openPreviewTab(sessionId, entry.path))
    }
    addSeparator()
    copyItems(entry.path)
    add('download', STRINGS.downloadAction, () => downloadPath(sessionId, entry.path))
    if (!symlink) {
      addSeparator()
      add('rename', STRINGS.renameAction, () => void renameFlow(sessionId, entry.path))
      add('delete', STRINGS.deleteAction, () => void deleteFlow(sessionId, entry.path), {
        danger: true
      })
    }
    return items
  }

  function rowKeyDown(event, entry, directory) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      activateEntry(entry)
      return
    }
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      openContextMenuAtNode(event, entry, directory)
      return
    }
    const usableDirectory = isUsableDirectory(entry)
    if (event.key === 'ArrowRight' && usableDirectory && !expanded.has(entry.path)) {
      event.preventDefault()
      expandDirectory(entry.path)
    } else if (event.key === 'ArrowLeft' && usableDirectory && expanded.has(entry.path)) {
      event.preventDefault()
      collapseDirectory(entry.path)
    }
  }

  function rowTitle(entry) {
    if (entry.type === 'symlink') {
      if (entry.escaped === true) return entry.name + ' — ' + STRINGS.symlinkEscaped
      if (entry.broken === true) return entry.name + ' — ' + STRINGS.symlinkBroken
      return entry.name + ' — ' + STRINGS.symlinkMarkerLabel
    }
    return entry.name
  }

  function renderRow(entry, depth, directory) {
    const usableDirectory = isUsableDirectory(entry)
    const isOpen = usableDirectory && expanded.has(entry.path)
    const symlink = entry.type === 'symlink'
    const selected = selectedPath === entry.path
    return (
      <div
        key={entry.path}
        role="treeitem"
        aria-level={depth + 1}
        aria-selected={selected}
        aria-expanded={isDirectoryEntry(entry) ? (isOpen ? 'true' : 'false') : undefined}
        tabIndex={0}
        className={
          'dsh-code-treeRow' +
          (selected ? ' dsh-code-treeRowSelected' : '') +
          (entry.unreadable === true ? ' dsh-code-treeRowUnreadable' : '')
        }
        style={{ paddingLeft: 12 + depth * 14 + 'px' }}
        data-dsh-code-path={entry.path}
        title={rowTitle(entry)}
        onClick={() => activateEntry(entry)}
        onKeyDown={(event) => rowKeyDown(event, entry, directory)}
        onContextMenu={(event) => openContextMenuAt(event, entry, directory)}
      >
        <span className="dsh-code-treeChevron">
          {usableDirectory ? isOpen ? <ChevronDownIcon size={14} /> : <ChevronRightIcon size={14} /> : null}
        </span>
        <span className="dsh-code-treeIcon">
          {isDirectoryEntry(entry) ? (
            isOpen ? (
              <FolderOpenIcon size={15} />
            ) : (
              <FolderIcon size={15} />
            )
          ) : (
            <FileGlyph path={entry.path} />
          )}
        </span>
        <span className="dsh-code-treeName">{entry.name}</span>
        {symlink && (
          <span
            className="dsh-code-symlinkFlag"
            role="img"
            title={
              entry.escaped === true
                ? STRINGS.symlinkEscaped
                : entry.broken === true
                  ? STRINGS.symlinkBroken
                  : STRINGS.symlinkMarkerLabel
            }
            aria-label={
              entry.escaped === true
                ? STRINGS.symlinkEscaped
                : entry.broken === true
                  ? STRINGS.symlinkBroken
                  : STRINGS.symlinkMarkerLabel
            }
          >
            {entry.escaped === true || entry.broken === true ? <WarningIcon size={13} /> : '↗'}
          </span>
        )}
        {entry.unreadable === true && (
          <span
            className="dsh-code-symlinkFlag"
            role="img"
            title={STRINGS.unreadableLabel}
            aria-label={STRINGS.unreadableLabel}
          >
            <WarningIcon size={13} />
          </span>
        )}
      </div>
    )
  }

  function renderDirectory(directory, depth) {
    const data = dirs.get(directory)
    const nodes = []
    if (data !== undefined && data.error !== null && data.error !== undefined && data.entries.length === 0) {
      nodes.push(
        <div
          key={'error:' + directory}
          className="dsh-code-treeMessage dsh-code-treeError"
          role="alert"
          style={{ paddingLeft: 12 + depth * 14 + 'px' }}
        >
          <WarningIcon size={14} />
          <span>{t('explorerError', { message: data.error })}</span>
          <button
            type="button"
            className="dsh-code-linkButton"
            onClick={() => void loadDirectory(directory, { force: true })}
          >
            {STRINGS.retry}
          </button>
        </div>
      )
      return nodes
    }
    if (data === undefined || (!data.loaded && data.loading)) {
      nodes.push(
        <div
          key={'loading:' + directory}
          className="dsh-code-treeMessage"
          role="status"
          style={{ paddingLeft: 12 + depth * 14 + 'px' }}
        >
          {STRINGS.explorerLoading}
        </div>
      )
      return nodes
    }
    if (data.loaded && data.entries.length === 0 && (data.error === null || data.error === undefined)) {
      nodes.push(
        <div
          key={'empty:' + directory}
          className="dsh-code-treeMessage"
          role="status"
          style={{ paddingLeft: 12 + depth * 14 + 'px' }}
        >
          {directory === '' ? STRINGS.explorerEmpty : STRINGS.explorerFolderEmpty}
        </div>
      )
    }
    for (const entry of data.entries) {
      nodes.push(renderRow(entry, depth, directory))
      if (isUsableDirectory(entry) && expanded.has(entry.path)) {
        nodes.push(...renderDirectory(entry.path, depth + 1))
      }
    }
    if (data.error !== null && data.error !== undefined) {
      nodes.push(
        <div
          key={'error:' + directory}
          className="dsh-code-treeMessage dsh-code-treeError"
          role="alert"
          style={{ paddingLeft: 12 + depth * 14 + 'px' }}
        >
          <WarningIcon size={14} />
          <span>{t('explorerError', { message: data.error })}</span>
          <button
            type="button"
            className="dsh-code-linkButton"
            onClick={() => void loadDirectory(directory, { force: true })}
          >
            {STRINGS.retry}
          </button>
        </div>
      )
    }
    if (data.truncated === true) {
      nodes.push(
        <div
          key={'truncated:' + directory}
          className="dsh-code-treeNotice"
          role="status"
          style={{ paddingLeft: 12 + depth * 14 + 'px' }}
        >
          <WarningIcon size={14} />
          <span>{STRINGS.directoryListingTruncated}</span>
        </div>
      )
    }
    return nodes
  }

  return (
    <div className="dsh-code-explorer">
      <div
        className="dsh-code-explorerRootRow"
        title={workspace?.path}
        data-dsh-code-path=""
        onContextMenu={(event) => openContextMenuAt(event, null, '')}
        onClick={() => setSelectedPath('')}
        role="group"
        aria-label={workspace?.name}
      >
        <span className="dsh-code-treeIcon">
          <FolderOpenIcon size={15} />
        </span>
        <span className="dsh-code-explorerRootName">{workspace?.name}</span>
        <span className="dsh-code-explorerActions">
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.newFileTitle}
            aria-label={STRINGS.newFileTitle}
            onClick={(event) => {
              event.stopPropagation()
              void newFileFlow(sessionId, toolbarDirectory)
            }}
          >
            <PlusIcon size={15} />
          </button>
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.newFolderTitle}
            aria-label={STRINGS.newFolderTitle}
            onClick={(event) => {
              event.stopPropagation()
              void newFolderFlow(sessionId, toolbarDirectory)
            }}
          >
            <FolderIcon size={15} />
          </button>
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.refreshAction}
            aria-label={STRINGS.refreshAction}
            onClick={(event) => {
              event.stopPropagation()
              refreshLoadedDirectories()
            }}
          >
            <RefreshIcon size={15} />
          </button>
          <button
            type="button"
            className="dsh-code-iconButton"
            title={STRINGS.collapseAll}
            aria-label={STRINGS.collapseAll}
            onClick={(event) => {
              event.stopPropagation()
              replaceExpanded(new Set(['']))
            }}
          >
            <ChevronDownIcon size={15} />
          </button>
        </span>
      </div>
      <div className="dsh-code-tree" ref={treeRef} role="tree" aria-label={STRINGS.explorerTreeLabel}>
        {renderDirectory('', 0)}
      </div>
      {uploading !== null && (
        <div className="dsh-code-uploadStatus" role="status">
          <div className="dsh-code-uploadLabel">
            {t('uploadProgress', { name: uploading.name, percent: uploading.percent })}
          </div>
          <div
            className="dsh-code-uploadTrack"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={uploading.percent}
          >
            <span className="dsh-code-uploadBar" style={{ width: uploading.percent + '%' }} />
          </div>
        </div>
      )}
      <input
        ref={uploadInputRef}
        className="dsh-code-hiddenInput"
        type="file"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onUploadSelected}
      />
      {menu !== null && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          label={STRINGS.fileActionsLabel}
          items={menuItemsFor(menu.entry, menu.directory)}
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  )
}
