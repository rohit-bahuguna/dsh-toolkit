import * as React from 'react'
import { createPortal } from 'react-dom'
import { STRINGS } from '../strings.js'
import { CloseIcon } from './icons.jsx'

const { useEffect, useId, useRef } = React

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

function focusableInside(container) {
  return Array.from(container.querySelectorAll(FOCUSABLE)).filter(
    (element) => element.getClientRects().length > 0 && !element.hasAttribute('hidden')
  )
}

/** Accessible modal dialog rendered into document.body with focus trapping. */
export function Modal({ title, closeLabel = STRINGS.close, onClose, children }) {
  const titleId = useId()
  const dialog = useRef(null)
  const restore = useRef(null)

  useEffect(() => {
    const node = dialog.current
    if (node === null) return undefined
    restore.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const preferred = node.querySelector('[data-autofocus="true"]')
    const first = preferred ?? focusableInside(node)[0]
    if (first !== undefined && first !== null) first.focus()
    else node.focus()
    return () => {
      const target = restore.current
      if (target !== null && target.isConnected && typeof target.focus === 'function') target.focus()
    }
  }, [])

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab') return
    const node = dialog.current
    if (node === null) return
    const focusable = focusableInside(node)
    if (focusable.length === 0) {
      event.preventDefault()
      node.focus()
      return
    }
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (event.shiftKey) {
      if (active === first || !node.contains(active)) {
        event.preventDefault()
        last.focus()
      }
    } else if (active === last || !node.contains(active)) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div
      className="dsh-code-modalBackdrop dsh-code-scope"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialog}
        className="dsh-code-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
      >
        <div className="dsh-code-modalHeader">
          <h2 id={titleId} className="dsh-code-modalTitle">
            {title}
          </h2>
          <button
            type="button"
            className="dsh-code-iconButton"
            aria-label={closeLabel}
            title={closeLabel}
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  )
}
