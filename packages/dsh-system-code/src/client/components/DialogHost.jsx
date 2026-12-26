import * as React from 'react'
import { answerDialog, useDialogRequest } from '../dialogs.js'
import { STRINGS } from '../strings.js'
import { Modal } from './Modal.jsx'

const { useEffect, useRef, useState } = React

function DialogBody({ config }) {
  const [value, setValue] = useState(config.input?.initialValue ?? '')
  const inputRef = useRef(null)
  const trimmed = value.trim()
  const canConfirm = config.input === undefined || config.input.required !== true || trimmed.length > 0

  useEffect(() => {
    if (inputRef.current !== null) inputRef.current.focus()
  }, [])

  const choose = (choice) => {
    if (choice.value === 'confirm' && config.input !== undefined) {
      if (!canConfirm) return
      answerDialog(trimmed)
      return
    }
    answerDialog(choice.value)
  }

  return (
    <div className="dsh-code-dialogBody">
      {config.body !== undefined && <p className="dsh-code-dialogText">{config.body}</p>}
      {config.input !== undefined && (
        <label className="dsh-code-dialogField">
          <span className="dsh-code-fieldLabel">{config.input.label}</span>
          <input
            ref={inputRef}
            className="dsh-code-textInput"
            type="text"
            data-autofocus="true"
            value={value}
            placeholder={config.input.placeholder}
            aria-label={config.input.label}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                const confirmChoice = config.choices.find((choice) => choice.value === 'confirm')
                if (confirmChoice !== undefined) choose(confirmChoice)
              }
            }}
          />
        </label>
      )}
      <div className="dsh-code-modalActions">
        {config.choices.map((choice) => (
          <button
            key={String(choice.value)}
            type="button"
            className={
              'dsh-code-button' +
              (choice.tone === 'primary' ? ' dsh-code-buttonPrimary' : '') +
              (choice.tone === 'danger' ? ' dsh-code-buttonDanger' : '')
            }
            disabled={choice.value === 'confirm' && !canConfirm}
            onClick={() => choose(choice)}
          >
            {choice.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Host that renders queued confirm/prompt/choice dialogs through the shared modal. */
export function DialogHost() {
  const dialog = useDialogRequest()
  if (dialog === null) return null
  return (
    <Modal title={dialog.title} closeLabel={STRINGS.cancel} onClose={() => answerDialog(dialog.closeValue ?? null)}>
      <DialogBody key={dialog.id} config={dialog} />
    </Modal>
  )
}
