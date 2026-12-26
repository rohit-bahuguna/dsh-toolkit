import * as React from 'react'
import { beginPointerDrag } from './drag.js'

const { useEffect, useRef } = React

function clamp(value, minimum, maximum) {
  return Math.min(Math.max(value, minimum), maximum)
}

/**
 * Pointer-draggable and keyboard-accessible resize separator.
 * onChange(nextValue, { persist }) is called during a drag with persist=false
 * and once on release with persist=true.
 */
export function Resizer({
  orientation = 'vertical',
  value,
  min,
  max,
  direction = 1,
  step = 8,
  label,
  className = '',
  style,
  onChange
}) {
  const ref = useRef(null)
  const dragCleanup = useRef(null)
  const current = clamp(Number.isFinite(value) ? value : min, min, max)

  useEffect(() => () => dragCleanup.current?.(), [])

  const commitKeyboard = (next, event) => {
    event.preventDefault()
    event.stopPropagation()
    onChangeSafe(next, true)
  }

  const onChangeSafe = (next, persist) => {
    const bounded = clamp(next, min, max)
    if (onChange !== undefined) onChange(bounded, { persist })
  }

  const onPointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return
    event.preventDefault()
    const node = ref.current
    if (node !== null) node.focus()
    const start = orientation === 'vertical' ? event.clientX : event.clientY
    const startValue = current
    let latest = startValue
    dragCleanup.current?.()
    dragCleanup.current = beginPointerDrag(event, {
      onMove(moveEvent) {
        const coordinate = orientation === 'vertical' ? moveEvent.clientX : moveEvent.clientY
        latest = clamp(startValue + direction * (coordinate - start), min, max)
        if (onChange !== undefined) onChange(latest, { persist: false })
      },
      onEnd() {
        dragCleanup.current = null
        if (onChange !== undefined) onChange(latest, { persist: true })
      }
    })
  }

  const onKeyDown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (orientation === 'vertical') {
      if (event.key === 'ArrowRight') return commitKeyboard(current + direction * step, event)
      if (event.key === 'ArrowLeft') return commitKeyboard(current - direction * step, event)
    } else {
      if (event.key === 'ArrowDown') return commitKeyboard(current + direction * step, event)
      if (event.key === 'ArrowUp') return commitKeyboard(current - direction * step, event)
    }
    if (event.key === 'Home') return commitKeyboard(min, event)
    if (event.key === 'End') return commitKeyboard(max, event)
  }

  const classes = className.split(/\s+/).filter(Boolean)
  const combinedClass = classes.includes('dsh-code-resizer') ? className : ['dsh-code-resizer', ...classes].join(' ')

  return (
    <div
      ref={ref}
      className={combinedClass}
      style={style}
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={orientation}
      aria-valuemin={Math.round(min)}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(current)}
      data-orientation={orientation}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    />
  )
}
