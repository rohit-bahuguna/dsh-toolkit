import * as React from 'react'
import { toastStore, useToasts } from '../state.js'
import { STRINGS } from '../strings.js'
import { CloseIcon } from './icons.jsx'

// The classic JSX transform references React.createElement directly.
const _jsx = React.createElement

/** Bottom-right transient notifications with optional retry actions. */
export function Toasts() {
  const toasts = useToasts()
  if (toasts.length === 0) return null
  return (
    <div
      className="dsh-code-toasts dsh-code-scope"
      role="region"
      aria-label={STRINGS.notificationsLabel}
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={'dsh-code-toast' + (toast.tone === 'error' ? ' dsh-code-toast--error' : '')}
          role={toast.tone === 'error' ? 'alert' : 'status'}
        >
          <span className="dsh-code-toastText">{toast.text}</span>
          {toast.action !== null && (
            <button
              type="button"
              className="dsh-code-toastAction"
              onClick={() => {
                toastStore.dismiss(toast.id)
                toast.action.run()
              }}
            >
              {toast.action.label}
            </button>
          )}
          <button
            type="button"
            className="dsh-code-toastDismiss"
            aria-label={STRINGS.dismissNotification}
            title={STRINGS.dismissNotification}
            onClick={() => toastStore.dismiss(toast.id)}
          >
            <CloseIcon size={12} />
          </button>
        </div>
      ))}
    </div>
  )
}
