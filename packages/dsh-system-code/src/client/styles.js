export const CSS = `
.dsh-code-scope {
  --dsh-code-bg: var(--dsw-alias-bg-base, #ffffff);
  --dsh-code-surface: var(--dsw-alias-bg-layer-1, #f7f8fb);
  --dsh-code-surface-2: var(--dsw-alias-bg-layer-2, #ffffff);
  --dsh-code-surface-3: var(--dsw-alias-bg-layer-3, #eef1f6);
  --dsh-code-border: var(--dsw-alias-border-l2, rgba(15, 23, 42, 0.12));
  --dsh-code-border-soft: var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08));
  --dsh-code-border-strong: var(--dsw-alias-border-l3, rgba(15, 23, 42, 0.2));
  --dsh-code-text: var(--dsw-alias-label-primary, #1f2328);
  --dsh-code-text-secondary: var(--dsw-alias-label-secondary, #57606a);
  --dsh-code-text-tertiary: var(--dsw-alias-label-tertiary, #8b949e);
  --dsh-code-accent: var(--dsw-alias-brand-primary-new-colorprimary-new-color, #4d6bfe);
  --dsh-code-accent-text: #ffffff;
  --dsh-code-hover: color-mix(in srgb, var(--dsh-code-accent) 8%, transparent);
  --dsh-code-active: color-mix(in srgb, var(--dsh-code-accent) 14%, transparent);
  --dsh-code-danger: var(--dsw-alias-state-error-primary, #dc2626);
  --dsh-code-shadow: 0 18px 48px rgba(15, 23, 42, 0.22), 0 2px 8px rgba(15, 23, 42, 0.1);
  --dsh-code-font: var(--dsw-font-family, system-ui, -apple-system, 'Segoe UI', sans-serif);
  --dsh-code-mono: var(--ds-font-family-code, ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace);
  box-sizing: border-box;
  font-family: var(--dsh-code-font);
  font-size: 13px;
  color: var(--dsh-code-text);
  -webkit-font-smoothing: antialiased;
}
.dsh-code-scope *,
.dsh-code-scope *::before,
.dsh-code-scope *::after { box-sizing: inherit; }
.dsh-code-scope :focus-visible { outline: 2px solid var(--dsh-code-accent); outline-offset: 1px; }

.dsh-code-root {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--dsh-code-bg);
}
.dsh-code-shellFill {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
}

.dsh-code-topbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 40px;
  padding: 4px 8px 4px 10px;
  background: var(--dsh-code-surface);
  border-bottom: 1px solid var(--dsh-code-border-soft);
  user-select: none;
}
.dsh-code-float .dsh-code-topbar { cursor: move; }
.dsh-code-float .dsh-code-topbar button,
.dsh-code-float .dsh-code-topbar a { cursor: pointer; }
.dsh-code-brand {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 7px;
  font-weight: 650;
  letter-spacing: -0.01em;
  white-space: nowrap;
}
.dsh-code-brandMark { display: flex; align-items: center; color: var(--dsh-code-accent); }
.dsh-code-workspace {
  flex: 1 1 auto;
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
}
.dsh-code-workspaceName {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}
.dsh-code-workspacePath {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsh-code-text-tertiary);
  font-family: var(--dsh-code-mono);
  font-size: 11px;
}
.dsh-code-topbarActions {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 2px;
  margin-left: auto;
}
.dsh-code-topbarLink {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 28px;
  padding: 0 9px;
  border-radius: 6px;
  color: var(--dsh-code-text-secondary);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}
.dsh-code-topbarLink:hover { background: var(--dsh-code-hover); color: var(--dsh-code-text); }

.dsh-code-iconButton {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--dsh-code-text-secondary);
  cursor: pointer;
}
.dsh-code-iconButton:hover { background: var(--dsh-code-hover); color: var(--dsh-code-text); }
.dsh-code-iconButton[aria-pressed="true"],
.dsh-code-iconButton.is-active { background: var(--dsh-code-active); color: var(--dsh-code-accent); }
.dsh-code-iconButton:disabled { opacity: 0.45; cursor: default; }

.dsh-code-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid var(--dsh-code-border);
  border-radius: 6px;
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text);
  font: inherit;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
}
.dsh-code-button:hover { background: var(--dsh-code-hover); }
.dsh-code-button:disabled { opacity: 0.5; cursor: default; }
.dsh-code-buttonPrimary {
  background: var(--dsh-code-accent);
  border-color: var(--dsh-code-accent);
  color: var(--dsh-code-accent-text);
}
.dsh-code-buttonPrimary:hover { background: var(--dsh-code-accent); filter: brightness(0.96); }

.dsh-code-banner {
  flex: 0 0 auto;
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 8px 10px;
  background: color-mix(in srgb, var(--dsh-code-danger) 8%, var(--dsh-code-bg));
  border-bottom: 1px solid var(--dsh-code-border-soft);
}
.dsh-code-bannerContent { flex: 1 1 auto; min-width: 0; line-height: 1.45; }
.dsh-code-bannerActions { flex: 0 0 auto; display: flex; gap: 6px; }

.dsh-code-body { flex: 1 1 auto; display: flex; min-width: 0; min-height: 0; }
.dsh-code-activity {
  flex: 0 0 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 6px 0 8px;
  background: var(--dsh-code-surface);
  border-right: 1px solid var(--dsh-code-border-soft);
}
.dsh-code-activitySpacer { flex: 1 1 auto; }
.dsh-code-activityButton { width: 32px; height: 32px; }

.dsh-code-sidebar {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--dsh-code-surface);
  border-right: 1px solid var(--dsh-code-border-soft);
}
.dsh-code-sidebarHeader {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 30px;
  padding: 0 10px;
  overflow: hidden;
  color: var(--dsh-code-text-secondary);
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  white-space: nowrap;
  border-bottom: 1px solid var(--dsh-code-border-soft);
}
.dsh-code-sidebarBody { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 10px; }
.dsh-code-sidebarRoot { font-weight: 600; word-break: break-word; }
.dsh-code-sidebarPath {
  margin-top: 4px;
  color: var(--dsh-code-text-tertiary);
  font-family: var(--dsh-code-mono);
  font-size: 11px;
  line-height: 1.45;
  word-break: break-all;
}
.dsh-code-sidebarNote {
  margin: 14px 0 0;
  color: var(--dsh-code-text-tertiary);
  font-size: 12px;
  line-height: 1.5;
}

.dsh-code-resizer {
  flex: 0 0 auto;
  position: relative;
  padding: 0;
  border: 0;
  background: transparent;
  touch-action: none;
}
.dsh-code-resizer[data-orientation='vertical'] { width: 5px; cursor: col-resize; }
.dsh-code-resizer[data-orientation='horizontal'] { height: 5px; cursor: row-resize; }
.dsh-code-resizer:hover,
.dsh-code-resizer:focus-visible { background: color-mix(in srgb, var(--dsh-code-accent) 30%, transparent); }
.dsh-code-resizerOverlay { position: absolute; z-index: 3; }
.dsh-code-resizerOverlay[data-orientation='vertical'] { top: 40px; right: 0; bottom: 10px; width: 6px; }
.dsh-code-resizerOverlay[data-orientation='horizontal'] { left: 10px; right: 10px; bottom: 0; height: 6px; }

.dsh-code-editorArea {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--dsh-code-surface-2);
}
.dsh-code-tabstrip {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 10px;
  overflow-x: auto;
  white-space: nowrap;
  background: var(--dsh-code-surface);
  border-bottom: 1px solid var(--dsh-code-border-soft);
}
.dsh-code-tabstripEmpty { color: var(--dsh-code-text-tertiary); font-size: 12px; }
.dsh-code-breadcrumb {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  overflow: hidden;
  color: var(--dsh-code-text-tertiary);
  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
  border-bottom: 1px solid var(--dsh-code-border-soft);
}
.dsh-code-editorEmpty {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 0;
  padding: 24px;
  text-align: center;
  color: var(--dsh-code-text-secondary);
}
.dsh-code-editorEmptyIcon { color: var(--dsh-code-text-tertiary); }
.dsh-code-editorEmptyTitle { font-size: 15px; font-weight: 600; color: var(--dsh-code-text); }
.dsh-code-editorEmptyHint { max-width: 340px; color: var(--dsh-code-text-tertiary); line-height: 1.5; }

.dsh-code-bottomPanel {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background: var(--dsh-code-surface);
  border-top: 1px solid var(--dsh-code-border-soft);
}
.dsh-code-bottomPanelHeader {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 28px;
  padding: 0 6px 0 10px;
  border-bottom: 1px solid var(--dsh-code-border-soft);
}
.dsh-code-bottomPanelTitle {
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.05em;
  color: var(--dsh-code-text-secondary);
  text-transform: uppercase;
}
.dsh-code-bottomPanelTabs {
  display: flex;
  align-items: stretch;
  gap: 2px;
  height: 100%;
  min-width: 0;
}
.dsh-code-bottomPanelTab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 100%;
  padding: 0 8px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: var(--dsh-code-text-secondary);
  font: inherit;
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  cursor: pointer;
}
.dsh-code-bottomPanelTab:hover {
  color: var(--dsh-code-text);
  background: var(--dsh-code-hover);
}
.dsh-code-bottomPanelTab.is-active {
  color: var(--dsh-code-text);
  border-bottom-color: var(--dsh-code-accent);
}
.dsh-code-bottomPanelBadge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsh-code-accent) 16%, transparent);
  color: var(--dsh-code-text);
  font-size: 10px;
  font-weight: 650;
  letter-spacing: 0;
}
.dsh-code-bottomPanelBody {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: 12px;
  color: var(--dsh-code-text-tertiary);
  font-size: 12px;
  text-align: center;
}
.dsh-code-problems {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsh-code-text);
  text-align: left;
}
.dsh-code-problemsSummary {
  flex: 0 0 auto;
  padding: 6px 10px;
  border-bottom: 1px solid var(--dsh-code-border-soft);
  color: var(--dsh-code-text-secondary);
  font-size: 11px;
}
.dsh-code-problemList {
  flex: 1 1 auto;
  min-height: 0;
  margin: 0;
  padding: 4px 0;
  overflow: auto;
  list-style: none;
}
.dsh-code-problemItem {
  margin: 0;
}
.dsh-code-problemRow {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  padding: 5px 10px;
  border: 0;
  background: transparent;
  color: var(--dsh-code-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dsh-code-problemRow:hover {
  background: var(--dsh-code-hover);
}
.dsh-code-problemSeverity {
  display: inline-flex;
  flex: 0 0 auto;
  margin-top: 1px;
  color: var(--dsh-code-text-secondary);
}
.dsh-code-problemRow-error .dsh-code-problemSeverity {
  color: var(--dsh-code-danger);
}
.dsh-code-problemRow-warning .dsh-code-problemSeverity {
  color: var(--dsh-code-warning);
}
.dsh-code-problemContent {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dsh-code-problemMessage {
  font-size: 12px;
  line-height: 1.4;
  word-break: break-word;
}
.dsh-code-problemMeta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--dsh-code-text-tertiary);
  font-size: 11px;
  line-height: 1.35;
}
.dsh-code-problemPath {
  font-family: var(--dsh-code-mono);
}
.dsh-code-problemPosition,
.dsh-code-problemSource,
.dsh-code-problemCode {
  white-space: nowrap;
}
.dsh-code-problemSource,
.dsh-code-problemCode {
  color: var(--dsh-code-text-secondary);
}
.dsh-code-problemsEmpty {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
  padding: 18px;
  color: var(--dsh-code-text-tertiary);
  font-size: 12px;
  text-align: center;
}
.dsh-code-problemsNote {
  flex: 0 0 auto;
  padding: 5px 10px;
  border-top: 1px solid var(--dsh-code-border-soft);
  color: var(--dsh-code-text-tertiary);
  font-size: 11px;
}

.dsh-code-statusbar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 24px;
  padding: 0 10px;
  background: var(--dsh-code-surface);
  border-top: 1px solid var(--dsh-code-border-soft);
  color: var(--dsh-code-text-tertiary);
  font-size: 11px;
}
.dsh-code-statusGroup { display: flex; align-items: center; gap: 12px; min-width: 0; }
.dsh-code-statusItem { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-code-statusPath { max-width: 280px; }
.dsh-code-statusProblems {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
  padding: 0 4px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--dsh-code-text-tertiary);
  font: inherit;
  cursor: pointer;
}
.dsh-code-statusProblems:hover {
  background: var(--dsh-code-hover);
  color: var(--dsh-code-text);
}
.dsh-code-statusProblemCount {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
}
.dsh-code-statusProblemErrors.has-diagnostics {
  color: var(--dsh-code-danger);
}
.dsh-code-statusProblemWarnings.has-diagnostics {
  color: var(--dsh-code-warning);
}

.dsh-code-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 0;
  padding: 24px;
  text-align: center;
  color: var(--dsh-code-text-secondary);
}
.dsh-code-emptyTitle { font-size: 15px; font-weight: 600; color: var(--dsh-code-text); }
.dsh-code-emptyBody { max-width: 380px; line-height: 1.5; color: var(--dsh-code-text-tertiary); }

.dsh-code-launcher {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100%;
  width: 100%;
  padding: 32px;
  background: var(--dsh-code-bg);
}
.dsh-code-launcher .dsh-code-empty { padding: 0; }

.dsh-code-floatingLayer { position: fixed; inset: 0; z-index: 30; pointer-events: none; }
.dsh-code-float {
  position: fixed;
  z-index: 31;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  pointer-events: auto;
  background: var(--dsh-code-bg);
  border: 1px solid var(--dsh-code-border-strong);
  border-radius: 10px;
  box-shadow: var(--dsh-code-shadow);
}
.dsh-code-resizeGrip {
  position: absolute;
  right: 2px;
  bottom: 2px;
  z-index: 4;
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  width: 16px;
  height: 16px;
  color: var(--dsh-code-text-tertiary);
  cursor: nwse-resize;
  touch-action: none;
}
.dsh-code-minimized {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 40;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px 4px 4px;
  pointer-events: auto;
  background: var(--dsh-code-surface-2);
  border: 1px solid var(--dsh-code-border-strong);
  border-radius: 999px;
  box-shadow: var(--dsh-code-shadow);
  color: var(--dsh-code-text);
}
.dsh-code-minimizedLabel {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.dsh-code-minimizedLabel:hover { background: var(--dsh-code-hover); }

.dsh-code-drawerHost {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--dsh-code-bg);
  border-top: 1px solid var(--dsh-code-border);
}
.dsh-code-fullLayer {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  pointer-events: auto;
  background: var(--dsh-code-bg);
}

.dsh-code-modalBackdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(15, 23, 42, 0.38);
}
.dsh-code-modal {
  width: min(720px, 100%);
  max-height: min(86vh, 880px);
  padding: 18px 20px 16px;
  overflow: auto;
  background: var(--dsh-code-bg);
  border: 1px solid var(--dsh-code-border);
  border-radius: 12px;
  box-shadow: var(--dsh-code-shadow);
}
.dsh-code-modalHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}
.dsh-code-modalTitle { margin: 0; font-size: 17px; font-weight: 650; }
.dsh-code-settingsSection { padding: 12px 0; border-top: 1px solid var(--dsh-code-border-soft); }
.dsh-code-settingsSection:first-of-type { padding-top: 4px; border-top: 0; }
.dsh-code-settingsHeading { margin: 0 0 4px; font-size: 13px; font-weight: 650; }
.dsh-code-settingsHint {
  margin: 0 0 10px;
  color: var(--dsh-code-text-tertiary);
  font-size: 12px;
  line-height: 1.45;
}
.dsh-code-placementGrid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.dsh-code-placementCard {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 10px;
  text-align: left;
  border: 1px solid var(--dsh-code-border);
  border-radius: 8px;
  background: var(--dsh-code-surface-2);
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.dsh-code-placementCard:hover { background: var(--dsh-code-hover); }
.dsh-code-placementCard.is-selected { border-color: var(--dsh-code-accent); background: var(--dsh-code-active); }
.dsh-code-placementCard:has(.dsh-code-placementRadio:focus-visible) {
  outline: 2px solid var(--dsh-code-accent);
  outline-offset: 1px;
}
.dsh-code-placementRadio {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  opacity: 0;
  pointer-events: none;
}
.dsh-code-placementCardTitle { font-size: 12px; font-weight: 650; }
.dsh-code-placementDescription { color: var(--dsh-code-text-secondary); font-size: 11px; line-height: 1.4; }
.dsh-code-fieldRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 6px 0;
}
.dsh-code-fieldLabel { font-size: 12px; font-weight: 550; }
.dsh-code-fieldHint { display: block; margin-top: 2px; color: var(--dsh-code-text-tertiary); font-size: 11px; }
.dsh-code-segmented {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--dsh-code-border);
  border-radius: 7px;
  background: var(--dsh-code-surface);
}
.dsh-code-segment {
  padding: 4px 9px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dsh-code-text-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dsh-code-segment[aria-pressed="true"] {
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12);
}
.dsh-code-numberInput {
  width: 72px;
  min-height: 28px;
  padding: 0 8px;
  border: 1px solid var(--dsh-code-border);
  border-radius: 6px;
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text);
  font: inherit;
  font-size: 12px;
}
.dsh-code-checkboxRow { display: flex; align-items: center; gap: 8px; padding: 6px 0; }
.dsh-code-checkbox { accent-color: var(--dsh-code-accent); width: 15px; height: 15px; }
.dsh-code-pendingNotice {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 10px;
  padding: 10px;
  border: 1px solid color-mix(in srgb, var(--dsh-code-accent) 35%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsh-code-accent) 6%, var(--dsh-code-surface-2));
}
.dsh-code-pendingText { margin: 0; font-size: 12px; line-height: 1.45; }
.dsh-code-modalFooter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--dsh-code-border-soft);
}
.dsh-code-modalActions { display: flex; flex-wrap: wrap; gap: 8px; margin-left: auto; }
.dsh-code-volumeNote { margin: 8px 0 0; font-size: 12px; line-height: 1.5; color: var(--dsh-code-text-secondary); }
.dsh-code-shortcutList {
  margin: 8px 0 0;
  padding-left: 18px;
  color: var(--dsh-code-text-secondary);
  font-size: 12px;
  line-height: 1.6;
}

.dsh-code-toasts {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 1100;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  pointer-events: none;
}
.dsh-code-toast {
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: min(420px, calc(100vw - 32px));
  padding: 9px 10px 9px 12px;
  pointer-events: auto;
  border-radius: 8px;
  background: var(--dsw-alias-toast-bg, #1f2328);
  color: var(--dsw-alias-toast-label, #ffffff);
  font-family: var(--dsh-code-font);
  font-size: 12px;
  line-height: 1.4;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.3);
}
.dsh-code-toast--error { border-left: 3px solid var(--dsh-code-danger); }
.dsh-code-toastText { flex: 1 1 auto; }
.dsh-code-toastAction {
  padding: 2px 4px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-toast-action, #7aaaff);
  font: inherit;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.dsh-code-toastAction:hover { background: rgba(255, 255, 255, 0.12); }
.dsh-code-toastDismiss {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: 0.8;
}
.dsh-code-toastDismiss:hover { background: rgba(255, 255, 255, 0.12); opacity: 1; }

@media (max-width: 640px) {
  .dsh-code-workspacePath { display: none; }
}

@media (max-width: 560px) {
  .dsh-code-placementGrid { grid-template-columns: 1fr; }
  .dsh-code-fieldRow { align-items: flex-start; flex-direction: column; gap: 6px; }
}

@media (prefers-reduced-motion: reduce) {
  .dsh-code-scope *,
  .dsh-code-scope *::before,
  .dsh-code-scope *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}

/* ---------- Phase 2-7 workbench surfaces ---------- */
.dsh-code-scope {
  --dsh-code-success: var(--dsw-alias-state-success-primary, #1a7f37);
  --dsh-code-warning: var(--dsw-alias-state-warn-primary, #9a6700);
}
.dsh-code-srOnly {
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
.dsh-code-hiddenInput { display: none; }
.dsh-code-linkButton {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsh-code-accent);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  text-align: left;
}
.dsh-code-linkButton:hover:not(:disabled) { text-decoration: underline; }
.dsh-code-linkButton:disabled { color: var(--dsh-code-text-tertiary); cursor: default; }
.dsh-code-textInput,
.dsh-code-select {
  width: 100%;
  min-height: 28px;
  padding: 4px 8px;
  border: 1px solid var(--dsh-code-border);
  border-radius: 6px;
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text);
  font: inherit;
  font-size: 12px;
}
.dsh-code-textInput::placeholder { color: var(--dsh-code-text-tertiary); }
.dsh-code-select { min-width: 0; }
.dsh-code-badge {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--dsh-code-surface-3);
  color: var(--dsh-code-text-secondary);
  font-size: 10px;
  font-weight: 600;
  line-height: 1.5;
  white-space: nowrap;
}
.dsh-code-buttonSmall {
  min-height: 24px;
  padding: 0 8px;
  font-size: 11px;
}
.dsh-code-buttonDanger {
  background: var(--dsh-code-danger);
  border-color: var(--dsh-code-danger);
  color: #ffffff;
}
.dsh-code-buttonDanger:hover { filter: brightness(0.95); }
.dsh-code-segmentButton {
  padding: 4px 9px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dsh-code-text-secondary);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
  white-space: nowrap;
}
.dsh-code-segmentButton[aria-pressed="true"],
.dsh-code-segmentButton.dsh-code-segmentActive {
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12);
}
.dsh-code-topbarBranch {
  flex: 0 1 auto;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  max-width: 180px;
  padding: 2px 7px;
  border: 1px solid var(--dsh-code-border-soft);
  border-radius: 999px;
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text-secondary);
  font-size: 11px;
  white-space: nowrap;
}
.dsh-code-topbarBranch > span:last-child {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dsh-code-topbarChanges {
  flex: 0 1 auto;
  min-width: 0;
  padding: 2px 5px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dsh-code-text-secondary);
  font: inherit;
  font-size: 11px;
  white-space: nowrap;
  cursor: pointer;
}
.dsh-code-topbarChanges:hover { background: var(--dsh-code-hover); color: var(--dsh-code-text); }
.dsh-code-topbarActions .dsh-code-iconButton { position: relative; }
.dsh-code-iconButtonStale { color: var(--dsh-code-text); }
.dsh-code-staleDot {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--dsh-code-danger);
  box-shadow: 0 0 0 2px var(--dsh-code-surface);
}
.dsh-code-activityButton { position: relative; }
.dsh-code-activityBadge {
  position: absolute;
  top: 2px;
  right: 2px;
  min-width: 14px;
  height: 14px;
  padding: 0 3px;
  border-radius: 999px;
  background: var(--dsh-code-accent);
  color: #ffffff;
  font-size: 9px;
  font-weight: 700;
  line-height: 14px;
  text-align: center;
  pointer-events: none;
}

/* Explorer */
.dsh-code-explorer { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.dsh-code-explorerRootRow {
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 28px;
  padding: 2px 2px 2px 0;
  margin: -2px -4px 4px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: 600;
  cursor: default;
}
.dsh-code-explorerRootRow:hover { background: var(--dsh-code-hover); }
.dsh-code-explorerRootRow .dsh-code-treeIcon { flex: 0 0 18px; }
.dsh-code-explorerRootName { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-code-explorerActions { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 0; }
.dsh-code-explorerActions .dsh-code-iconButton { width: 24px; height: 24px; }
.dsh-code-tree { display: flex; flex-direction: column; min-width: 0; }
.dsh-code-treeRow {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 24px;
  padding-right: 4px;
  border-radius: 4px;
  color: var(--dsh-code-text);
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
}
.dsh-code-treeRow:hover { background: var(--dsh-code-hover); }
.dsh-code-treeRowSelected,
.dsh-code-treeRowSelected:hover { background: var(--dsh-code-active); }
.dsh-code-treeRow:focus-visible { outline-offset: -2px; }
.dsh-code-treeRowUnreadable { color: var(--dsh-code-warning); }
.dsh-code-treeChevron {
  flex: 0 0 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--dsh-code-text-tertiary);
}
.dsh-code-treeIcon {
  flex: 0 0 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--dsh-code-text-secondary);
}
.dsh-code-treeName { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.dsh-code-symlinkFlag {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  color: var(--dsh-code-warning);
  font-size: 11px;
}
.dsh-code-treeMessage {
  padding: 6px 8px;
  color: var(--dsh-code-text-tertiary);
  font-size: 11px;
  line-height: 1.4;
  white-space: normal;
}
.dsh-code-treeError { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 6px; color: var(--dsh-code-danger); }
.dsh-code-treeNotice {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  padding: 6px 8px;
  color: var(--dsh-code-warning);
  font-size: 11px;
  line-height: 1.35;
  white-space: normal;
}
.dsh-code-fileGlyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 16px;
  padding: 0 2px;
  border-radius: 3px;
  background: var(--dsh-code-surface-3);
  color: var(--dsh-code-text-secondary);
  font-family: var(--dsh-code-mono);
  font-size: 8px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
}
.dsh-code-uploadStatus {
  margin-top: 8px;
  padding: 6px 8px;
  border: 1px solid var(--dsh-code-border-soft);
  border-radius: 6px;
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text-secondary);
  font-size: 11px;
  line-height: 1.4;
}
.dsh-code-uploadTrack {
  margin-top: 4px;
  height: 4px;
  border-radius: 2px;
  overflow: hidden;
  background: var(--dsh-code-surface-3);
}
.dsh-code-uploadBar { display: block; height: 100%; background: var(--dsh-code-accent); transition: width 120ms linear; }

/* Search */
.dsh-code-searchView { display: flex; flex-direction: column; gap: 8px; min-width: 0; min-height: 100%; }
.dsh-code-searchField { display: block; }
.dsh-code-searchReplaceRow { display: flex; gap: 6px; }
.dsh-code-searchReplaceRow .dsh-code-textInput { flex: 1 1 auto; min-width: 0; }
.dsh-code-searchOptions { display: flex; flex-wrap: wrap; gap: 4px; }
.dsh-code-toggleButton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 26px;
  padding: 0 6px;
  border: 1px solid var(--dsh-code-border);
  border-radius: 5px;
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text-secondary);
  font-family: var(--dsh-code-mono);
  font-size: 11px;
  cursor: pointer;
}
.dsh-code-toggleButton:hover { background: var(--dsh-code-hover); }
.dsh-code-toggleButtonActive { background: var(--dsh-code-active); border-color: var(--dsh-code-accent); color: var(--dsh-code-accent); }
.dsh-code-searchDetails { display: flex; flex-direction: column; gap: 6px; }
.dsh-code-searchDetails .dsh-code-textInput { font-family: var(--dsh-code-mono); font-size: 11px; }
.dsh-code-searchResults { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.dsh-code-searchMessage {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  padding: 4px 2px;
  color: var(--dsh-code-text-tertiary);
  font-size: 11px;
  line-height: 1.4;
  white-space: normal;
}
.dsh-code-searchError { color: var(--dsh-code-danger); }
.dsh-code-searchNotice { color: var(--dsh-code-warning); }
.dsh-code-searchGroup {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--dsh-code-border-soft);
  border-radius: 6px;
  background: var(--dsh-code-surface-2);
}
.dsh-code-searchFile {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 6px;
  overflow: hidden;
  border-bottom: 1px solid var(--dsh-code-border-soft);
  background: var(--dsh-code-surface);
  color: var(--dsh-code-text-secondary);
  font-size: 11px;
  font-weight: 600;
}
.dsh-code-searchFileName { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-code-searchMatch {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  padding: 4px 6px;
  border: 0;
  border-bottom: 1px solid var(--dsh-code-border-soft);
  background: transparent;
  color: var(--dsh-code-text);
  font: inherit;
  font-size: 11px;
  text-align: left;
  cursor: pointer;
}
.dsh-code-searchMatch:last-child { border-bottom: 0; }
.dsh-code-searchMatch:hover { background: var(--dsh-code-hover); }
.dsh-code-searchLine {
  flex: 0 0 auto;
  min-width: 24px;
  color: var(--dsh-code-text-tertiary);
  font-family: var(--dsh-code-mono);
  text-align: right;
}
.dsh-code-searchPreview {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--dsh-code-mono);
  font-size: 11px;
}

/* Source Control */
.dsh-code-sourceControl { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.dsh-code-sidebarMessage {
  padding: 8px 2px;
  color: var(--dsh-code-text-tertiary);
  font-size: 12px;
  line-height: 1.5;
  white-space: normal;
}
.dsh-code-repoSelect { display: block; }
.dsh-code-gitLoading { color: var(--dsh-code-text-tertiary); font-size: 11px; }
.dsh-code-gitErrorMessage {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 6px;
  padding: 6px 8px;
  border: 1px solid color-mix(in srgb, var(--dsh-code-danger) 35%, transparent);
  border-radius: 6px;
  background: color-mix(in srgb, var(--dsh-code-danger) 7%, var(--dsh-code-surface-2));
  color: var(--dsh-code-danger);
  font-size: 11px;
  line-height: 1.4;
}
.dsh-code-gitErrorMessage > span { flex: 1 1 160px; min-width: 0; }
.dsh-code-gitBranchRow { display: flex; align-items: center; gap: 4px; min-width: 0; }
.dsh-code-branchButton {
  flex: 1 1 auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  height: 30px;
  padding: 0 7px;
  border: 1px solid var(--dsh-code-border-soft);
  border-radius: 6px;
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.dsh-code-branchButton:hover:not(:disabled) { background: var(--dsh-code-hover); }
.dsh-code-branchButton:disabled { opacity: 0.6; cursor: default; }
.dsh-code-branchName { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; }
.dsh-code-branchSha { color: var(--dsh-code-text-tertiary); font-family: var(--dsh-code-mono); font-size: 10px; font-weight: 500; }
.dsh-code-branchMeta { color: var(--dsh-code-text-tertiary); font-size: 11px; line-height: 1.35; overflow-wrap: anywhere; }
.dsh-code-gitNotice {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--dsh-code-warning) 10%, var(--dsh-code-surface-2));
  color: var(--dsh-code-warning);
  font-size: 11px;
  line-height: 1.4;
}
.dsh-code-gitNoticeText { color: var(--dsh-code-warning); }
.dsh-code-gitSync { display: flex; flex-wrap: wrap; gap: 4px; }
.dsh-code-syncButton {
  flex: 1 1 0;
  min-width: 56px;
  height: 26px;
  padding: 0 6px;
  border: 1px solid var(--dsh-code-border);
  border-radius: 5px;
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text-secondary);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.dsh-code-syncButton:hover:not(:disabled) { background: var(--dsh-code-hover); color: var(--dsh-code-text); }
.dsh-code-syncButton:disabled { opacity: 0.5; cursor: default; }
.dsh-code-sourceControl > .dsh-code-segments {
  display: flex;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--dsh-code-border);
  border-radius: 7px;
  background: var(--dsh-code-surface);
}
.dsh-code-sourceControl > .dsh-code-segments .dsh-code-segmentButton { flex: 1 1 0; text-align: center; }
.dsh-code-gitBulkActions { display: flex; flex-wrap: wrap; gap: 10px; padding: 2px 0; }
.dsh-code-gitGroup { min-width: 0; }
.dsh-code-gitGroupHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 0;
}
.dsh-code-gitGroupTitle {
  margin: 0;
  color: var(--dsh-code-text-secondary);
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}
.dsh-code-countBadge {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--dsh-code-surface-3);
  color: var(--dsh-code-text-secondary);
  font-size: 10px;
  line-height: 16px;
  text-align: center;
}
.dsh-code-gitRow {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  border-radius: 5px;
  padding-right: 2px;
}
.dsh-code-gitRow:hover { background: var(--dsh-code-hover); }
.dsh-code-gitFileButton {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding: 4px 3px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dsh-code-text);
  font: inherit;
  font-size: 12px;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  cursor: pointer;
}
.dsh-code-gitStatus {
  flex: 0 0 14px;
  color: var(--dsh-code-text-secondary);
  font-family: var(--dsh-code-mono);
  font-size: 11px;
  font-weight: 700;
  text-align: center;
}
.dsh-code-gitStatus-staged { color: var(--dsh-code-success); }
.dsh-code-gitStatus-conflicts { color: var(--dsh-code-danger); }
.dsh-code-gitStatus-untracked { color: var(--dsh-code-accent); }
.dsh-code-gitStatus-unstaged { color: var(--dsh-code-warning); }
.dsh-code-gitStatus-commit { color: var(--dsh-code-text-secondary); }
.dsh-code-gitPath { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.dsh-code-gitOldPath { color: var(--dsh-code-text-tertiary); }
.dsh-code-gitArrow { color: var(--dsh-code-text-tertiary); }
.dsh-code-gitRowActions { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 0; opacity: 0.55; }
.dsh-code-gitRow:hover .dsh-code-gitRowActions,
.dsh-code-gitRow:focus-within .dsh-code-gitRowActions { opacity: 1; }
.dsh-code-gitRowActions .dsh-code-iconButton { width: 22px; height: 22px; }
.dsh-code-gitActionDanger:hover:not(:disabled) { color: var(--dsh-code-danger); }
.dsh-code-commitBox { display: flex; flex-direction: column; gap: 6px; margin-top: 2px; }
.dsh-code-commitInput {
  width: 100%;
  min-height: 64px;
  padding: 6px 8px;
  resize: vertical;
  border: 1px solid var(--dsh-code-border);
  border-radius: 6px;
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text);
  font: inherit;
  font-size: 12px;
  line-height: 1.4;
}
.dsh-code-commitInput::placeholder { color: var(--dsh-code-text-tertiary); }
.dsh-code-commitButton { width: 100%; }
.dsh-code-history { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.dsh-code-historyList { display: flex; flex-direction: column; }
.dsh-code-historyItem {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 100%;
  padding: 6px 2px;
  border: 0;
  border-bottom: 1px solid var(--dsh-code-border-soft);
  background: transparent;
  color: var(--dsh-code-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dsh-code-historyItem:hover { background: var(--dsh-code-hover); }
.dsh-code-historySummary { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 600; }
.dsh-code-historyMeta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  color: var(--dsh-code-text-tertiary);
  font-size: 10px;
  line-height: 1.35;
}
.dsh-code-historySha { margin-left: auto; font-family: var(--dsh-code-mono); }
.dsh-code-historyMore { width: 100%; }

/* Editor panes, tabs and split view */
.dsh-code-pane { flex: 1 1 auto; display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; }
.dsh-code-paneBody { flex: 1 1 auto; display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; }
.dsh-code-pane > .dsh-code-tabstrip { padding: 0 4px; gap: 2px; }
.dsh-code-split .dsh-code-paneActive > .dsh-code-tabstrip { box-shadow: inset 0 2px 0 var(--dsh-code-accent); }
.dsh-code-tab {
  position: relative;
  flex: 0 0 auto;
  display: inline-flex;
  align-items: stretch;
  max-width: 220px;
  height: 28px;
  border: 1px solid transparent;
  border-bottom: 0;
  border-radius: 6px 6px 0 0;
}
.dsh-code-tabActive { background: var(--dsh-code-surface-2); border-color: var(--dsh-code-border-soft); }
.dsh-code-tabActive::after {
  content: '';
  position: absolute;
  right: 6px;
  bottom: 0;
  left: 6px;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--dsh-code-accent);
}
.dsh-code-tabMain {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  padding: 0 4px 0 7px;
  border: 0;
  background: transparent;
  color: var(--dsh-code-text-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dsh-code-tabActive .dsh-code-tabMain { color: var(--dsh-code-text); font-weight: 550; }
.dsh-code-tabIcon { flex: 0 0 auto; display: inline-flex; align-items: center; }
.dsh-code-tabName { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-code-tabDirtyDot { color: var(--dsh-code-accent); font-size: 9px; line-height: 1; }
.dsh-code-tabClose {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  margin-right: 2px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--dsh-code-text-tertiary);
  cursor: pointer;
}
.dsh-code-tabClose:hover { background: var(--dsh-code-hover); color: var(--dsh-code-text); }
.dsh-code-breadcrumbRow {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 28px;
  padding: 0 8px 0 12px;
  border-bottom: 1px solid var(--dsh-code-border-soft);
}
.dsh-code-breadcrumbRow .dsh-code-breadcrumb {
  flex: 1 1 auto;
  min-width: 0;
  height: auto;
  padding: 0;
  border-bottom: 0;
  color: var(--dsh-code-text-secondary);
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
}
.dsh-code-breadcrumbSeparator { color: var(--dsh-code-text-tertiary); }
.dsh-code-breadcrumbSegment { overflow: hidden; text-overflow: ellipsis; color: var(--dsh-code-text-tertiary); }
.dsh-code-breadcrumbLeaf { overflow: hidden; text-overflow: ellipsis; color: var(--dsh-code-text); font-weight: 550; }
.dsh-code-breadcrumbEmpty { color: var(--dsh-code-text-tertiary); }
.dsh-code-paneActions { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 2px; }
.dsh-code-paneActions .dsh-code-iconButton { width: 24px; height: 24px; }
.dsh-code-split { flex: 1 1 auto; display: flex; min-width: 0; min-height: 0; overflow: hidden; }
.dsh-code-splitVertical { flex-direction: row; }
.dsh-code-splitHorizontal { flex-direction: column; }
.dsh-code-splitPane { display: flex; flex-direction: column; min-width: 0; min-height: 0; overflow: hidden; }
.dsh-code-splitPane > .dsh-code-pane { flex: 1 1 auto; }

/* File editor, banners and Monaco overlays */
.dsh-code-fileSurface { flex: 1 1 auto; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.dsh-code-editorBanner {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 8px;
  padding: 6px 10px;
  border-bottom: 1px solid var(--dsh-code-border-soft);
  font-size: 12px;
  line-height: 1.4;
}
.dsh-code-editorBannerWarning { color: var(--dsh-code-warning); background: color-mix(in srgb, var(--dsh-code-warning) 12%, var(--dsh-code-bg)); }
.dsh-code-editorBannerInfo { color: var(--dsh-code-text-secondary); background: color-mix(in srgb, var(--dsh-code-accent) 7%, var(--dsh-code-bg)); }
.dsh-code-editorBannerError { color: var(--dsh-code-danger); background: color-mix(in srgb, var(--dsh-code-danger) 8%, var(--dsh-code-bg)); }
.dsh-code-editorBannerText { flex: 1 1 200px; min-width: 0; }
.dsh-code-editorBannerActions { flex: 0 0 auto; display: flex; flex-wrap: wrap; gap: 6px; }
.dsh-code-monacoWrap { position: relative; flex: 1 1 auto; min-width: 0; min-height: 0; overflow: hidden; }
.dsh-code-monacoHost { position: absolute; inset: 0; }
.dsh-code-editorLoading {
  flex: 1 1 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: var(--dsh-code-text-tertiary);
  font-size: 12px;
  text-align: center;
}
.dsh-code-editorLoadError {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  color: var(--dsh-code-danger);
  font-size: 12px;
  text-align: center;
}
.dsh-code-monacoWrap > .dsh-code-editorLoading,
.dsh-code-diffBody > .dsh-code-editorLoading {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: var(--dsh-code-bg);
}
.dsh-code-monacoWrap > .dsh-code-editorLoadError,
.dsh-code-diffBody > .dsh-code-editorLoadError {
  position: absolute;
  inset: 0;
  z-index: 3;
  background: var(--dsh-code-bg);
}
.dsh-code-infoState {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 0;
  padding: 24px;
  overflow: auto;
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text-secondary);
  text-align: center;
}
.dsh-code-infoStateTitle { font-size: 14px; font-weight: 600; color: var(--dsh-code-text); }
.dsh-code-infoStateBody { max-width: 420px; font-size: 12px; line-height: 1.5; color: var(--dsh-code-text-secondary); white-space: normal; }

/* Diff */
.dsh-code-diff { flex: 1 1 auto; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.dsh-code-diffToolbar {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 8px;
  border-bottom: 1px solid var(--dsh-code-border-soft);
  background: var(--dsh-code-surface);
}
.dsh-code-diffInfo { flex: 1 1 220px; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
.dsh-code-diffPath { min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 600; }
.dsh-code-diffLabels { color: var(--dsh-code-text-tertiary); font-size: 11px; white-space: nowrap; }
.dsh-code-diffCounts { display: inline-flex; align-items: center; gap: 5px; font-family: var(--dsh-code-mono); font-size: 11px; font-weight: 600; }
.dsh-code-diffAdded { color: var(--dsh-code-success); }
.dsh-code-diffRemoved { color: var(--dsh-code-danger); }
.dsh-code-diffControls { flex: 0 0 auto; display: flex; flex-wrap: wrap; align-items: center; gap: 3px; }
.dsh-code-diffControls .dsh-code-iconButton { width: 26px; height: 26px; }
.dsh-code-diffBanner {
  flex: 0 0 auto;
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 6px 10px;
  border-bottom: 1px solid var(--dsh-code-border-soft);
  color: var(--dsh-code-text-secondary);
  background: color-mix(in srgb, var(--dsh-code-accent) 5%, var(--dsh-code-bg));
  font-size: 12px;
  line-height: 1.4;
}
.dsh-code-diffBannerWarning { color: var(--dsh-code-warning); background: color-mix(in srgb, var(--dsh-code-warning) 10%, var(--dsh-code-bg)); }
.dsh-code-diffBannerError { color: var(--dsh-code-danger); background: color-mix(in srgb, var(--dsh-code-danger) 8%, var(--dsh-code-bg)); }
.dsh-code-diffBody { position: relative; flex: 1 1 auto; min-width: 0; min-height: 0; overflow: hidden; }
.dsh-code-diffHost { position: absolute; inset: 0; }
.dsh-code-diffMessage {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px;
  color: var(--dsh-code-text-secondary);
  background: var(--dsh-code-surface-2);
  text-align: center;
  overflow: auto;
}
.dsh-code-diffMessageText { max-width: 480px; }
.dsh-code-diffMessageTitle { font-size: 14px; font-weight: 600; color: var(--dsh-code-text); }
.dsh-code-diffMessageBody { margin-top: 6px; font-size: 12px; line-height: 1.5; color: var(--dsh-code-text-secondary); }
.dsh-code-diffMessageMeta { margin-top: 6px; font-family: var(--dsh-code-mono); font-size: 11px; color: var(--dsh-code-text-tertiary); }

/* Commit detail */
.dsh-code-commitView { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 16px 20px; }
.dsh-code-commitHeader { padding-bottom: 14px; border-bottom: 1px solid var(--dsh-code-border-soft); }
.dsh-code-commitSummary { margin: 0 0 8px; font-size: 17px; font-weight: 650; line-height: 1.35; }
.dsh-code-commitMeta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; color: var(--dsh-code-text-secondary); font-size: 12px; }
.dsh-code-commitSha { font-family: var(--dsh-code-mono); color: var(--dsh-code-text); }
.dsh-code-commitRefs { padding: 1px 6px; border-radius: 999px; background: var(--dsh-code-surface-3); color: var(--dsh-code-text-secondary); font-size: 10px; }
.dsh-code-commitNote { margin-top: 10px; padding: 6px 8px; border-left: 2px solid var(--dsh-code-warning); background: color-mix(in srgb, var(--dsh-code-warning) 8%, var(--dsh-code-surface)); color: var(--dsh-code-text-secondary); font-size: 12px; line-height: 1.45; }
.dsh-code-commitBody { margin: 12px 0 0; padding: 10px 12px; border: 1px solid var(--dsh-code-border-soft); border-radius: 6px; background: var(--dsh-code-surface); color: var(--dsh-code-text); font-family: var(--dsh-code-mono); font-size: 12px; line-height: 1.5; white-space: pre-wrap; overflow: auto; }
.dsh-code-commitFilesSection { margin-top: 16px; }
.dsh-code-commitFilesTitle { margin: 0 0 8px; font-size: 12px; font-weight: 650; color: var(--dsh-code-text-secondary); text-transform: uppercase; letter-spacing: 0.03em; }
.dsh-code-commitFiles { display: flex; flex-direction: column; border: 1px solid var(--dsh-code-border-soft); border-radius: 6px; overflow: hidden; background: var(--dsh-code-surface-2); }
.dsh-code-commitFileRow { display: flex; align-items: center; gap: 6px; width: 100%; padding: 6px 8px; border: 0; border-bottom: 1px solid var(--dsh-code-border-soft); background: transparent; color: var(--dsh-code-text); font: inherit; font-size: 12px; text-align: left; cursor: pointer; }
.dsh-code-commitFileRow:last-child { border-bottom: 0; }
.dsh-code-commitFileRow:hover { background: var(--dsh-code-hover); }
.dsh-code-commitFilePath { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* Previews */
.dsh-code-preview { flex: 1 1 auto; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.dsh-code-previewToolbar {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  border-bottom: 1px solid var(--dsh-code-border-soft);
  background: var(--dsh-code-surface);
}
.dsh-code-previewToolbar > .dsh-code-iconButton { margin-left: auto; width: 24px; height: 24px; }
.dsh-code-previewMeta { color: var(--dsh-code-text-tertiary); font-size: 11px; white-space: nowrap; }
.dsh-code-previewNotice { flex: 0 0 auto; padding: 6px 10px; border-bottom: 1px solid var(--dsh-code-border-soft); background: color-mix(in srgb, var(--dsh-code-warning) 9%, var(--dsh-code-bg)); color: var(--dsh-code-warning); font-size: 11px; line-height: 1.4; }
.dsh-code-previewBody { flex: 1 1 auto; min-width: 0; min-height: 0; overflow: auto; }
.dsh-code-imageBody { display: flex; align-items: stretch; justify-content: stretch; overflow: hidden; background: var(--dsh-code-surface); }
.dsh-code-imageViewport { flex: 1 1 auto; display: flex; align-items: center; justify-content: center; min-width: 0; min-height: 0; padding: 16px; overflow: auto; }
.dsh-code-imageViewportActual { align-items: flex-start; justify-content: flex-start; }
.dsh-code-previewImage { display: block; max-width: 100%; max-height: 100%; object-fit: contain; }
.dsh-code-imageViewportActual .dsh-code-previewImage { max-width: none; max-height: none; }
.dsh-code-previewPdf { background: var(--dsh-code-surface); }
.dsh-code-pdfFrame { flex: 1 1 auto; width: 100%; min-width: 0; min-height: 0; border: 0; background: #ffffff; }
.dsh-code-markdownSource {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 16px 20px;
  overflow: auto;
  color: var(--dsh-code-text);
  background: var(--dsh-code-surface-2);
  font-family: var(--dsh-code-mono);
  font-size: 12px;
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
}
.dsh-code-markdown { flex: 1 1 auto; min-width: 0; min-height: 0; padding: 18px 24px 28px; overflow: auto; color: var(--dsh-code-text); font-size: 13px; line-height: 1.65; overflow-wrap: anywhere; }
.dsh-code-markdown > :first-child { margin-top: 0; }
.dsh-code-markdown h1, .dsh-code-markdown h2, .dsh-code-markdown h3, .dsh-code-markdown h4 { margin: 1.4em 0 0.5em; line-height: 1.3; font-weight: 650; }
.dsh-code-markdown h1 { font-size: 1.6em; }
.dsh-code-markdown h2 { font-size: 1.35em; padding-bottom: 0.25em; border-bottom: 1px solid var(--dsh-code-border-soft); }
.dsh-code-markdown h3 { font-size: 1.15em; }
.dsh-code-markdown p { margin: 0.7em 0; }
.dsh-code-markdown a { color: var(--dsh-code-accent); text-decoration: none; }
.dsh-code-markdown a:hover { text-decoration: underline; }
.dsh-code-markdown code { padding: 1px 4px; border-radius: 4px; background: var(--dsh-code-surface-3); font-family: var(--dsh-code-mono); font-size: 0.92em; }
.dsh-code-markdown pre { margin: 0.9em 0; padding: 10px 12px; overflow: auto; border: 1px solid var(--dsh-code-border-soft); border-radius: 6px; background: var(--dsh-code-surface); }
.dsh-code-markdown pre code { padding: 0; background: transparent; font-size: 12px; line-height: 1.5; }
.dsh-code-markdown blockquote { margin: 0.9em 0; padding: 2px 12px; border-left: 3px solid var(--dsh-code-border-strong); color: var(--dsh-code-text-secondary); }
.dsh-code-markdown ul, .dsh-code-markdown ol { margin: 0.7em 0; padding-left: 1.6em; }
.dsh-code-markdown li { margin: 0.2em 0; }
.dsh-code-markdown table { display: block; max-width: 100%; overflow: auto; border-collapse: collapse; margin: 0.9em 0; }
.dsh-code-markdown th, .dsh-code-markdown td { padding: 5px 9px; border: 1px solid var(--dsh-code-border); }
.dsh-code-markdown img { display: block; max-width: 100%; height: auto; margin: 0.8em 0; border-radius: 4px; }
.dsh-code-md-blockedImage { display: inline-block; padding: 2px 6px; border-radius: 4px; background: var(--dsh-code-surface-3); color: var(--dsh-code-text-tertiary); font-family: var(--dsh-code-mono); font-size: 11px; }

/* Terminal */
.dsh-code-terminal { position: relative; flex: 1 1 auto; display: flex; width: 100%; min-width: 0; min-height: 0; overflow: hidden; background: var(--dsh-code-bg); }
.dsh-code-terminalHost { position: absolute; inset: 0; padding: 4px 6px; box-sizing: border-box; }
.dsh-code-terminalHost .xterm { height: 100%; }
.dsh-code-terminalOverlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px;
  background: color-mix(in srgb, var(--dsh-code-bg) 90%, transparent);
  color: var(--dsh-code-text-secondary);
  font-size: 12px;
  text-align: center;
}
.dsh-code-terminalMessage { max-width: 480px; line-height: 1.5; }
.dsh-code-terminalUnavailable {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 0;
  padding: 18px;
  color: var(--dsh-code-text-secondary);
  text-align: center;
}
.dsh-code-bottomPanelBody { align-items: stretch; justify-content: flex-start; padding: 0; color: inherit; font-size: inherit; text-align: left; }

/* Context menu */
.dsh-code-contextMenu {
  position: fixed;
  z-index: 1200;
  min-width: 180px;
  max-width: min(320px, calc(100vw - 16px));
  max-height: min(60vh, 420px);
  padding: 4px;
  overflow: auto;
  background: var(--dsh-code-surface-2);
  border: 1px solid var(--dsh-code-border);
  border-radius: 8px;
  box-shadow: var(--dsh-code-shadow);
}
.dsh-code-contextItem {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dsh-code-text);
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.dsh-code-contextItem:hover:not(:disabled),
.dsh-code-contextItem:focus-visible { background: var(--dsh-code-hover); }
.dsh-code-contextItem:disabled { opacity: 0.45; cursor: default; }
.dsh-code-contextDanger { color: var(--dsh-code-danger); }
.dsh-code-contextLabel { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-code-contextSeparator { height: 1px; margin: 4px 0; background: var(--dsh-code-border-soft); }
.dsh-code-contextShortcut { color: var(--dsh-code-text-tertiary); font-size: 11px; }

/* Quick Open and command palette */
.dsh-code-paletteBackdrop {
  position: fixed;
  inset: 0;
  z-index: 1300;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 12vh 16px 24px;
  background: rgba(15, 23, 42, 0.25);
}
.dsh-code-palette {
  display: flex;
  flex-direction: column;
  width: min(640px, 100%);
  max-height: 70vh;
  overflow: hidden;
  background: var(--dsh-code-bg);
  border: 1px solid var(--dsh-code-border);
  border-radius: 10px;
  box-shadow: var(--dsh-code-shadow);
}
.dsh-code-paletteHeader { padding: 8px 12px 0; }
.dsh-code-paletteTitle {
  color: var(--dsh-code-text-secondary);
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}
.dsh-code-paletteInput {
  width: 100%;
  padding: 10px 14px;
  border: 0;
  border-top: 1px solid var(--dsh-code-border-soft);
  border-bottom: 1px solid var(--dsh-code-border-soft);
  background: var(--dsh-code-surface-2);
  color: var(--dsh-code-text);
  font: inherit;
  font-size: 14px;
}
.dsh-code-paletteInput:focus-visible { outline: 2px solid var(--dsh-code-accent); outline-offset: -2px; }
.dsh-code-paletteInput::placeholder { color: var(--dsh-code-text-tertiary); }
.dsh-code-paletteList { flex: 1 1 auto; min-height: 0; max-height: 50vh; overflow: auto; padding: 4px; }
.dsh-code-paletteItem {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 6px 8px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dsh-code-text);
  font: inherit;
  font-size: 12px;
  text-align: left;
  cursor: pointer;
}
.dsh-code-paletteItem:hover:not(:disabled) { background: var(--dsh-code-hover); }
.dsh-code-paletteItemActive,
.dsh-code-paletteItemActive:hover:not(:disabled) { background: var(--dsh-code-active); }
.dsh-code-paletteItemDisabled { opacity: 0.45; cursor: default; }
.dsh-code-palettePath { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-code-paletteLabel { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dsh-code-paletteDetail { flex: 0 0 auto; color: var(--dsh-code-text-tertiary); font-size: 11px; }
.dsh-code-paletteMessage { display: flex; align-items: flex-start; gap: 6px; padding: 10px 12px; color: var(--dsh-code-text-tertiary); font-size: 12px; line-height: 1.45; white-space: normal; }
.dsh-code-paletteError { color: var(--dsh-code-danger); }
.dsh-code-paletteNotice { color: var(--dsh-code-warning); }
.dsh-code-paletteFooter { flex: 0 0 auto; padding: 6px 12px; border-top: 1px solid var(--dsh-code-border-soft); background: var(--dsh-code-surface); color: var(--dsh-code-text-tertiary); font-size: 11px; }

/* Dialog and toast additions */
.dsh-code-dialogBody { display: flex; flex-direction: column; gap: 10px; }
.dsh-code-dialogText { margin: 0; color: var(--dsh-code-text-secondary); font-size: 13px; line-height: 1.5; }
.dsh-code-dialogField { display: flex; flex-direction: column; gap: 5px; }
.dsh-code-dialogBody .dsh-code-modalActions { margin-left: 0; justify-content: flex-end; }
.dsh-code-toast--success { border-left: 3px solid var(--dsw-alias-state-success-primary, #1a7f37); }

@media (max-width: 760px) {
  .dsh-code-topbarBranch,
  .dsh-code-topbarChanges { display: none; }
}
`
