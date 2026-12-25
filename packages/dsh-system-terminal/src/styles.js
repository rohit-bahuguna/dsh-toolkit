/** Styles for the Terminal panel. Every color comes from a DSH theme token with safe fallbacks. */
export const CSS = String.raw`
.stmt-page,
.stmt-page * {
  box-sizing: border-box;
}

.stmt-page {
  display: flex;
  flex: 1;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  font-size: 14px;
  line-height: 1.5;
}

.stmt-page button {
  font-family: inherit;
}

.stmt-page button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.stmt-header {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  padding: 9px 16px;
  border-bottom: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.25)));
}

.stmt-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.stmt-glyph {
  display: inline-flex;
  flex: none;
  align-items: center;
  color: var(--dsw-alias-label-secondary);
}

.stmt-title {
  flex: none;
  font-size: 14px;
  font-weight: 600;
}

.stmt-session {
  overflow: hidden;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.stmt-actions {
  display: flex;
  flex: none;
  gap: 8px;
  margin-inline-start: auto;
}

.stmt-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border: 1px solid var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.35));
  border-radius: var(--dsw-radius-sm, 6px);
  color: inherit;
  background: var(--dsw-alias-button-elevated-fill, transparent);
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
}

@media (hover: hover) {
  .stmt-button:hover {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.stmt-buttonPrimary {
  border-color: transparent;
  color: var(--dsw-alias-label-primary-inverted, #fff);
  background: var(--dsw-alias-state-business-primary, #4d6bfe);
}

@media (hover: hover) {
  .stmt-buttonPrimary:hover {
    background: var(--dsw-alias-state-business-primary, #4d6bfe);
    filter: brightness(1.06);
  }
}

.stmt-root {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
}

.stmt-status {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.25)));
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-l2);
  font-size: 12px;
}

.stmt-status .stmt-button {
  padding: 2px 8px;
  line-height: 18px;
}

.stmt-error {
  flex: none;
  margin: 0;
  padding: 10px 12px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-l2);
  font-size: 12px;
  overflow-wrap: anywhere;
}

.stmt-screen {
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  padding: 8px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
}

.stmt-screen .xterm {
  height: 100%;
  width: 100%;
}

.stmt-screen .xterm-viewport {
  background: var(--dsw-alias-bg-base);
}

.stmt-empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  min-height: 0;
  padding: 24px;
  overflow: auto;
  text-align: center;
}

.stmt-empty .stmt-glyph {
  color: var(--dsw-alias-label-secondary);
}

.stmt-empty p {
  max-width: 44ch;
  margin: 0;
  line-height: 1.6;
}

@media (pointer: coarse) {
  .stmt-button {
    padding: 8px 12px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stmt-button {
    transition: none;
  }
}
`
