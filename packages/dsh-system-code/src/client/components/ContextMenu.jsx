import * as React from 'react'
import { createPortal } from 'react-dom'
import { STRINGS } from '../strings.js'

const { useEffect, useLayoutEffect, useRef, useState } = React

/** Keyboard-accessible menu rendered at a viewport point. */
export function ContextMenu({ x, y, items, onClose, label = STRINGS.fileActionsLabel }) {
  const menuRef = useRef(null)
  const [position, setPosition] = useState({ left: x, top: y })

  useLayoutEffect(() => {
    const node = menuRef.current
    if (node === null) return
    const width = node.offsetWidth
    const height = node.offsetHeight
    const left = Math.max(8, Math.min(x, window.innerWidth - width - 8))
    const top = Math.max(8, Math.min(y, window.innerHeight - height - 8))
    setPosition({ left, top })
  }, [x, y])

  useEffect(() => {
    const node = menuRef.current
    if (node === null) return undefined
    const first = node.querySelector('button:not([disabled])')
    if (first !== null) first.focus()
    const onPointerDown = (event) => {
      if (!node.contains(event.target)) onClose()
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key === 'Tab') {
        onClose()
        return
      }
      const buttons = Array.from(node.querySelectorAll('button:not([disabled])'))
      if (buttons.length === 0) return
      const index = buttons.indexOf(document.activeElement)
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        buttons[(index + 1) % buttons.length].focus()
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        buttons[(index - 1 + buttons.length) % buttons.length].focus()
      } else if (event.key === 'Home') {
        event.preventDefault()
        buttons[0].focus()
      } else if (event.key === 'End') {
        event.preventDefault()
        buttons[buttons.length - 1].focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    node.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      node.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  return createPortal(
    <div
      ref={menuRef}
      className="dsh-code-contextMenu dsh-code-scope"
      role="menu"
      aria-label={label}
      style={{ left: position.left + 'px', top: position.top + 'px' }}
    >
      {items.map((item, index) =>
        item.separator === true ? (
          <div key={'sep-' + index} className="dsh-code-contextSeparator" role="separator" />
        ) : (
          <button
            key={item.id ?? item.label ?? index}
            type="button"
            role="menuitem"
            className={'dsh-code-contextItem' + (item.danger === true ? ' dsh-code-contextDanger' : '')}
            disabled={item.disabled === true}
            title={item.title ?? item.label}
            onClick={() => {
              onClose()
              if (item.disabled !== true) item.onSelect?.()
            }}
          >
            <span className="dsh-code-contextLabel">{item.label}</span>
            {item.shortcut !== undefined && <span className="dsh-code-contextShortcut">{item.shortcut}</span>}
          </button>
        )
      )}
    </div>,
    document.body
  )
}
