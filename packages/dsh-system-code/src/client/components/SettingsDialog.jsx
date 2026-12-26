import * as React from 'react'
import { VERSION } from '../../shared/protocol.js'
import { FONT_SIZE_MAX, FONT_SIZE_MIN, resetGeometry } from '../settings.js'
import { pushToast, settingsStore, useSettings } from '../state.js'
import { STRINGS, t } from '../strings.js'
import { Modal } from './Modal.jsx'

const { useEffect, useRef, useState } = React

const PLACEMENT_OPTIONS = [
  {
    value: 'dock',
    title: STRINGS.placementDockTitle,
    description: STRINGS.placementDockDescription
  },
  {
    value: 'floating',
    title: STRINGS.placementFloatingTitle,
    description: STRINGS.placementFloatingDescription
  },
  {
    value: 'drawer',
    title: STRINGS.placementDrawerTitle,
    description: STRINGS.placementDrawerDescription
  },
  {
    value: 'tab',
    title: STRINGS.placementTabTitle,
    description: STRINGS.placementTabDescription
  }
]

const PLACEMENT_TITLES = {
  dock: STRINGS.placementDockTitle,
  floating: STRINGS.placementFloatingTitle,
  drawer: STRINGS.placementDrawerTitle,
  tab: STRINGS.placementTabTitle
}

function currentViewport() {
  if (typeof window === 'undefined') return { width: 1280, height: 800 }
  return { width: window.innerWidth, height: window.innerHeight }
}

function NumberField({ label, value, min, max, onChange }) {
  const [draft, setDraft] = useState(String(value))

  useEffect(() => {
    setDraft(String(value))
  }, [value])

  const commit = () => {
    const parsed = Number(draft)
    if (!Number.isFinite(parsed)) {
      setDraft(String(value))
      return
    }
    const next = Math.min(Math.max(Math.round(parsed), min), max)
    setDraft(String(next))
    if (next !== value) onChange(next)
  }

  return (
    <input
      className="dsh-code-numberInput"
      type="number"
      min={min}
      max={max}
      step="1"
      value={draft}
      aria-label={label}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          commit()
          event.currentTarget.blur()
        } else if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          setDraft(String(value))
        }
      }}
    />
  )
}

/**
 * Settings dialog for placement, editor defaults, layout geometry and About.
 * Placement changes are written immediately; an open workbench can apply them
 * now or keep the current shell and use the new placement next time.
 */
export function SettingsDialog({ currentPlacement, onClose, onApplyPlacement }) {
  const settings = useSettings()
  const [confirmReset, setConfirmReset] = useState(false)
  const toastTimer = useRef(undefined)

  useEffect(
    () => () => {
      if (toastTimer.current !== undefined) window.clearTimeout(toastTimer.current)
    },
    []
  )

  const report = (result, { successText = STRINGS.settingSaved, immediate = false } = {}) => {
    if (!result.saved) {
      pushToast({ text: STRINGS.settingSaveFailed, tone: 'error', duration: 8000 })
      return
    }
    if (!result.changed && !immediate) return
    if (immediate) {
      if (toastTimer.current !== undefined) window.clearTimeout(toastTimer.current)
      toastTimer.current = undefined
      pushToast({ text: successText, duration: 2600 })
      return
    }
    if (toastTimer.current !== undefined) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => {
      toastTimer.current = undefined
      pushToast({ text: successText, duration: 2600 })
    }, 250)
  }

  const apply = (patch) => {
    report(settingsStore.update(patch))
  }

  const selectPlacement = (placement) => {
    report(settingsStore.update({ placement }))
  }

  const pending = settings.placement !== currentPlacement

  const later = () => {
    onClose()
    pushToast({ text: STRINGS.placementLaterToast, duration: 3000 })
  }

  const applyNow = () => {
    if (onApplyPlacement === undefined) return
    const result = onApplyPlacement()
    if (result !== null && typeof result === 'object' && typeof result.then === 'function') {
      void result.then((applied) => {
        if (applied === true) onClose()
      })
      return
    }
    if (result === true) onClose()
  }

  const resetDefaults = () => {
    const result = settingsStore.reset()
    setConfirmReset(false)
    report(result, { successText: STRINGS.resetDoneToast, immediate: true })
  }

  return (
    <Modal title={STRINGS.settingsTitle} closeLabel={STRINGS.closeSettings} onClose={onClose}>
      {confirmReset ? (
        <div className="dsh-code-settingsSection">
          <h3 className="dsh-code-settingsHeading">{STRINGS.resetConfirmTitle}</h3>
          <p className="dsh-code-settingsHint">{STRINGS.resetConfirmBody}</p>
          <div className="dsh-code-modalActions">
            <button type="button" className="dsh-code-button" onClick={() => setConfirmReset(false)}>
              {STRINGS.cancel}
            </button>
            <button type="button" className="dsh-code-button dsh-code-buttonPrimary" onClick={resetDefaults}>
              {STRINGS.resetConfirmAction}
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className="dsh-code-settingsSection">
            <h3 className="dsh-code-settingsHeading">{STRINGS.placementSection}</h3>
            <p className="dsh-code-settingsHint">{STRINGS.placementDescription}</p>
            <div className="dsh-code-placementGrid" role="radiogroup" aria-label={STRINGS.placementSection}>
              {PLACEMENT_OPTIONS.map((option) => {
                const selected = settings.placement === option.value
                return (
                  <label key={option.value} className={'dsh-code-placementCard' + (selected ? ' is-selected' : '')}>
                    <input
                      className="dsh-code-placementRadio"
                      type="radio"
                      name="dsh-code-placement"
                      value={option.value}
                      checked={selected}
                      onChange={() => selectPlacement(option.value)}
                    />
                    <span className="dsh-code-placementCardTitle">{option.title}</span>
                    <span className="dsh-code-placementDescription">{option.description}</span>
                  </label>
                )
              })}
            </div>
            <p className="dsh-code-settingsHint">{STRINGS.placementDefaultHint}</p>
            {pending && (
              <div className="dsh-code-pendingNotice" role="status">
                <p className="dsh-code-pendingText">
                  {t('placementPending', { placement: PLACEMENT_TITLES[settings.placement] })}
                </p>
                <div className="dsh-code-modalActions">
                  <button type="button" className="dsh-code-button" onClick={later}>
                    {STRINGS.later}
                  </button>
                  <button type="button" className="dsh-code-button dsh-code-buttonPrimary" onClick={applyNow}>
                    {STRINGS.applyNow}
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="dsh-code-settingsSection">
            <h3 className="dsh-code-settingsHeading">{STRINGS.editorSection}</h3>
            <div className="dsh-code-fieldRow">
              <div>
                <span className="dsh-code-fieldLabel">{STRINGS.fontSizeLabel}</span>
                <span className="dsh-code-fieldHint">
                  {t('fontSizeHint', { min: FONT_SIZE_MIN, max: FONT_SIZE_MAX })}
                </span>
              </div>
              <NumberField
                label={STRINGS.fontSizeLabel}
                value={settings.fontSize}
                min={FONT_SIZE_MIN}
                max={FONT_SIZE_MAX}
                onChange={(fontSize) => apply({ fontSize })}
              />
            </div>
            <div className="dsh-code-fieldRow">
              <span className="dsh-code-fieldLabel">{STRINGS.wordWrapLabel}</span>
              <div className="dsh-code-segmented" role="group" aria-label={STRINGS.wordWrapLabel}>
                <button
                  type="button"
                  className="dsh-code-segment"
                  aria-pressed={settings.wordWrap === 'off'}
                  onClick={() => apply({ wordWrap: 'off' })}
                >
                  {STRINGS.off}
                </button>
                <button
                  type="button"
                  className="dsh-code-segment"
                  aria-pressed={settings.wordWrap === 'on'}
                  onClick={() => apply({ wordWrap: 'on' })}
                >
                  {STRINGS.on}
                </button>
              </div>
            </div>
            <div className="dsh-code-fieldRow">
              <span className="dsh-code-fieldLabel">{STRINGS.diffStyleLabel}</span>
              <div className="dsh-code-segmented" role="group" aria-label={STRINGS.diffStyleLabel}>
                {[
                  ['auto', STRINGS.diffAuto],
                  ['inline', STRINGS.diffInline],
                  ['split', STRINGS.diffSideBySide]
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className="dsh-code-segment"
                    aria-pressed={settings.diffStyle === value}
                    onClick={() => apply({ diffStyle: value })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <label className="dsh-code-checkboxRow">
              <input
                className="dsh-code-checkbox"
                type="checkbox"
                checked={settings.autoRefresh}
                onChange={(event) => apply({ autoRefresh: event.target.checked })}
              />
              <span className="dsh-code-fieldLabel">{STRINGS.autoRefreshLabel}</span>
            </label>
          </section>

          <section className="dsh-code-settingsSection">
            <h3 className="dsh-code-settingsHeading">{STRINGS.layoutSection}</h3>
            <label className="dsh-code-checkboxRow">
              <input
                className="dsh-code-checkbox"
                type="checkbox"
                checked={settings.sidebarVisible}
                onChange={(event) => apply({ sidebarVisible: event.target.checked })}
              />
              <span className="dsh-code-fieldLabel">{STRINGS.showSidebarLabel}</span>
            </label>
            <div className="dsh-code-modalActions">
              <button
                type="button"
                className="dsh-code-button"
                onClick={() => {
                  const result = settingsStore.update(resetGeometry(settings, currentViewport()))
                  report(result, { successText: STRINGS.resetGeometryToast, immediate: true })
                }}
              >
                {STRINGS.resetGeometry}
              </button>
              <button type="button" className="dsh-code-button" onClick={() => setConfirmReset(true)}>
                {STRINGS.resetDefaults}
              </button>
            </div>
          </section>

          <section className="dsh-code-settingsSection">
            <h3 className="dsh-code-settingsHeading">{STRINGS.aboutSection}</h3>
            <p className="dsh-code-settingsHint">{t('aboutVersion', { version: VERSION })}</p>
            <p className="dsh-code-volumeNote">{STRINGS.aboutNotes}</p>
            <h4 className="dsh-code-settingsHeading">{STRINGS.shortcutsTitle}</h4>
            <ul className="dsh-code-shortcutList">
              <li>{STRINGS.shortcutQuickOpen}</li>
              <li>{STRINGS.shortcutCommandPalette}</li>
              <li>{STRINGS.shortcutSave}</li>
              <li>{STRINGS.shortcutFind}</li>
              <li>{STRINGS.shortcutGoToLine}</li>
              <li>{STRINGS.shortcutFormatDocument}</li>
              <li>{STRINGS.shortcutNextProblem}</li>
              <li>{STRINGS.shortcutPreviousProblem}</li>
              <li>{STRINGS.shortcutNextChange}</li>
              <li>{STRINGS.shortcutPreviousChange}</li>
              <li>{STRINGS.shortcutToggleSidebar}</li>
              <li>{STRINGS.shortcutToggleBottomPanel}</li>
              <li>{STRINGS.shortcutSourceControl}</li>
              <li>{STRINGS.shortcutCloseDialog}</li>
            </ul>
            <p className="dsh-code-volumeNote">{STRINGS.terminalUnavailableNote}</p>
            <p className="dsh-code-volumeNote">{STRINGS.securityNote}</p>
          </section>

          <div className="dsh-code-modalFooter">
            <div className="dsh-code-modalActions">
              <button type="button" className="dsh-code-button" onClick={onClose}>
                {STRINGS.close}
              </button>
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}
