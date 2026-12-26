import * as React from 'react'
import { createPortal } from 'react-dom'
import { STRINGS } from '../strings.js'

const { useEffect, useId, useRef, useState } = React

export function Palette({ commands, onClose }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const inputRef = useRef(null)
  const listId = useId()

  useEffect(() => {
    if (inputRef.current !== null) inputRef.current.focus()
  }, [])

  useEffect(() => {
    setSelected(0)
  }, [query])

  const needle = query.trim().toLowerCase()
  const visible =
    needle.length === 0 ? commands : commands.filter((command) => command.label.toLowerCase().includes(needle))
  const enabled = visible.filter((command) => command.enabled !== false)
  const safeSelected = enabled.length === 0 ? -1 : Math.min(selected, enabled.length - 1)
  const selectedCommand = safeSelected >= 0 ? enabled[safeSelected] : null

  function choose(command) {
    if (command.enabled === false) return
    onClose()
    command.run()
  }

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key === 'Tab') {
      event.preventDefault()
      return
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (enabled.length > 0) setSelected((current) => (current + 1) % enabled.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (enabled.length > 0) setSelected((current) => (current - 1 + enabled.length) % enabled.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (selectedCommand !== null) choose(selectedCommand)
    }
  }

  return createPortal(
    <div
      className="dsh-code-paletteBackdrop dsh-code-scope"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        className="dsh-code-palette"
        role="dialog"
        aria-modal="true"
        aria-label={STRINGS.paletteTitle}
        onKeyDown={onKeyDown}
      >
        <div className="dsh-code-paletteHeader">
          <span className="dsh-code-paletteTitle">{STRINGS.paletteTitle}</span>
        </div>
        <input
          ref={inputRef}
          className="dsh-code-paletteInput"
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label={STRINGS.paletteInputLabel}
          placeholder={STRINGS.palettePlaceholder}
          spellCheck={false}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div id={listId} className="dsh-code-paletteList" role="listbox" aria-label={STRINGS.paletteTitle}>
          {visible.length === 0 && <div className="dsh-code-paletteMessage">{STRINGS.paletteNoResults}</div>}
          {visible.map((command) => {
            const isEnabled = command.enabled !== false
            const isSelected = selectedCommand !== null && command.id === selectedCommand.id
            return (
              <button
                key={command.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                aria-disabled={!isEnabled}
                disabled={!isEnabled}
                tabIndex={-1}
                className={
                  'dsh-code-paletteItem' +
                  (isSelected ? ' dsh-code-paletteItemActive' : '') +
                  (!isEnabled ? ' dsh-code-paletteItemDisabled' : '')
                }
                onMouseDown={(event) => {
                  event.preventDefault()
                  choose(command)
                }}
                onMouseEnter={() => {
                  if (!isEnabled) return
                  const index = enabled.indexOf(command)
                  if (index !== -1) setSelected(index)
                }}
              >
                <span className="dsh-code-paletteLabel">{command.label}</span>
                {command.detail !== undefined && <span className="dsh-code-paletteDetail">{command.detail}</span>}
              </button>
            )
          })}
        </div>
        <div className="dsh-code-paletteFooter">{STRINGS.paletteHint}</div>
      </div>
    </div>,
    document.body
  )
}
