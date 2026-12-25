/** Styles for the Files panel and its dialogs. Every color comes from a DSH theme token. */
export const CSS = String.raw`
.dsfm-page,
.dsfm-page *,
.dsfm-modal,
.dsfm-modal *,
.dsfm-toast,
.dsfm-toast * {
  box-sizing: border-box;
}

.dsfm-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  font-size: 14px;
  line-height: 1.6;
}

.dsfm-page button,
.dsfm-page input,
.dsfm-modal button,
.dsfm-modal input,
.dsfm-modal textarea {
  font-family: inherit;
}

.dsfm-page button:focus-visible,
.dsfm-page input:focus-visible,
.dsfm-page a:focus-visible,
.dsfm-modal button:focus-visible,
.dsfm-modal input:focus-visible,
.dsfm-modal textarea:focus-visible,
.dsfm-toast:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid
    var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}

.dsfm-srOnly {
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

/* Header */
.dsfm-header {
  flex: none;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
}

.dsfm-headerInner {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 28px clamp(20px, 4vw, 48px) 14px;
}

[data-platform='darwin'] .dsfm-headerInner {
  padding-top: calc(28px + var(--dsh-frame-top-clearance, 0px));
}

.dsfm-titleRow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.dsfm-titleGroup {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 10px;
  min-width: 0;
}

.dsfm-title {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
  line-height: 28px;
}

.dsfm-scopeBadge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
  cursor: help;
}

.dsfm-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.dsfm-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 30px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
}

.dsfm-button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsfm-button:disabled {
  opacity: 0.45;
  cursor: default;
}

.dsfm-buttonSmall {
  height: 26px;
  padding: 0 8px;
  border-radius: var(--dsw-radius-sm, 6px);
  font-size: 12px;
  line-height: 18px;
}

.dsfm-buttonPrimary {
  border-color: transparent;
  background: var(--dsw-alias-button-info-fill);
  color: var(--dsw-alias-label-on-color);
}

.dsfm-buttonPrimary:hover:not(:disabled) {
  background: var(--dsw-alias-button-info-hover);
}

.dsfm-buttonDanger {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);
  color: var(--dsw-alias-state-error-primary);
}

.dsfm-buttonDanger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
}

.dsfm-buttonDangerFilled {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-state-error-primary);
}

.dsfm-buttonDangerFilled:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 18%, var(--dsw-alias-bg-base));
}

.dsfm-iconButton {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.dsfm-iconButton:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsfm-iconButton:disabled {
  opacity: 0.35;
  cursor: default;
}

.dsfm-iconButtons {
  display: flex;
  flex: none;
  align-items: center;
  gap: 2px;
}

/* Path row */
.dsfm-pathRow {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  margin-top: 14px;
}

.dsfm-crumbs {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 1px;
  min-width: 0;
  padding: 2px 0;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}

.dsfm-crumbs::-webkit-scrollbar {
  display: none;
}

.dsfm-crumb {
  max-width: 220px;
  padding: 2px 6px;
  overflow: hidden;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 22px;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
}

.dsfm-crumb:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsfm-crumbCurrent {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}

.dsfm-crumbSep {
  display: inline-flex;
  flex: none;
  align-items: center;
  color: var(--dsw-alias-label-tertiary);
}

.dsfm-pathEdit {
  flex: none;
}

/* Filter row */
.dsfm-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

.dsfm-search {
  display: flex;
  flex: 1 1 220px;
  align-items: center;
  gap: 8px;
  max-width: 360px;
  height: 32px;
  min-width: 0;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-tertiary);
}

.dsfm-search input {
  flex: 1;
  min-width: 0;
  height: 100%;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
}

.dsfm-search input::placeholder {
  color: var(--dsw-alias-label-tertiary);
}

.dsfm-check {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
}

.dsfm-check input {
  accent-color: var(--dsw-alias-state-business-primary);
}

.dsfm-uploadStatus {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsfm-count {
  margin-left: auto;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
}

/* Content and table */
.dsfm-content {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.dsfm-contentInner {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 16px clamp(20px, 4vw, 48px) 48px;
}

.dsfm-banner {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 12px;
  padding: 10px 12px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
}

.dsfm-bannerError {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
  color: var(--dsw-alias-label-primary);
}

.dsfm-bannerSuccess {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 10%, transparent);
}

.dsfm-bannerInfo {
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent);
}

.dsfm-bannerIcon {
  flex: none;
  margin-top: 2px;
}

.dsfm-bannerText {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}

.dsfm-bannerActions {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 6px;
}

.dsfm-bannerSticky {
  position: sticky;
  top: 0;
  z-index: 3;
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, var(--dsw-alias-bg-overlay));
}

.dsfm-tableWrap {
  overflow: hidden;
  overflow: clip;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-1);
}

.dsfm-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.dsfm-table th {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 10px 12px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  text-align: left;
}

.dsfm-table td {
  padding: 7px 12px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 22px;
  vertical-align: middle;
}

.dsfm-table tbody tr:last-child td {
  border-bottom: 0;
}

.dsfm-table tbody tr:hover td {
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsfm-colSize {
  width: 96px;
}

.dsfm-colModified {
  width: 174px;
}

.dsfm-colActions {
  width: 180px;
  text-align: right;
}

.dsfm-cellSize,
.dsfm-cellModified {
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.dsfm-cellActions {
  text-align: right;
  white-space: nowrap;
}

.dsfm-rowActions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
}

.dsfm-rowButton {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  text-decoration: none;
  cursor: pointer;
}

.dsfm-rowButton:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsfm-rowButtonDanger:hover {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
  color: var(--dsw-alias-state-error-primary);
}

.dsfm-nameCell {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.dsfm-nameButton,
.dsfm-nameStatic {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  padding: 2px 4px;
  margin: -2px -4px;
  border: 0;
  border-radius: var(--dsw-radius-sm, 6px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 22px;
  text-align: left;
}

.dsfm-nameButton {
  cursor: pointer;
}

.dsfm-nameButton:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsfm-nameStatic {
  color: var(--dsw-alias-label-secondary);
}

.dsfm-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsfm-glyphFolder {
  flex: none;
  color: var(--dsw-alias-state-business-primary);
}

.dsfm-glyphFile {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
}

.dsfm-linkGlyph {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
}

.dsfm-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 64px 24px;
  color: var(--dsw-alias-label-secondary);
  text-align: center;
}

.dsfm-emptyGlyph {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  margin-bottom: 4px;
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-tertiary);
}

.dsfm-emptyTitle {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 15px;
  font-weight: 500;
  line-height: 24px;
}

.dsfm-emptyBody {
  max-width: 440px;
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 13px;
  line-height: 20px;
}

.dsfm-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 220px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 13px;
}

.dsfm-spinner {
  display: inline-block;
  flex: none;
  width: 16px;
  height: 16px;
  border: 2px solid var(--dsw-alias-border-l3);
  border-top-color: var(--dsw-alias-state-business-primary);
  border-radius: 50%;
  animation: dsfm-spin 0.8s linear infinite;
}

.dsfm-inlineSpinner {
  width: 12px;
  height: 12px;
  border-width: 1.5px;
}

@keyframes dsfm-spin {
  to { transform: rotate(360deg); }
}

/* Footer */
.dsfm-footer {
  flex: none;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.dsfm-footerInner {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 8px clamp(20px, 4vw, 48px);
}

/* Dialogs */
.dsfm-modalBackdrop {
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

.dsfm-modal {
  display: flex;
  flex-direction: column;
  width: min(560px, calc(100vw - 32px));
  max-height: min(760px, calc(100dvh - 32px));
  overflow: hidden;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-xl, 16px);
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent);
  outline: none;
}

.dsfm-modalWide {
  width: min(920px, calc(100vw - 32px));
}

.dsfm-modalPreview {
  width: min(980px, calc(100vw - 32px));
  height: min(760px, calc(100dvh - 32px));
  max-height: min(760px, calc(100dvh - 32px));
}

.dsfm-modalPreview .dsfm-modalHeader {
  align-items: center;
  padding: 6px 16px 2px;
}

.dsfm-modalPreview .dsfm-modalTitle {
  font-size: 14px;
  line-height: 20px;
}

.dsfm-modalPreview .dsfm-closeButton {
  margin: 0 -4px 0 0;
}

.dsfm-modalPreview .dsfm-modalBody {
  gap: 6px;
  padding: 0 16px 10px;
  overflow: hidden;
}

.dsfm-modalHeader {
  display: flex;
  flex: none;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 20px 12px;
}

.dsfm-modalTitle {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 16px;
  font-weight: 500;
  line-height: 24px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsfm-modalBody {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 14px;
  min-height: 0;
  padding: 0 20px 18px;
  overflow: auto;
}

.dsfm-modalFooter {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 20px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
}

.dsfm-modalFooter .dsfm-button {
  height: 32px;
}

.dsfm-modalBody > .dsfm-banner {
  margin-bottom: 0;
}

.dsfm-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.dsfm-fieldLabel {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.dsfm-fieldError {
  margin: 2px 0 0;
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}

.dsfm-input {
  width: 100%;
  height: 36px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md, 8px);
  outline: none;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
}

.dsfm-input:focus {
  border-color: var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent);
}

.dsfm-input[aria-invalid='true'] {
  border-color: var(--dsw-alias-state-error-primary);
}

.dsfm-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 18px;
}

.dsfm-metaItem {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.dsfm-metaItemFull {
  grid-column: 1 / -1;
}

.dsfm-metaLabel {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.dsfm-metaValue {
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  overflow-wrap: anywhere;
}

.dsfm-metaValue code {
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 11.5px;
  white-space: pre-wrap;
}

.dsfm-previewMeta {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 12px;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
}

.dsfm-previewMetaItem {
  display: flex;
  flex: none;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
  white-space: nowrap;
}

.dsfm-previewMetaPath {
  flex: 1 1 220px;
}

.dsfm-previewMetaFull {
  flex: 1 1 100%;
}

.dsfm-previewMetaLabel {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
}

.dsfm-previewMetaItem code {
  min-width: 0;
  overflow: hidden;
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsfm-textView,
.dsfm-editor {
  width: 100%;
  margin: 0;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
  line-height: 19px;
  tab-size: 2;
}

.dsfm-textView {
  max-height: 52vh;
  padding: 12px;
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.dsfm-editor {
  flex: 1;
  height: 46vh;
  min-height: 240px;
  max-height: 520px;
  padding: 12px;
  resize: vertical;
  outline: none;
}

.dsfm-editor:focus {
  border-color: var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent);
}

.dsfm-editBar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.dsfm-media {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 140px;
  max-height: 52vh;
  padding: 12px;
  overflow: hidden;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-base);
}

.dsfm-media img,
.dsfm-media video {
  display: block;
  max-width: 100%;
  max-height: 48vh;
  object-fit: contain;
}

.dsfm-media audio {
  width: 100%;
}

.dsfm-previewPlaceholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  min-height: 170px;
  padding: 28px 20px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-tertiary);
  text-align: center;
  font-size: 13px;
  line-height: 20px;
}

.dsfm-modalPreview .dsfm-loading {
  flex: 1;
  min-height: 0;
}

.dsfm-modalPreview .dsfm-textView {
  flex: 1;
  min-height: 0;
  max-height: none;
}

.dsfm-modalPreview .dsfm-editor {
  flex: 1;
  height: auto;
  min-height: 0;
  max-height: none;
}

.dsfm-modalPreview .dsfm-editBar {
  flex: none;
}

.dsfm-modalPreview .dsfm-media {
  flex: 1;
  min-height: 0;
  max-height: none;
  padding: 8px;
}

.dsfm-modalPreview .dsfm-media img,
.dsfm-modalPreview .dsfm-media video {
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
}

.dsfm-modalPreview .dsfm-previewPlaceholder {
  flex: 1;
  min-height: 0;
}

.dsfm-discard {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border: 0.5px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent);
  border-radius: var(--dsw-radius-md, 8px);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 12%, transparent);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
}

.dsfm-discardActions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.dsfm-closeButton {
  flex: none;
  margin: -4px -4px 0 0;
}

/* Toast */
.dsfm-toast {
  position: fixed;
  bottom: 28px;
  left: 50%;
  z-index: 1200;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(560px, calc(100vw - 32px));
  padding: 10px 14px;
  border-left: 3px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md, 8px);
  background: var(--dsw-alias-toast-bg);
  color: var(--dsw-alias-toast-label);
  box-shadow: var(--dsw-elevation-prominent);
  font-size: 13px;
  line-height: 20px;
  transform: translateX(-50%);
}

.dsfm-toastError {
  border-left-color: var(--dsw-alias-state-error-primary);
}

.dsfm-toastSuccess {
  border-left-color: var(--dsw-alias-state-success-primary);
}

/* Responsive layout */
@media (max-width: 760px) {
  .dsfm-headerInner {
    padding-inline: 16px;
  }

  .dsfm-contentInner {
    padding-inline: 16px;
  }

  .dsfm-footerInner {
    padding-inline: 16px;
  }

  .dsfm-colSize,
  .dsfm-colModified,
  .dsfm-cellSize,
  .dsfm-cellModified {
    display: none;
  }

  .dsfm-colActions {
    width: 168px;
  }

  .dsfm-scopeBadge {
    display: none;
  }
}

@media (max-width: 560px) {
  .dsfm-modalBackdrop {
    padding: 12px;
  }

  .dsfm-modal,
  .dsfm-modalWide {
    width: calc(100vw - 24px);
    max-height: calc(100dvh - 24px);
  }

  .dsfm-modalHeader {
    padding: 14px 16px 10px;
  }

  .dsfm-modalBody {
    padding: 0 16px 14px;
  }

  .dsfm-modalPreview {
    width: calc(100vw - 24px);
    height: calc(100dvh - 24px);
    max-height: calc(100dvh - 24px);
  }

  .dsfm-modalPreview .dsfm-modalHeader {
    padding: 6px 12px 2px;
  }

  .dsfm-modalPreview .dsfm-modalBody {
    padding: 0 12px 8px;
  }

  .dsfm-modalFooter {
    padding: 10px 16px;
  }

  .dsfm-meta {
    grid-template-columns: minmax(0, 1fr);
  }

  .dsfm-colActions {
    width: 160px;
  }

  .dsfm-button {
    padding-inline: 8px;
  }
}

@media (pointer: coarse) {
  .dsfm-search input,
  .dsfm-input,
  .dsfm-editor {
    font-size: 16px;
    line-height: 22px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .dsfm-spinner {
    animation: none;
    border-top-color: var(--dsw-alias-border-l3);
  }
}
`
