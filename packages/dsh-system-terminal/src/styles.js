/** Styles for the Terminal panel, its terminal list, and folder picker. Colors come from DSH theme tokens. */
export const CSS = String.raw`
.stmt-page,
.stmt-page *,
.stmt-modal,
.stmt-modal * {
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

.stmt-page button,
.stmt-modal button,
.stmt-modal input {
  font-family: inherit;
}

.stmt-page button:focus-visible,
.stmt-modal button:focus-visible,
.stmt-modal input:focus-visible {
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
  border-bottom: 0.5px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.25)));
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

.stmt-workspace {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.stmt-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.stmt-pane {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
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
  border-bottom: 0.5px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.25)));
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-l2);
  font-size: 12px;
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
  gap: 12px;
  min-height: 0;
  padding: 24px;
  overflow: auto;
  text-align: center;
}

.stmt-empty .stmt-glyph {
  color: var(--dsw-alias-label-secondary);
}

.stmt-empty p {
  max-width: 46ch;
  margin: 0;
  line-height: 1.6;
}

.stmt-emptyTitle {
  font-size: 15px;
  font-weight: 600;
}

.stmt-emptyActions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.stmt-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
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

.stmt-button:disabled {
  opacity: 0.5;
  cursor: default;
}

@media (hover: hover) {
  .stmt-button:not(:disabled):hover {
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.stmt-buttonPrimary {
  border-color: transparent;
  color: var(--dsw-alias-label-primary-inverted, #fff);
  background: var(--dsw-alias-state-business-primary, #4d6bfe);
}

@media (hover: hover) {
  .stmt-buttonPrimary:not(:disabled):hover {
    background: var(--dsw-alias-state-business-primary, #4d6bfe);
    filter: brightness(1.06);
  }
}

.stmt-buttonDanger {
  border-color: transparent;
  color: var(--dsw-alias-label-primary-inverted, #fff);
  background: var(--dsw-alias-state-error-primary, #c9302c);
}

@media (hover: hover) {
  .stmt-buttonDanger:not(:disabled):hover {
    background: var(--dsw-alias-state-error-primary, #c9302c);
    filter: brightness(1.06);
  }
}

.stmt-iconButton {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}

@media (hover: hover) {
  .stmt-iconButton:hover {
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
  }
}

.stmt-sidebar {
  display: flex;
  flex: none;
  flex-direction: column;
  width: 264px;
  min-height: 0;
  border-left: 0.5px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.25)));
  background: var(--dsw-alias-bg-l2);
}

.stmt-sidebarHeader {
  display: flex;
  flex: none;
  align-items: center;
  gap: 6px;
  padding: 7px 8px 7px 12px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.25)));
}

.stmt-sidebarTitle {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.stmt-sidebarCount {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.stmt-sidebarActions {
  display: inline-flex;
  gap: 2px;
  margin-inline-start: auto;
}

.stmt-terminalList {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-height: 0;
  margin: 0;
  padding: 6px;
  overflow-y: auto;
  list-style: none;
}

.stmt-terminalItem {
  display: flex;
  align-items: center;
  min-width: 0;
  border-radius: var(--dsw-radius-md, 7px);
  color: var(--dsw-alias-label-primary);
}

.stmt-terminalItem:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.stmt-terminalItemActive {
  background: var(--dsw-alias-bg-base);
  box-shadow: inset 2px 0 0 var(--dsw-alias-state-business-primary, #4d6bfe);
}

.stmt-terminalItemActive:hover {
  background: var(--dsw-alias-bg-base);
}

.stmt-terminalSelect {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 7px 4px 7px 9px;
  border: 0;
  border-radius: inherit;
  color: inherit;
  background: transparent;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}

.stmt-terminalIcon {
  display: inline-flex;
  flex: none;
  color: var(--dsw-alias-label-secondary);
}

.stmt-terminalText {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.stmt-terminalName {
  overflow: hidden;
  font-size: 13px;
  line-height: 18px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.stmt-terminalPath {
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 15px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.stmt-terminalKill {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-inline-end: 4px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  cursor: pointer;
}

.stmt-terminalKill:hover {
  color: var(--dsw-alias-state-error-primary, #c9302c);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #c9302c) 12%, transparent);
}

.stmt-modalBackdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--dsw-alias-bg-mask-1);
  backdrop-filter: blur(2px);
}

.stmt-modalBackdropNested {
  z-index: 1010;
}

.stmt-modal {
  display: flex;
  flex-direction: column;
  width: min(620px, calc(100vw - 32px));
  max-height: min(720px, calc(100dvh - 32px));
  overflow: hidden;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-xl, 16px);
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-overlay);
  box-shadow: var(--dsw-elevation-prominent);
}

.stmt-modalNarrow {
  width: min(440px, calc(100vw - 32px));
}

.stmt-modalHeader {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 14px 12px 10px 20px;
}

.stmt-modalTitle {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
}

.stmt-pathForm {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  padding: 0 20px 10px;
}

.stmt-pathInput {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm, 6px);
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  font-size: 13px;
}

.stmt-crumbs {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 1px;
  max-height: 64px;
  padding: 0 20px 8px;
  overflow: auto;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}

.stmt-crumbWrap {
  display: inline-flex;
  align-items: center;
}

.stmt-crumbSep {
  padding: 0 1px;
  color: var(--dsw-alias-label-tertiary);
}

.stmt-crumb {
  padding: 2px 4px;
  border: 0;
  border-radius: 4px;
  color: var(--dsw-alias-label-secondary);
  background: transparent;
  font-size: 12px;
  cursor: pointer;
}

.stmt-crumb:hover {
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.stmt-crumb:disabled,
.stmt-pathInput:disabled {
  opacity: 0.55;
  cursor: default;
}

.stmt-toolbar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 0 20px 10px;
}

.stmt-notice {
  flex: none;
  margin: 0 20px 8px;
  padding: 7px 10px;
  border-radius: var(--dsw-radius-sm, 6px);
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-l2);
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.stmt-noticeError {
  color: var(--dsw-alias-state-error-primary, #c9302c);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #c9302c) 10%, transparent);
}

.stmt-noticeSuccess {
  color: var(--dsw-alias-state-business-primary, #4d6bfe);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #4d6bfe) 10%, transparent);
}

.stmt-uploadStatus {
  flex: none;
  margin: 0 20px 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.stmt-nameForm {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 6px;
  padding: 4px 20px 16px;
}

.stmt-fieldLabel {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}

.stmt-fieldError {
  margin: 0;
  color: var(--dsw-alias-state-error-primary, #c9302c);
  font-size: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.stmt-dirList {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  min-height: 0;
  padding: 8px 10px;
  overflow-y: auto;
  border-top: 0.5px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.25)));
}

.stmt-dirRow {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 7px 10px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  color: inherit;
  background: transparent;
  font-size: 13px;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
}

.stmt-dirRow:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.12));
}

.stmt-dirRow:disabled {
  opacity: 0.55;
  cursor: default;
}

.stmt-dirRowFile {
  cursor: default;
}

.stmt-dirRowFile:hover {
  background: transparent;
}

.stmt-dirMeta {
  flex: none;
  margin-inline-start: auto;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  white-space: nowrap;
}

.stmt-dirIcon {
  display: inline-flex;
  flex: none;
  color: var(--dsw-alias-label-secondary);
}

.stmt-dirName {
  overflow: hidden;
  min-width: 0;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.stmt-dirStatus {
  margin: 0;
  padding: 14px 12px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}

.stmt-dirError {
  color: var(--dsw-alias-state-error-primary, #c9302c);
  overflow-wrap: anywhere;
}

.stmt-modalFooter {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 20px 16px;
  border-top: 0.5px solid var(--dsw-alias-border-l1, var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.25)));
}

.stmt-modalPath {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.stmt-modalActions {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.stmt-modalActionsEnd {
  margin-inline-start: auto;
}

.stmt-modalBody {
  flex: 1;
  min-height: 0;
  padding: 2px 20px 20px;
  overflow: auto;
  font-size: 13px;
  line-height: 1.6;
}

.stmt-modalBody p {
  margin: 0;
}

.stmt-srOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 760px) {
  .stmt-workspace {
    flex-direction: column;
  }
  .stmt-sidebar {
    width: auto;
    max-height: 36%;
    border-top: 0.5px solid var(--dsw-alias-border-l2, var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.25)));
    border-left: 0;
  }
}

@media (pointer: coarse) {
  .stmt-button {
    padding: 8px 12px;
  }
  .stmt-iconButton {
    width: 32px;
    height: 32px;
  }
  .stmt-terminalKill {
    width: 30px;
    height: 30px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stmt-button {
    transition: none;
  }
}
`
