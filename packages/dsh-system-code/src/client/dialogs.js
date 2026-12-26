import { useSyncExternalStore } from 'react'
import { STRINGS } from './strings.js'

let sequence = 0
let current = null
const queue = []
const listeners = new Set()

function emit() {
  for (const listener of listeners) listener()
}

function advance() {
  current = queue.shift() ?? null
  emit()
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function pendingDialog() {
  return current
}

export function useDialogRequest() {
  return useSyncExternalStore(subscribe, pendingDialog, pendingDialog)
}

/**
 * Queue one dialog. The returned promise resolves only when the user chooses
 * an action, closes the dialog, or presses Escape.
 */
export function requestDialog(config) {
  return new Promise((resolve) => {
    sequence += 1
    queue.push({ ...config, id: sequence, resolve })
    if (current === null) advance()
  })
}

/** Resolve the current dialog with an action value and show the next queued one. */
export function answerDialog(value) {
  const settled = current
  if (settled === null) return
  current = null
  settled.resolve(value)
  advance()
}

export function confirmDialog({ title, body, confirmLabel, cancelLabel, tone = 'primary' }) {
  return requestDialog({
    title,
    body,
    closeValue: false,
    choices: [
      { value: true, label: confirmLabel, tone },
      { value: false, label: cancelLabel ?? STRINGS.cancel, tone: 'secondary' }
    ]
  }).then((value) => value === true)
}

export function promptDialog({ title, body, label, initialValue = '', placeholder = '', confirmLabel }) {
  return requestDialog({
    title,
    body,
    input: {
      label,
      initialValue,
      placeholder,
      required: true
    },
    closeValue: null,
    choices: [
      { value: 'confirm', label: confirmLabel, tone: 'primary' },
      { value: null, label: STRINGS.cancel, tone: 'secondary' }
    ]
  }).then((value) => (typeof value === 'string' ? value : null))
}

export function choiceDialog({ title, body, choices, closeValue = null }) {
  return requestDialog({ title, body, choices, closeValue })
}
