import * as React from 'react'
import { STRINGS } from '../strings.js'
import { closeSplitState, getSessionState, setSplitRatio } from '../session.js'
import {
  closeTab,
  closeTabs,
  copyPathAction,
  moveTabToOtherPaneAction,
  openPreviewTab,
  revealPath
} from '../documents.js'
import { previewKindForPath } from '../preview-types.js'
import { EditorPane } from './EditorPane.jsx'
import { ContextMenu } from './ContextMenu.jsx'
import { Resizer } from './Resizer.jsx'

const { useEffect, useRef, useState } = React

export function EditorArea({ sessionId, session, settings }) {
  const [tabMenu, setTabMenu] = useState(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const splitRef = useRef(null)
  const split = session.split

  useEffect(() => {
    if (!split.enabled) return undefined
    const node = splitRef.current
    if (node === null) return undefined
    const update = () => {
      const rect = node.getBoundingClientRect()
      const next = { width: Math.round(rect.width), height: Math.round(rect.height) }
      setSize((previous) => (previous.width === next.width && previous.height === next.height ? previous : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    window.addEventListener('resize', update)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [split.enabled, split.orientation])

  function onTabContextMenu(event, tab) {
    event.preventDefault()
    event.stopPropagation()
    const rect = event.currentTarget instanceof Element ? event.currentTarget.getBoundingClientRect() : null
    const x = event.clientX > 0 ? event.clientX : (rect?.left ?? 0)
    const y = event.clientY > 0 ? event.clientY : (rect?.bottom ?? 0)
    setTabMenu({ x, y, tabId: tab.id })
  }

  const menuTab = tabMenu === null ? null : (session.tabs.find((tab) => tab.id === tabMenu.tabId) ?? null)

  function menuItemsFor(tab) {
    const state = getSessionState(sessionId)
    const paneTabs = state.tabs.filter((candidate) => candidate.pane === tab.pane)
    const otherIds = paneTabs.filter((candidate) => candidate.id !== tab.id).map((candidate) => candidate.id)
    const items = []
    const add = (id, label, onSelect, options = {}) => items.push({ id, label, onSelect, ...options })
    add('close', STRINGS.closeEditorTab, () => void closeTab(sessionId, tab.id))
    add('closeOthers', STRINGS.closeOthers, () => void closeTabs(sessionId, otherIds), {
      disabled: otherIds.length === 0
    })
    add(
      'closeAll',
      STRINGS.closeAllTabs,
      () =>
        void closeTabs(
          sessionId,
          paneTabs.map((candidate) => candidate.id)
        )
    )
    if (tab.path !== undefined && tab.path !== null) {
      items.push({ separator: true })
      add('copyPath', STRINGS.copyPath, () => void copyPathAction(sessionId, tab.path, false))
      add('copyRelative', STRINGS.copyRelativePath, () => void copyPathAction(sessionId, tab.path, true))
      add('reveal', STRINGS.revealInExplorer, () => revealPath(sessionId, tab.path))
      if (previewKindForPath(tab.path) !== null) {
        add('preview', STRINGS.openPreviewAction, () => void openPreviewTab(sessionId, tab.path))
      }
    }
    items.push({ separator: true })
    add(
      state.split.enabled ? 'moveToPane' : 'openToSide',
      state.split.enabled ? STRINGS.moveToOtherPane : STRINGS.openToSide,
      () => moveTabToOtherPaneAction(sessionId, tab.id)
    )
    if (state.split.enabled) {
      items.push({ separator: true })
      add('closeSplit', STRINGS.commandCloseSplit, () => closeSplitState(sessionId))
    }
    return items
  }

  const vertical = split.orientation !== 'horizontal'
  const total = vertical ? size.width : size.height
  const minPane = total > 0 ? Math.min(vertical ? 260 : 160, Math.max(120, Math.floor(total / 2))) : 0
  const maxPrimary = total > 0 ? Math.max(minPane, total - minPane) : 0
  const primarySize = total > 0 ? Math.min(maxPrimary, Math.max(minPane, Math.round(total * split.ratio))) : null

  return (
    <div className="dsh-code-editorArea">
      {!split.enabled ? (
        <EditorPane
          sessionId={sessionId}
          session={session}
          settings={settings}
          pane="primary"
          active
          onTabContextMenu={onTabContextMenu}
        />
      ) : (
        <div
          ref={splitRef}
          className={'dsh-code-split ' + (vertical ? 'dsh-code-splitVertical' : 'dsh-code-splitHorizontal')}
        >
          <div
            className="dsh-code-splitPane"
            style={
              primarySize === null
                ? { flex: '1 1 50%' }
                : vertical
                  ? { width: primarySize + 'px', flex: '0 0 auto' }
                  : { height: primarySize + 'px', flex: '0 0 auto' }
            }
          >
            <EditorPane
              sessionId={sessionId}
              session={session}
              settings={settings}
              pane="primary"
              active={session.activePane === 'primary'}
              onTabContextMenu={onTabContextMenu}
            />
          </div>
          {primarySize !== null && (
            <Resizer
              orientation={vertical ? 'vertical' : 'horizontal'}
              value={primarySize}
              min={minPane}
              max={maxPrimary}
              label={STRINGS.resizeSplit}
              onChange={(value) => {
                if (total > 0) setSplitRatio(sessionId, value / total)
              }}
            />
          )}
          <div className="dsh-code-splitPane" style={{ flex: '1 1 0', minWidth: 0, minHeight: 0 }}>
            <EditorPane
              sessionId={sessionId}
              session={session}
              settings={settings}
              pane="secondary"
              active={session.activePane === 'secondary'}
              onTabContextMenu={onTabContextMenu}
            />
          </div>
        </div>
      )}
      {tabMenu !== null && menuTab !== null && (
        <ContextMenu
          x={tabMenu.x}
          y={tabMenu.y}
          label={STRINGS.editorTabsLabel}
          items={menuItemsFor(menuTab)}
          onClose={() => setTabMenu(null)}
        />
      )}
    </div>
  )
}
