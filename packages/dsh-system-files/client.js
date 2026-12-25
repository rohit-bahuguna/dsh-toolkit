window.__ModuleLoader__.load({
  id: "dsh-system-files",
  factory(require) {
    var module = { exports: {} };
    var exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client.jsx
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(client_exports);
var React = __toESM(require("react"), 1);
var import_react_dom = require("react-dom");

// src/styles.js
var CSS = String.raw`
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
`;

// src/locales.js
var en = {
  panel: "Files",
  title: "Files",
  scope: "Host filesystem",
  scopeHint: "Reads and changes files directly on the host computer. Only the authenticated owner can open this panel.",
  footerNote: "Host filesystem \xB7 Owner-only \xB7 Changes apply immediately",
  newFile: "New file",
  newFolder: "New folder",
  upload: "Upload",
  uploading: "Uploading {current} of {total}: {name}",
  refresh: "Refresh",
  home: "Home",
  root: "Root",
  up: "Up",
  goToPath: "Go to path",
  view: "View",
  openFolder: "Open folder {name}",
  viewFile: "View file {name}",
  download: "Download",
  downloadFolder: "Download as .tar.gz",
  openTerminalFolder: "Open terminal in {name}",
  openTerminalFileFolder: "Open terminal in the containing folder",
  rename: "Rename",
  delete: "Delete",
  edit: "Edit",
  close: "Close",
  cancel: "Cancel",
  save: "Save",
  create: "Create",
  retry: "Retry",
  pathLabel: "Current path",
  breadcrumbLabel: "Breadcrumb",
  filterPlaceholder: "Filter this folder",
  filterLabel: "Filter files in this folder",
  showHidden: "Show hidden",
  itemOne: "item",
  itemMany: "items",
  loading: "Loading\u2026",
  loadError: "Could not load this folder.",
  emptyTitle: "This folder is empty.",
  emptyBody: "Use New file, New folder, or Upload to add something here.",
  allHidden: "Only hidden items are in this folder. Turn on Show hidden to see them.",
  noMatches: "No items match \u201C{query}\u201D.",
  truncated: "Only the first {count} entries are shown.",
  unsupported: "This item cannot be opened.",
  symlinkTo: "Symbolic link to {target}",
  columnName: "Name",
  columnSize: "Size",
  columnModified: "Modified",
  columnActions: "Actions",
  fileName: "File name",
  fileNamePlaceholder: "notes.txt",
  folderName: "Folder name",
  folderNamePlaceholder: "New folder",
  newName: "New name",
  nameRequired: "Enter a name.",
  nameInvalid: "Enter a single name without / or \\.",
  pathField: "Folder path",
  pathPlaceholder: "/home/user or ~",
  pathRequired: "Enter a folder path.",
  pathInvalid: "Enter an absolute folder path or one starting with ~.",
  go: "Go",
  deleteTitle: "Delete \u201C{name}\u201D?",
  deleteBody: "This permanently deletes the item from the host filesystem. This action cannot be undone.",
  deleteFolderBody: "The folder and everything inside it will be deleted permanently. This action cannot be undone.",
  deleteFailed: "Could not delete this item.",
  deleted: "Deleted {name}",
  created: "Created {name}",
  renamed: "Renamed to {name}",
  previewLoading: "Loading file\u2026",
  previewError: "Could not open this file.",
  fileEmpty: "This file is empty.",
  binaryNote: "This file cannot be shown as text. You can download it or open it in a new tab.",
  pdfNote: "Open this PDF in a new tab to view it.",
  truncatedNote: "This file is larger than 2 MiB. Showing the beginning; editing is disabled.",
  openNewTab: "Open in new tab",
  mediaFailed: "The preview could not be loaded. Open it in a new tab instead.",
  imageAlt: "Preview of {name}",
  path: "Path",
  size: "Size",
  modified: "Modified",
  permissions: "Permissions",
  symlinkLabel: "Symlink target",
  unsaved: "You have unsaved changes.",
  discardQuestion: "Discard unsaved changes?",
  discard: "Discard",
  keepEditing: "Keep editing",
  saveFailed: "Could not save the file.",
  saveConflict: "This file changed on disk since you opened it.",
  overwrite: "Overwrite anyway",
  reload: "Reload from disk",
  saved: "Saved",
  lines: "Lines: {count}",
  uploadFailed: "Upload failed for {name}: {message}",
  uploadPartial: "Uploaded {uploaded} of {total} files. Failed ({failed}): {names}.",
  uploadDoneOne: "Uploaded 1 file.",
  uploadDoneMany: "Uploaded {count} files.",
  downloadFailed: "Download failed: {message}"
};
var zh = {
  panel: "\u6587\u4EF6",
  title: "\u6587\u4EF6",
  scope: "\u4E3B\u673A\u6587\u4EF6\u7CFB\u7EDF",
  scopeHint: "\u76F4\u63A5\u5728\u4E3B\u673A\u4E0A\u8BFB\u53D6\u548C\u4FEE\u6539\u6587\u4EF6\u3002\u4EC5\u5DF2\u8BA4\u8BC1\u7684\u6240\u6709\u8005\u53EF\u6253\u5F00\u6B64\u9762\u677F\u3002",
  footerNote: "\u4E3B\u673A\u6587\u4EF6\u7CFB\u7EDF \xB7 \u4EC5\u6240\u6709\u8005\u53EF\u8BBF\u95EE \xB7 \u66F4\u6539\u7ACB\u5373\u751F\u6548",
  newFile: "\u65B0\u5EFA\u6587\u4EF6",
  newFolder: "\u65B0\u5EFA\u6587\u4EF6\u5939",
  upload: "\u4E0A\u4F20",
  uploading: "\u6B63\u5728\u4E0A\u4F20\u7B2C {current}/{total} \u4E2A\uFF1A{name}",
  refresh: "\u5237\u65B0",
  home: "\u4E3B\u76EE\u5F55",
  root: "\u6839\u76EE\u5F55",
  up: "\u4E0A\u4E00\u7EA7",
  goToPath: "\u8F6C\u5230\u8DEF\u5F84",
  view: "\u67E5\u770B",
  openFolder: "\u6253\u5F00\u6587\u4EF6\u5939 {name}",
  viewFile: "\u67E5\u770B\u6587\u4EF6 {name}",
  download: "\u4E0B\u8F7D",
  downloadFolder: "\u4E0B\u8F7D\u4E3A .tar.gz",
  openTerminalFolder: "\u5728 {name} \u4E2D\u6253\u5F00\u7EC8\u7AEF",
  openTerminalFileFolder: "\u5728\u6240\u5728\u6587\u4EF6\u5939\u4E2D\u6253\u5F00\u7EC8\u7AEF",
  rename: "\u91CD\u547D\u540D",
  delete: "\u5220\u9664",
  edit: "\u7F16\u8F91",
  close: "\u5173\u95ED",
  cancel: "\u53D6\u6D88",
  save: "\u4FDD\u5B58",
  create: "\u521B\u5EFA",
  retry: "\u91CD\u8BD5",
  pathLabel: "\u5F53\u524D\u8DEF\u5F84",
  breadcrumbLabel: "\u8DEF\u5F84\u5BFC\u822A",
  filterPlaceholder: "\u7B5B\u9009\u6B64\u6587\u4EF6\u5939",
  filterLabel: "\u7B5B\u9009\u6B64\u6587\u4EF6\u5939\u4E2D\u7684\u6587\u4EF6",
  showHidden: "\u663E\u793A\u9690\u85CF\u9879",
  itemOne: "\u9879",
  itemMany: "\u9879",
  loading: "\u6B63\u5728\u52A0\u8F7D\u2026",
  loadError: "\u65E0\u6CD5\u52A0\u8F7D\u6B64\u6587\u4EF6\u5939\u3002",
  emptyTitle: "\u6B64\u6587\u4EF6\u5939\u4E3A\u7A7A\u3002",
  emptyBody: "\u4F7F\u7528\u201C\u65B0\u5EFA\u6587\u4EF6\u201D\u201C\u65B0\u5EFA\u6587\u4EF6\u5939\u201D\u6216\u201C\u4E0A\u4F20\u201D\u5728\u6B64\u5904\u6DFB\u52A0\u5185\u5BB9\u3002",
  allHidden: "\u6B64\u6587\u4EF6\u5939\u4E2D\u53EA\u6709\u9690\u85CF\u9879\u3002\u6253\u5F00\u201C\u663E\u793A\u9690\u85CF\u9879\u201D\u5373\u53EF\u67E5\u770B\u3002",
  noMatches: "\u6CA1\u6709\u4E0E\u201C{query}\u201D\u5339\u914D\u7684\u9879\u3002",
  truncated: "\u4EC5\u663E\u793A\u524D {count} \u4E2A\u6761\u76EE\u3002",
  unsupported: "\u65E0\u6CD5\u6253\u5F00\u6B64\u9879\u3002",
  symlinkTo: "\u6307\u5411 {target} \u7684\u7B26\u53F7\u94FE\u63A5",
  columnName: "\u540D\u79F0",
  columnSize: "\u5927\u5C0F",
  columnModified: "\u4FEE\u6539\u65F6\u95F4",
  columnActions: "\u64CD\u4F5C",
  fileName: "\u6587\u4EF6\u540D",
  fileNamePlaceholder: "notes.txt",
  folderName: "\u6587\u4EF6\u5939\u540D\u79F0",
  folderNamePlaceholder: "\u65B0\u5EFA\u6587\u4EF6\u5939",
  newName: "\u65B0\u540D\u79F0",
  nameRequired: "\u8BF7\u8F93\u5165\u540D\u79F0\u3002",
  nameInvalid: "\u8BF7\u8F93\u5165\u4E0D\u542B / \u6216 \\ \u7684\u5355\u4E2A\u540D\u79F0\u3002",
  pathField: "\u6587\u4EF6\u5939\u8DEF\u5F84",
  pathPlaceholder: "/home/user \u6216 ~",
  pathRequired: "\u8BF7\u8F93\u5165\u6587\u4EF6\u5939\u8DEF\u5F84\u3002",
  pathInvalid: "\u8BF7\u8F93\u5165\u7EDD\u5BF9\u8DEF\u5F84\uFF0C\u6216\u4EE5 ~ \u5F00\u5934\u7684\u8DEF\u5F84\u3002",
  go: "\u8F6C\u5230",
  deleteTitle: "\u5220\u9664\u201C{name}\u201D\uFF1F",
  deleteBody: "\u8FD9\u4F1A\u4ECE\u4E3B\u673A\u6587\u4EF6\u7CFB\u7EDF\u4E2D\u6C38\u4E45\u5220\u9664\u8BE5\u9879\uFF0C\u4E14\u65E0\u6CD5\u64A4\u9500\u3002",
  deleteFolderBody: "\u6B64\u6587\u4EF6\u5939\u53CA\u5176\u4E2D\u7684\u6240\u6709\u5185\u5BB9\u5C06\u88AB\u6C38\u4E45\u5220\u9664\uFF0C\u4E14\u65E0\u6CD5\u64A4\u9500\u3002",
  deleteFailed: "\u65E0\u6CD5\u5220\u9664\u6B64\u9879\u3002",
  deleted: "\u5DF2\u5220\u9664 {name}",
  created: "\u5DF2\u521B\u5EFA {name}",
  renamed: "\u5DF2\u91CD\u547D\u540D\u4E3A {name}",
  previewLoading: "\u6B63\u5728\u52A0\u8F7D\u6587\u4EF6\u2026",
  previewError: "\u65E0\u6CD5\u6253\u5F00\u6B64\u6587\u4EF6\u3002",
  fileEmpty: "\u6B64\u6587\u4EF6\u4E3A\u7A7A\u3002",
  binaryNote: "\u6B64\u6587\u4EF6\u65E0\u6CD5\u4EE5\u6587\u672C\u5F62\u5F0F\u663E\u793A\u3002\u53EF\u4EE5\u4E0B\u8F7D\u5B83\uFF0C\u6216\u5728\u65B0\u6807\u7B7E\u9875\u4E2D\u6253\u5F00\u3002",
  pdfNote: "\u8BF7\u5728\u65B0\u6807\u7B7E\u9875\u4E2D\u6253\u5F00\u6B64 PDF \u8FDB\u884C\u67E5\u770B\u3002",
  truncatedNote: "\u6B64\u6587\u4EF6\u5927\u4E8E 2 MiB\u3002\u4EC5\u663E\u793A\u5F00\u5934\u90E8\u5206\uFF0C\u7F16\u8F91\u5DF2\u7981\u7528\u3002",
  openNewTab: "\u5728\u65B0\u6807\u7B7E\u9875\u4E2D\u6253\u5F00",
  mediaFailed: "\u65E0\u6CD5\u52A0\u8F7D\u9884\u89C8\u3002\u8BF7\u5728\u65B0\u6807\u7B7E\u9875\u4E2D\u6253\u5F00\u3002",
  imageAlt: "{name} \u7684\u9884\u89C8",
  path: "\u8DEF\u5F84",
  size: "\u5927\u5C0F",
  modified: "\u4FEE\u6539\u65F6\u95F4",
  permissions: "\u6743\u9650",
  symlinkLabel: "\u7B26\u53F7\u94FE\u63A5\u76EE\u6807",
  unsaved: "\u6709\u672A\u4FDD\u5B58\u7684\u66F4\u6539\u3002",
  discardQuestion: "\u653E\u5F03\u672A\u4FDD\u5B58\u7684\u66F4\u6539\uFF1F",
  discard: "\u653E\u5F03",
  keepEditing: "\u7EE7\u7EED\u7F16\u8F91",
  saveFailed: "\u65E0\u6CD5\u4FDD\u5B58\u6587\u4EF6\u3002",
  saveConflict: "\u81EA\u6253\u5F00\u540E\uFF0C\u6B64\u6587\u4EF6\u5DF2\u5728\u78C1\u76D8\u4E0A\u53D1\u751F\u53D8\u5316\u3002",
  overwrite: "\u4ECD\u7136\u8986\u76D6",
  reload: "\u4ECE\u78C1\u76D8\u91CD\u65B0\u52A0\u8F7D",
  saved: "\u5DF2\u4FDD\u5B58",
  lines: "\u884C\u6570\uFF1A{count}",
  uploadFailed: "{name} \u4E0A\u4F20\u5931\u8D25\uFF1A{message}",
  uploadPartial: "\u5DF2\u4E0A\u4F20 {uploaded}/{total} \u4E2A\u6587\u4EF6\uFF0C\u5931\u8D25 {failed} \u4E2A\uFF1A{names}\u3002",
  uploadDoneOne: "\u5DF2\u4E0A\u4F20 1 \u4E2A\u6587\u4EF6\u3002",
  uploadDoneMany: "\u5DF2\u4E0A\u4F20 {count} \u4E2A\u6587\u4EF6\u3002",
  downloadFailed: "\u4E0B\u8F7D\u5931\u8D25\uFF1A{message}"
};

// src/paths.js
function parentDirectory(path) {
  const trimmed = path.replace(/[\\/]+$/, "");
  if (trimmed === "") return path.slice(0, 1) || "/";
  if (/^[A-Za-z]:$/.test(trimmed)) return trimmed + (path.includes("\\") ? "\\" : "/");
  const index = Math.max(trimmed.lastIndexOf("/"), trimmed.lastIndexOf("\\"));
  if (index < 0) return ".";
  if (index === 0) return trimmed[0] === "\\" ? "\\" : "/";
  const parent = trimmed.slice(0, index);
  if (/^[A-Za-z]:$/.test(parent)) return parent + trimmed[index];
  return parent;
}

// src/client.jsx
var { useEffect, useId, useMemo, useRef, useState } = React;
var PANEL_ID = "system-files";
var NS = "fileManager";
var API_ROOT = "api/file-manager";
var DATE_FORMATTER = new Intl.DateTimeFormat(void 0, { dateStyle: "medium", timeStyle: "short" });
function cx(...values) {
  return values.filter(Boolean).join(" ");
}
function routeUrl(suffix, query) {
  const url = new URL(`${API_ROOT}/${suffix}`, document.baseURI);
  if (query !== void 0) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== void 0 && value !== null) url.searchParams.set(key, String(value));
    }
  }
  return url;
}
function parseJsonResponse(response, text) {
  let payload;
  if (text.length > 0) {
    try {
      payload = JSON.parse(text);
    } catch {
    }
  }
  if (!response.ok || payload?.ok !== true) {
    const message = payload?.error?.message ?? (text.trim() || `Request failed (${response.status}).`);
    const error = new Error(message);
    error.code = payload?.error?.code;
    error.status = response.status;
    throw error;
  }
  return payload;
}
async function jsonRequest(suffix, { method = "GET", query, body, signal } = {}) {
  const response = await fetch(routeUrl(suffix, query), {
    method,
    headers: {
      accept: "application/json",
      ...body === void 0 ? {} : { "content-type": "application/json" }
    },
    body: body === void 0 ? void 0 : JSON.stringify(body),
    credentials: "same-origin",
    signal
  });
  return parseJsonResponse(response, await response.text());
}
async function uploadFile(directory, file, signal) {
  const response = await fetch(routeUrl("upload", { path: directory, name: file.name }), {
    method: "POST",
    headers: { accept: "application/json", "content-type": "application/octet-stream" },
    body: file,
    credentials: "same-origin",
    signal
  });
  return parseJsonResponse(response, await response.text());
}
function formatBytes(bytes) {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes < 0) return "\u2014";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value >= 10 ? value.toFixed(0) : value.toFixed(1)} ${units[index]}`;
}
function formatDate(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return "\u2014";
  try {
    return DATE_FORMATTER.format(new Date(ms));
  } catch {
    return "\u2014";
  }
}
function hasTerminalBridge() {
  return typeof window.__dshToolkitSystemTerminal?.openAt === "function";
}
function looksAbsolutePath(value) {
  return value === "~" || value.startsWith("~/") || value.startsWith("/") || /^[A-Za-z]:[\\/]/.test(value) || value.startsWith("\\\\");
}
function nameProblem(value) {
  if (value === "") return "required";
  if (value === "." || value === ".." || /[\\/]/.test(value) || /[\u0000-\u001f\u007f]/.test(value)) return "invalid";
  if (new TextEncoder().encode(value).length > 255) return "invalid";
  return null;
}
function Icon({ name, size = 16, className }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: "false",
    className
  };
  switch (name) {
    case "folder":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M2 4.6c0-.6.4-1 1-1h3l1.2 1.3h5.2c.6 0 1 .4 1 1v5.6c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1V4.6Z" }));
    case "file":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M4 1.8h5l3 3v9.4H4V1.8Z" }), /* @__PURE__ */ React.createElement("path", { d: "M9 1.8v3h3" }));
    case "terminal":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("rect", { x: "1.9", y: "2.9", width: "12.2", height: "10.2", rx: "2" }), /* @__PURE__ */ React.createElement("path", { d: "m4.8 6.2 2.2 2.1-2.2 2.1M8 10.4h3" }));
    case "link":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M6.5 9.5 9.5 6.5" }), /* @__PURE__ */ React.createElement("path", { d: "M5.3 11.2 4.2 12.3a2 2 0 0 1-2.8-2.8l2.2-2.2a2 2 0 0 1 2.8 0" }), /* @__PURE__ */ React.createElement("path", { d: "M10.7 4.8 11.8 3.7a2 2 0 0 1 2.8 2.8l-2.2 2.2a2 2 0 0 1-2.8 0" }));
    case "chevronRight":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "m6 3.5 4.5 4.5L6 12.5" }));
    case "home":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M2.2 7.3 8 2.3l5.8 5" }), /* @__PURE__ */ React.createElement("path", { d: "M3.6 6.6v6.6h8.8V6.6" }));
    case "up":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M8 13V3M4.5 6.5 8 3l3.5 3.5" }));
    case "hdd":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("rect", { x: "1.8", y: "4.2", width: "12.4", height: "7.6", rx: "1.4" }), /* @__PURE__ */ React.createElement("path", { d: "M4 8h.01M6 8h.01M10 7.2h2" }));
    case "refresh":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M2.5 8A5.5 5.5 0 0 1 12.1 4.3" }), /* @__PURE__ */ React.createElement("path", { d: "M13.5 8a5.5 5.5 0 0 1-9.6 3.7" }), /* @__PURE__ */ React.createElement("path", { d: "M12.4 1.8v2.8H9.6" }), /* @__PURE__ */ React.createElement("path", { d: "M3.6 14.2v-2.8h2.8" }));
    case "search":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("circle", { cx: "7", cy: "7", r: "4.2" }), /* @__PURE__ */ React.createElement("path", { d: "m10.2 10.2 3.3 3.3" }));
    case "close":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "m4 4 8 8M12 4l-8 8" }));
    case "download":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M8 2.2v8.2M4.8 7.5 8 10.7l3.2-3.2" }), /* @__PURE__ */ React.createElement("path", { d: "M3 13.2h10" }));
    case "trash":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M2.5 4.2h11" }), /* @__PURE__ */ React.createElement("path", { d: "M6 4.2V2.8h4v1.4" }), /* @__PURE__ */ React.createElement("path", { d: "M4 4.2l.6 8.2h6.8l.6-8.2" }));
    case "pencil":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "m2.6 13.4.8-3.2 7.4-7.4 2.4 2.4-7.4 7.4-3.2.8Z" }), /* @__PURE__ */ React.createElement("path", { d: "m9.8 3.8 2.4 2.4" }));
    case "eye":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M1.5 8s2.4-4.2 6.5-4.2S14.5 8 14.5 8 12.1 12.2 8 12.2 1.5 8 1.5 8Z" }), /* @__PURE__ */ React.createElement("circle", { cx: "8", cy: "8", r: "1.9" }));
    case "filePlus":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M3.4 1.8h5.8l3.4 3.4v9H3.4V1.8Z" }), /* @__PURE__ */ React.createElement("path", { d: "M9.2 1.8v3.4h3.4" }), /* @__PURE__ */ React.createElement("path", { d: "M8 8v4M6 10h4" }));
    case "folderPlus":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M2 4.6c0-.6.4-1 1-1h3l1.2 1.3h5.2c.6 0 1 .4 1 1v5.6c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1V4.6Z" }), /* @__PURE__ */ React.createElement("path", { d: "M8 7v4M6 9h4" }));
    case "upload":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M8 13.2V4.4M4.8 7.6 8 4.4l3.2 3.2" }), /* @__PURE__ */ React.createElement("path", { d: "M3 2.2h10" }));
    case "external":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M9.2 2.5h4.3v4.3" }), /* @__PURE__ */ React.createElement("path", { d: "m13.5 2.5-6.3 6.3" }), /* @__PURE__ */ React.createElement("path", { d: "M7.5 3.2H3.5v9.3h9.3V8.5" }));
    case "info":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("circle", { cx: "8", cy: "8", r: "5.5" }), /* @__PURE__ */ React.createElement("path", { d: "M8 7.2v3.4M8 5.2h.01" }));
    case "warning":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "M8 2 14 13H2L8 2Z" }), /* @__PURE__ */ React.createElement("path", { d: "M8 6v3.2M8 11.3h.01" }));
    case "check":
      return /* @__PURE__ */ React.createElement("svg", { ...common }, /* @__PURE__ */ React.createElement("path", { d: "m3 8.2 3.2 3.2L13 4.5" }));
    default:
      return null;
  }
}
function Dialog({ title, onClose, children, footer, wide = false, preview = false, closeDisabled = false, t, testId }) {
  const titleId = useId();
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const closeDisabledRef = useRef(closeDisabled);
  onCloseRef.current = onClose;
  closeDisabledRef.current = closeDisabled;
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    if (panel === null) return void 0;
    const autofocus = panel.querySelector("[data-autofocus]");
    if (autofocus instanceof HTMLElement) autofocus.focus({ preventScroll: true });
    else panel.focus({ preventScroll: true });
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (!closeDisabledRef.current) onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const candidates = Array.from(
        panel.querySelectorAll(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      const focusables = candidates.filter(
        (element) => element instanceof HTMLElement && element.getClientRects().length > 0
      );
      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus({ preventScroll: true });
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (active === panel) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey) {
        if (active === first || !panel.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      if (opener !== null && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (0, import_react_dom.createPortal)(
    /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "dsfm-modalBackdrop",
        onMouseDown: (event) => {
          if (event.target === event.currentTarget && !closeDisabled) onClose();
        }
      },
      /* @__PURE__ */ React.createElement(
        "div",
        {
          ref: panelRef,
          className: cx("dsfm-modal", wide && "dsfm-modalWide", preview && "dsfm-modalPreview"),
          role: "dialog",
          "aria-modal": "true",
          "aria-labelledby": titleId,
          tabIndex: -1,
          "data-testid": testId
        },
        /* @__PURE__ */ React.createElement("div", { className: "dsfm-modalHeader" }, /* @__PURE__ */ React.createElement("h2", { id: titleId, className: "dsfm-modalTitle" }, title), /* @__PURE__ */ React.createElement(
          "button",
          {
            type: "button",
            className: "dsfm-iconButton dsfm-closeButton",
            "aria-label": t("close"),
            title: t("close"),
            disabled: closeDisabled,
            onClick: onClose
          },
          /* @__PURE__ */ React.createElement(Icon, { name: "close", size: 16 })
        )),
        /* @__PURE__ */ React.createElement("div", { className: "dsfm-modalBody" }, children),
        footer ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-modalFooter" }, footer) : null
      )
    ),
    document.body
  );
}
function NameDialog({
  title,
  label,
  initialValue = "",
  placeholder = "",
  submitLabel,
  mode = "name",
  onSubmit,
  onClose,
  t
}) {
  const inputId = useId();
  const formId = useId();
  const [value, setValue] = useState(initialValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [touched, setTouched] = useState(false);
  const candidate = value;
  const problem = mode === "path" ? candidate === "" ? "required" : looksAbsolutePath(candidate) ? null : "invalid" : nameProblem(candidate);
  const validation = problem === null ? null : problem === "required" ? t(mode === "path" ? "pathRequired" : "nameRequired") : t(mode === "path" ? "pathInvalid" : "nameInvalid");
  const validationId = `${inputId}-validation`;
  const submitErrorId = `${inputId}-submit`;
  const describedBy = [touched && validation !== null ? validationId : null, error !== null ? submitErrorId : null].filter(Boolean).join(" ") || void 0;
  const close = () => {
    if (!busy) onClose();
  };
  async function submit(event) {
    event.preventDefault();
    setTouched(true);
    if (validation !== null || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(candidate);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError));
    } finally {
      setBusy(false);
    }
  }
  const footer = /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dsfm-button", onClick: close, disabled: busy }, t("cancel")), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "submit",
      form: formId,
      className: "dsfm-button dsfm-buttonPrimary",
      disabled: busy || touched && validation !== null
    },
    busy ? /* @__PURE__ */ React.createElement("span", { className: "dsfm-spinner dsfm-inlineSpinner", "aria-hidden": "true" }) : null,
    submitLabel
  ));
  return /* @__PURE__ */ React.createElement(Dialog, { title, onClose: close, footer, closeDisabled: busy, t }, /* @__PURE__ */ React.createElement("form", { id: formId, className: "dsfm-field", onSubmit: submit, noValidate: true }, /* @__PURE__ */ React.createElement("label", { className: "dsfm-fieldLabel", htmlFor: inputId }, label), /* @__PURE__ */ React.createElement(
    "input",
    {
      id: inputId,
      className: "dsfm-input",
      type: "text",
      value,
      placeholder,
      onChange: (event) => {
        setValue(event.currentTarget.value);
        if (error !== null) setError(null);
      },
      onBlur: () => setTouched(true),
      autoComplete: "off",
      autoCapitalize: "off",
      autoCorrect: "off",
      spellCheck: false,
      "data-autofocus": "",
      "aria-invalid": touched && validation !== null ? "true" : void 0,
      "aria-describedby": describedBy,
      disabled: busy
    }
  ), touched && validation !== null ? /* @__PURE__ */ React.createElement("p", { id: validationId, className: "dsfm-fieldError", role: "alert" }, validation) : null, error !== null ? /* @__PURE__ */ React.createElement("p", { id: submitErrorId, className: "dsfm-fieldError", role: "alert" }, error) : null));
}
function DeleteDialog({ entry, onConfirm, onClose, t }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const close = () => {
    if (!busy) onClose();
  };
  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirm(entry);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : String(submitError));
    } finally {
      setBusy(false);
    }
  }
  const footer = /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dsfm-button", onClick: close, disabled: busy, "data-autofocus": "" }, t("cancel")), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "dsfm-button dsfm-buttonDangerFilled",
      onClick: confirm,
      disabled: busy,
      "data-testid": "files-delete-confirm"
    },
    busy ? /* @__PURE__ */ React.createElement("span", { className: "dsfm-spinner dsfm-inlineSpinner", "aria-hidden": "true" }) : /* @__PURE__ */ React.createElement(Icon, { name: "trash", size: 14 }),
    t("delete")
  ));
  return /* @__PURE__ */ React.createElement(Dialog, { title: t("deleteTitle", { name: entry.name }), onClose: close, footer, closeDisabled: busy, t }, /* @__PURE__ */ React.createElement("div", { className: "dsfm-banner dsfm-bannerInfo" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerIcon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "warning", size: 16 })), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerText" }, entry.type === "directory" && !entry.symbolic ? t("deleteFolderBody") : t("deleteBody"))), /* @__PURE__ */ React.createElement("div", { className: "dsfm-meta" }, /* @__PURE__ */ React.createElement("div", { className: "dsfm-metaItem dsfm-metaItemFull" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-metaLabel" }, t("path")), /* @__PURE__ */ React.createElement("span", { className: "dsfm-metaValue" }, /* @__PURE__ */ React.createElement("code", null, entry.path)))), error !== null ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-banner dsfm-bannerError", role: "alert" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerIcon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "warning", size: 16 })), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerText" }, t("deleteFailed"), " ", error)) : null);
}
function PreviewDialog({ entry, initialMode = "view", onSaved, onDownload, onClose, t }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [mode, setMode] = useState("view");
  const [draft, setDraft] = useState("");
  const [original, setOriginal] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [conflict, setConflict] = useState(false);
  const [discardIntent, setDiscardIntent] = useState(null);
  const [showSaved, setShowSaved] = useState(false);
  const [mediaFailed, setMediaFailed] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError(null);
    setFile(null);
    setSaving(false);
    setSaveError(null);
    setConflict(false);
    setDiscardIntent(null);
    setShowSaved(false);
    setMediaFailed(false);
    jsonRequest("read", { query: { path: entry.path }, signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) return;
      setFile(result);
      setMode(initialMode === "edit" && result.editable ? "edit" : "view");
      setDraft(result.text ?? "");
      setOriginal(result.text ?? "");
      setLoading(false);
    }).catch((error) => {
      if (error?.name === "AbortError" || controller.signal.aborted) return;
      setLoadError(error instanceof Error ? error.message : String(error));
      setLoading(false);
    });
    return () => controller.abort();
  }, [entry.path, initialMode, reloadToken]);
  useEffect(() => {
    if (!showSaved) return void 0;
    const timer = window.setTimeout(() => setShowSaved(false), 2500);
    return () => window.clearTimeout(timer);
  }, [showSaved]);
  const dirty = mode === "edit" && draft !== original;
  function attemptClose() {
    if (discardIntent !== null) {
      setDiscardIntent(null);
      return;
    }
    if (mode === "edit" && dirty) {
      setDiscardIntent("close");
      return;
    }
    onClose();
  }
  function cancelEdit() {
    if (!dirty) {
      setMode("view");
      setDraft(original);
      setDiscardIntent(null);
      setSaveError(null);
      setConflict(false);
      return;
    }
    setDiscardIntent("cancel");
  }
  function confirmDiscard() {
    const intent = discardIntent;
    setDiscardIntent(null);
    if (intent === "close") {
      onClose();
      return;
    }
    if (intent === "cancel") {
      setMode("view");
      setDraft(original);
      setSaveError(null);
      setConflict(false);
      return;
    }
    if (intent === "reload") setReloadToken((value) => value + 1);
  }
  function startEdit() {
    setDraft(original);
    setMode("edit");
    setSaveError(null);
    setConflict(false);
    setShowSaved(false);
  }
  function requestReload() {
    if (mode === "edit" && dirty) {
      setDiscardIntent("reload");
      return;
    }
    setReloadToken((value) => value + 1);
  }
  async function save(force = false) {
    if (file === null || saving) return;
    setSaving(true);
    setSaveError(null);
    setConflict(false);
    setShowSaved(false);
    try {
      const result = await jsonRequest("write", {
        method: "POST",
        body: {
          path: file.path,
          content: draft,
          ...force ? {} : { expectedMtimeMs: file.mtimeMs }
        }
      });
      setFile({
        ...file,
        size: result.size,
        mtimeMs: result.mtimeMs,
        permissions: result.permissions,
        ...file.preview === "text" ? { text: draft, truncated: false } : {}
      });
      setOriginal(draft);
      setMode("view");
      setShowSaved(true);
      setConflict(false);
      if (typeof onSaved === "function") onSaved();
    } catch (error) {
      if (error?.code === "conflict") {
        setConflict(true);
        setSaveError(t("saveConflict"));
      } else {
        setSaveError(`${t("saveFailed")} ${error instanceof Error ? error.message : String(error)}`);
      }
    } finally {
      setSaving(false);
    }
  }
  const inlineHref = file === null ? void 0 : routeUrl("download", { path: file.path }).href;
  let content;
  if (loading) {
    content = /* @__PURE__ */ React.createElement("div", { className: "dsfm-loading" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-spinner", "aria-hidden": "true" }), t("previewLoading"));
  } else if (loadError !== null || file === null) {
    content = /* @__PURE__ */ React.createElement("div", { className: "dsfm-banner dsfm-bannerError", role: "alert" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerIcon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "warning", size: 16 })), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerText" }, t("previewError"), " ", loadError ?? ""), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerActions" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-button dsfm-buttonSmall",
        onClick: () => setReloadToken((value) => value + 1)
      },
      t("retry")
    )));
  } else {
    content = /* @__PURE__ */ React.createElement(React.Fragment, null, showSaved ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-banner dsfm-bannerSuccess", role: "status" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerIcon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "check", size: 16 })), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerText" }, t("saved"))) : null, discardIntent !== null ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-discard", role: "alert" }, /* @__PURE__ */ React.createElement("span", null, t("discardQuestion")), /* @__PURE__ */ React.createElement("span", { className: "dsfm-discardActions" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-button dsfm-buttonSmall",
        onClick: () => setDiscardIntent(null),
        autoFocus: true
      },
      t("keepEditing")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-button dsfm-buttonSmall dsfm-buttonDangerFilled",
        onClick: confirmDiscard
      },
      t("discard")
    ))) : null, saveError !== null && mode === "edit" ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-banner dsfm-bannerError dsfm-bannerSticky", role: "alert" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerIcon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "warning", size: 16 })), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerText" }, saveError), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerActions" }, conflict ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dsfm-button dsfm-buttonSmall", onClick: requestReload }, t("reload")), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-button dsfm-buttonSmall dsfm-buttonDanger",
        disabled: saving,
        onClick: () => void save(true)
      },
      t("overwrite")
    )) : null)) : null, /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewMeta" }, /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewMetaItem dsfm-previewMetaPath" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-previewMetaLabel" }, t("path")), /* @__PURE__ */ React.createElement("code", { title: file.path }, file.path)), /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewMetaItem" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-previewMetaLabel" }, t("size")), /* @__PURE__ */ React.createElement("span", null, formatBytes(file.size))), /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewMetaItem" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-previewMetaLabel" }, t("modified")), /* @__PURE__ */ React.createElement("span", null, formatDate(file.mtimeMs))), /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewMetaItem" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-previewMetaLabel" }, t("permissions")), /* @__PURE__ */ React.createElement("code", null, file.permissions)), file.symbolic && file.linkTarget !== void 0 ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewMetaItem dsfm-previewMetaFull" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-previewMetaLabel" }, t("symlinkLabel")), /* @__PURE__ */ React.createElement("code", { title: file.linkTarget }, file.linkTarget)) : null), file.preview === "text" ? mode === "edit" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "dsfm-editBar" }, /* @__PURE__ */ React.createElement("span", null, t("lines", { count: String(draft.split("\n").length) })), dirty ? /* @__PURE__ */ React.createElement("span", null, t("unsaved")) : null), /* @__PURE__ */ React.createElement(
      "textarea",
      {
        className: "dsfm-editor",
        "data-testid": "files-editor",
        value: draft,
        onChange: (event) => setDraft(event.currentTarget.value),
        onKeyDown: (event) => {
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
            event.preventDefault();
            if (dirty && !conflict && !saving) void save();
          }
        },
        autoFocus: true,
        spellCheck: false,
        wrap: "off",
        "aria-label": t("edit")
      }
    )) : /* @__PURE__ */ React.createElement(React.Fragment, null, file.truncated ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-banner dsfm-bannerInfo" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerIcon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "info", size: 16 })), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerText" }, t("truncatedNote"))) : null, file.text === "" ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewPlaceholder" }, /* @__PURE__ */ React.createElement(Icon, { name: "file", size: 32 }), /* @__PURE__ */ React.createElement("span", null, t("fileEmpty"))) : /* @__PURE__ */ React.createElement("pre", { className: "dsfm-textView", tabIndex: 0 }, file.text)) : null, file.preview === "image" ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-media" }, mediaFailed ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewPlaceholder" }, /* @__PURE__ */ React.createElement(Icon, { name: "warning", size: 28 }), /* @__PURE__ */ React.createElement("span", null, t("mediaFailed"))) : /* @__PURE__ */ React.createElement("img", { src: inlineHref, alt: t("imageAlt", { name: file.name }), onError: () => setMediaFailed(true) })) : null, file.preview === "audio" ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-media" }, mediaFailed ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewPlaceholder" }, /* @__PURE__ */ React.createElement(Icon, { name: "warning", size: 28 }), /* @__PURE__ */ React.createElement("span", null, t("mediaFailed"))) : /* @__PURE__ */ React.createElement("audio", { controls: true, preload: "metadata", src: inlineHref, onError: () => setMediaFailed(true) })) : null, file.preview === "video" ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-media" }, mediaFailed ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewPlaceholder" }, /* @__PURE__ */ React.createElement(Icon, { name: "warning", size: 28 }), /* @__PURE__ */ React.createElement("span", null, t("mediaFailed"))) : /* @__PURE__ */ React.createElement("video", { controls: true, preload: "metadata", src: inlineHref, onError: () => setMediaFailed(true) })) : null, file.preview === "pdf" ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewPlaceholder" }, /* @__PURE__ */ React.createElement(Icon, { name: "file", size: 32 }), /* @__PURE__ */ React.createElement("span", null, t("pdfNote"))) : null, file.preview === "binary" ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-previewPlaceholder" }, /* @__PURE__ */ React.createElement(Icon, { name: "file", size: 32 }), /* @__PURE__ */ React.createElement("span", null, t("binaryNote"))) : null);
  }
  let footer;
  if (loading || file === null) {
    footer = /* @__PURE__ */ React.createElement("button", { type: "button", className: "dsfm-button", onClick: attemptClose, disabled: saving }, t("close"));
  } else if (mode === "edit") {
    footer = /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dsfm-button", onClick: cancelEdit, disabled: saving }, t("cancel")), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-button dsfm-buttonPrimary",
        "data-testid": "files-save",
        disabled: saving || !dirty || conflict,
        onClick: () => void save()
      },
      saving ? /* @__PURE__ */ React.createElement("span", { className: "dsfm-spinner dsfm-inlineSpinner", "aria-hidden": "true" }) : /* @__PURE__ */ React.createElement(Icon, { name: "check", size: 14 }),
      t("save")
    ));
  } else {
    footer = /* @__PURE__ */ React.createElement(React.Fragment, null, file.preview !== "text" ? /* @__PURE__ */ React.createElement("a", { className: "dsfm-button", href: inlineHref, target: "_blank", rel: "noopener noreferrer" }, /* @__PURE__ */ React.createElement(Icon, { name: "external", size: 14 }), t("openNewTab")) : null, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dsfm-button", onClick: () => onDownload(file.path, file.name) }, /* @__PURE__ */ React.createElement(Icon, { name: "download", size: 14 }), t("download")), file.editable ? /* @__PURE__ */ React.createElement("button", { type: "button", className: "dsfm-button dsfm-buttonPrimary", onClick: startEdit, disabled: saving }, /* @__PURE__ */ React.createElement(Icon, { name: "pencil", size: 14 }), t("edit")) : null, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dsfm-button", onClick: attemptClose }, t("close")));
  }
  return /* @__PURE__ */ React.createElement(
    Dialog,
    {
      title: file?.name ?? entry.name,
      onClose: attemptClose,
      footer,
      closeDisabled: saving,
      wide: true,
      preview: true,
      t,
      testId: "files-preview-dialog"
    },
    content
  );
}
function FilesPanelIcon({ size }) {
  return /* @__PURE__ */ React.createElement(Icon, { name: "folder", size });
}
function FileManagerPage({ t }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const [uploading, setUploading] = useState(null);
  const [terminalAvailable, setTerminalAvailable] = useState(hasTerminalBridge);
  const listRequestRef = useRef(0);
  const lastTargetRef = useRef(void 0);
  const uploadInputRef = useRef(null);
  const uploadAbortRef = useRef(null);
  const downloadAnchorRef = useRef(null);
  const crumbsRef = useRef(null);
  const toastSeqRef = useRef(0);
  const currentPathRef = useRef(null);
  currentPathRef.current = data?.path ?? null;
  useEffect(
    () => () => {
      uploadAbortRef.current?.abort();
    },
    []
  );
  useEffect(() => {
    const update = () => setTerminalAvailable(hasTerminalBridge());
    window.addEventListener("dsh-toolkit:terminal-available", update);
    window.addEventListener("dsh-toolkit:terminal-unavailable", update);
    update();
    return () => {
      window.removeEventListener("dsh-toolkit:terminal-available", update);
      window.removeEventListener("dsh-toolkit:terminal-unavailable", update);
    };
  }, []);
  useEffect(() => {
    const nav = crumbsRef.current;
    if (nav !== null) nav.scrollLeft = nav.scrollWidth;
  }, [data?.path]);
  useEffect(() => {
    if (!toast) return void 0;
    const timer = window.setTimeout(
      () => setToast((current) => current?.id === toast.id ? null : current),
      toast.tone === "error" ? 7e3 : 3200
    );
    return () => window.clearTimeout(timer);
  }, [toast]);
  function showToast(text, tone = "success") {
    toastSeqRef.current += 1;
    setToast({ id: toastSeqRef.current, text, tone });
  }
  async function startDownload(path, suggestedName) {
    try {
      await jsonRequest("download", { query: { path, probe: "1" } });
      const anchor = downloadAnchorRef.current;
      if (anchor === null) return;
      anchor.href = routeUrl("download", { path, download: "1" }).href;
      anchor.download = suggestedName;
      anchor.click();
    } catch (downloadError) {
      showToast(
        t("downloadFailed", {
          message: downloadError instanceof Error ? downloadError.message : String(downloadError)
        }),
        "error"
      );
    }
  }
  async function loadList(target, { resetFilter = true, reportError = true } = {}) {
    const requestId = ++listRequestRef.current;
    lastTargetRef.current = target;
    if (data === null) setLoading(true);
    else setRefreshing(true);
    if (reportError) setError(null);
    try {
      const result = await jsonRequest("list", {
        query: target === void 0 ? void 0 : { path: target }
      });
      if (requestId !== listRequestRef.current) return result;
      setData(result);
      setError(null);
      if (resetFilter) setFilter("");
      return result;
    } catch (requestError) {
      if (requestId === listRequestRef.current && reportError) {
        setError(requestError instanceof Error ? requestError.message : String(requestError));
      }
      throw requestError;
    } finally {
      if (requestId === listRequestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }
  useEffect(() => {
    void loadList(void 0).catch(() => {
      void loadList("/").catch(() => {
      });
    });
  }, []);
  const visibleEntries = useMemo(() => {
    if (data === null) return [];
    const query2 = filter.trim().toLowerCase();
    return data.entries.filter((entry) => {
      if (!showHidden && entry.hidden) return false;
      if (query2 === "") return true;
      return entry.name.toLowerCase().includes(query2);
    });
  }, [data, filter, showHidden]);
  const query = filter.trim();
  function navigate(path) {
    void loadList(path, { resetFilter: true }).catch(() => {
    });
  }
  function goHome() {
    void loadList(void 0, { resetFilter: true }).catch(() => {
    });
  }
  function goUp() {
    if (data?.parent !== null && data?.parent !== void 0) navigate(data.parent);
  }
  function refresh() {
    if (data === null) return;
    void loadList(data.path, { resetFilter: false }).catch(() => {
    });
  }
  function retryLast() {
    void loadList(lastTargetRef.current, { resetFilter: false }).catch(() => {
    });
  }
  function openPreview(entry, initialMode = "view") {
    setDialog({ type: "preview", entry, initialMode });
  }
  async function createItem(name, kind) {
    if (data === null) return;
    const result = await jsonRequest("create", {
      method: "POST",
      body: { dir: data.path, name, type: kind }
    });
    showToast(t("created", { name: result.name }));
    if (kind === "file") {
      setDialog({
        type: "preview",
        initialMode: "edit",
        entry: { path: result.path, name: result.name, type: "file" }
      });
    } else {
      setDialog(null);
    }
    void loadList(data.path, { resetFilter: false }).catch(() => {
    });
  }
  async function renameItem(entry, name) {
    if (data === null) return;
    const result = await jsonRequest("rename", {
      method: "POST",
      body: { path: entry.path, name }
    });
    setDialog(null);
    showToast(t("renamed", { name: result.name }));
    void loadList(data.path, { resetFilter: false }).catch(() => {
    });
  }
  async function deleteItem(entry) {
    if (data === null) return;
    await jsonRequest("delete", {
      method: "POST",
      body: { path: entry.path }
    });
    setDialog(null);
    showToast(t("deleted", { name: entry.name }));
    void loadList(data.path, { resetFilter: false }).catch(() => {
    });
  }
  function openNameDialog(type, entry, initialValue, label, placeholder, submitLabel, mode) {
    setDialog({ type, entry, initialValue, label, placeholder, submitLabel, mode });
  }
  async function submitPath(value) {
    await loadList(value, { resetFilter: true, reportError: false });
    setDialog(null);
  }
  async function handleUploadInput(event) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0 || data === null) return;
    const directory = data.path;
    const controller = new AbortController();
    uploadAbortRef.current = controller;
    let uploaded = 0;
    const failures = [];
    try {
      for (let index = 0; index < files.length; index += 1) {
        if (controller.signal.aborted) break;
        const file = files[index];
        setUploading({ current: index + 1, total: files.length, name: file.name });
        try {
          await uploadFile(directory, file, controller.signal);
          uploaded += 1;
        } catch (uploadError) {
          if (controller.signal.aborted || uploadError?.name === "AbortError") break;
          failures.push({
            name: file.name,
            message: uploadError instanceof Error ? uploadError.message : String(uploadError)
          });
        }
      }
    } finally {
      if (uploadAbortRef.current === controller) uploadAbortRef.current = null;
      setUploading(null);
    }
    if (controller.signal.aborted) return;
    if (uploaded > 0 && currentPathRef.current === directory) {
      void loadList(directory, { resetFilter: false }).catch(() => {
      });
    }
    if (failures.length === 0) {
      if (uploaded > 0) {
        showToast(uploaded === 1 ? t("uploadDoneOne") : t("uploadDoneMany", { count: String(uploaded) }));
      }
      return;
    }
    if (files.length === 1 && failures.length === 1) {
      showToast(t("uploadFailed", { name: failures[0].name, message: failures[0].message }), "error");
      return;
    }
    const names = failures.slice(0, 4).map((item) => item.name).join(", ") + (failures.length > 4 ? "\u2026" : "");
    showToast(
      t("uploadPartial", {
        uploaded: String(uploaded),
        total: String(files.length),
        failed: String(failures.length),
        names
      }),
      "error"
    );
  }
  function openTerminalAt(directory) {
    const bridge = window.__dshToolkitSystemTerminal;
    if (bridge !== void 0 && typeof bridge.openAt === "function") bridge.openAt(directory);
  }
  const rowActions = (entry) => {
    const isDirectory = entry.type === "directory";
    const isFile = entry.type === "file";
    const linkTitle = entry.symbolic && entry.linkTarget !== void 0 ? t("symlinkTo", { target: entry.linkTarget }) : void 0;
    const baseLabel = isDirectory ? t("openFolder", { name: entry.name }) : t("viewFile", { name: entry.name });
    const accessibleName = linkTitle === void 0 ? baseLabel : `${baseLabel}. ${linkTitle}`;
    return /* @__PURE__ */ React.createElement("tr", { key: entry.path, className: "dsfm-row" }, /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("div", { className: "dsfm-nameCell" }, isDirectory || isFile ? /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-nameButton",
        title: linkTitle ?? entry.name,
        "aria-label": accessibleName,
        onClick: () => {
          if (isDirectory) navigate(entry.path);
          else openPreview(entry);
        }
      },
      /* @__PURE__ */ React.createElement("span", { className: isDirectory ? "dsfm-glyphFolder" : "dsfm-glyphFile", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: isDirectory ? "folder" : "file", size: 16 })),
      /* @__PURE__ */ React.createElement("span", { className: "dsfm-name" }, entry.name),
      entry.symbolic ? /* @__PURE__ */ React.createElement("span", { className: "dsfm-linkGlyph", title: linkTitle, "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "link", size: 13 })) : null
    ) : /* @__PURE__ */ React.createElement("span", { className: "dsfm-nameStatic", title: linkTitle ?? t("unsupported") }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-glyphFile", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "file", size: 16 })), /* @__PURE__ */ React.createElement("span", { className: "dsfm-name" }, entry.name), entry.symbolic ? /* @__PURE__ */ React.createElement("span", { className: "dsfm-linkGlyph", title: linkTitle, "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "link", size: 13 })) : null, linkTitle === void 0 ? null : /* @__PURE__ */ React.createElement("span", { className: "dsfm-srOnly" }, linkTitle)))), /* @__PURE__ */ React.createElement("td", { className: "dsfm-cellSize" }, isDirectory ? "\u2014" : formatBytes(entry.size)), /* @__PURE__ */ React.createElement("td", { className: "dsfm-cellModified" }, formatDate(entry.mtimeMs)), /* @__PURE__ */ React.createElement("td", { className: "dsfm-cellActions" }, /* @__PURE__ */ React.createElement("div", { className: "dsfm-rowActions" }, isFile ? /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-rowButton",
        title: t("view"),
        "aria-label": `${t("view")} ${entry.name}`,
        onClick: () => openPreview(entry)
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "eye", size: 16 })
    ) : null, isDirectory || isFile ? /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-rowButton",
        title: isDirectory ? t("downloadFolder") : t("download"),
        "aria-label": isDirectory ? `${t("downloadFolder")} ${entry.name}` : `${t("download")} ${entry.name}`,
        onClick: () => void startDownload(entry.path, isDirectory ? `${entry.name}.tar.gz` : entry.name)
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "download", size: 16 })
    ) : null, terminalAvailable && (isDirectory || isFile) ? /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-rowButton",
        title: isDirectory ? t("openTerminalFolder", { name: entry.name }) : t("openTerminalFileFolder"),
        "aria-label": isDirectory ? t("openTerminalFolder", { name: entry.name }) : t("openTerminalFileFolder"),
        onClick: () => openTerminalAt(isDirectory ? entry.path : parentDirectory(entry.path))
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "terminal", size: 16 })
    ) : null, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-rowButton",
        title: t("rename"),
        "aria-label": `${t("rename")} ${entry.name}`,
        onClick: () => openNameDialog("rename", entry, entry.name, t("newName"), entry.name, t("rename"), "name")
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "pencil", size: 16 })
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-rowButton dsfm-rowButtonDanger",
        title: t("delete"),
        "aria-label": `${t("delete")} ${entry.name}`,
        onClick: () => setDialog({ type: "delete", entry })
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "trash", size: 16 })
    ))));
  };
  let emptyTitle = null;
  let emptyBody = null;
  if (data !== null) {
    if (data.entries.length === 0) {
      emptyTitle = t("emptyTitle");
      emptyBody = t("emptyBody");
    } else if (query !== "") {
      emptyTitle = t("noMatches", { query });
    } else {
      emptyTitle = t("allHidden");
    }
  }
  const countLabel = `${visibleEntries.length} ${visibleEntries.length === 1 ? t("itemOne") : t("itemMany")}`;
  const isUploading = uploading !== null;
  return /* @__PURE__ */ React.createElement(
    "section",
    {
      className: "dsfm-page",
      "data-testid": "files-page",
      "aria-label": t("title"),
      "aria-busy": loading || refreshing || isUploading ? "true" : void 0
    },
    /* @__PURE__ */ React.createElement("style", null, CSS),
    /* @__PURE__ */ React.createElement("header", { className: "dsfm-header" }, /* @__PURE__ */ React.createElement("div", { className: "dsfm-headerInner" }, /* @__PURE__ */ React.createElement("div", { className: "dsfm-titleRow" }, /* @__PURE__ */ React.createElement("div", { className: "dsfm-titleGroup" }, /* @__PURE__ */ React.createElement("h1", { className: "dsfm-title" }, t("title")), /* @__PURE__ */ React.createElement("span", { className: "dsfm-scopeBadge", title: t("scopeHint") }, /* @__PURE__ */ React.createElement(Icon, { name: "info", size: 12 }), t("scope"))), data !== null ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-actions" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-button",
        "data-testid": "files-new-file",
        onClick: () => openNameDialog("newFile", null, "", t("fileName"), t("fileNamePlaceholder"), t("create"), "name")
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "filePlus", size: 14 }),
      t("newFile")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-button",
        "data-testid": "files-new-folder",
        onClick: () => openNameDialog(
          "newFolder",
          null,
          "",
          t("folderName"),
          t("folderNamePlaceholder"),
          t("create"),
          "name"
        )
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "folderPlus", size: 14 }),
      t("newFolder")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-button",
        "data-testid": "files-upload",
        onClick: () => uploadInputRef.current?.click(),
        disabled: isUploading
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "upload", size: 14 }),
      t("upload")
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-iconButton",
        "data-testid": "files-refresh",
        title: t("refresh"),
        "aria-label": t("refresh"),
        onClick: refresh,
        disabled: refreshing
      },
      refreshing ? /* @__PURE__ */ React.createElement("span", { className: "dsfm-spinner dsfm-inlineSpinner", "aria-hidden": "true" }) : /* @__PURE__ */ React.createElement(Icon, { name: "refresh", size: 16 })
    )) : null, data === null && error !== null ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-actions" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-button",
        onClick: () => setDialog({ type: "path", initialValue: "/" })
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "folder", size: 14 }),
      t("goToPath")
    )) : null), data !== null ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "dsfm-pathRow", role: "group", "aria-label": t("pathLabel") }, /* @__PURE__ */ React.createElement("div", { className: "dsfm-iconButtons" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-iconButton",
        title: t("home"),
        "aria-label": t("home"),
        onClick: goHome,
        disabled: data.path === data.home
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "home", size: 16 })
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-iconButton",
        title: t("root"),
        "aria-label": t("root"),
        onClick: () => navigate(data.root),
        disabled: data.path === data.root
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "hdd", size: 16 })
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-iconButton",
        title: t("up"),
        "aria-label": t("up"),
        onClick: goUp,
        disabled: data.parent === null
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "up", size: 16 })
    )), /* @__PURE__ */ React.createElement("nav", { ref: crumbsRef, className: "dsfm-crumbs", "aria-label": t("breadcrumbLabel") }, data.crumbs.map((crumb, index) => /* @__PURE__ */ React.createElement(React.Fragment, { key: crumb.path }, index > 0 ? /* @__PURE__ */ React.createElement("span", { className: "dsfm-crumbSep", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "chevronRight", size: 12 })) : null, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: cx("dsfm-crumb", index === data.crumbs.length - 1 && "dsfm-crumbCurrent"),
        title: crumb.path,
        "aria-current": index === data.crumbs.length - 1 ? "location" : void 0,
        onClick: () => navigate(crumb.path)
      },
      crumb.name
    )))), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "dsfm-button dsfm-buttonSmall dsfm-pathEdit",
        title: t("goToPath"),
        onClick: () => setDialog({ type: "path", initialValue: data.path })
      },
      /* @__PURE__ */ React.createElement(Icon, { name: "folder", size: 14 }),
      t("goToPath")
    )), /* @__PURE__ */ React.createElement("div", { className: "dsfm-toolbar" }, /* @__PURE__ */ React.createElement("label", { className: "dsfm-search" }, /* @__PURE__ */ React.createElement(Icon, { name: "search", size: 14 }), /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "search",
        value: filter,
        onChange: (event) => setFilter(event.currentTarget.value),
        placeholder: t("filterPlaceholder"),
        "aria-label": t("filterLabel"),
        "data-testid": "files-filter",
        spellCheck: false
      }
    )), /* @__PURE__ */ React.createElement("label", { className: "dsfm-check" }, /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "checkbox",
        checked: showHidden,
        onChange: (event) => setShowHidden(event.currentTarget.checked)
      }
    ), t("showHidden")), isUploading ? /* @__PURE__ */ React.createElement("span", { className: "dsfm-uploadStatus", role: "status" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-spinner dsfm-inlineSpinner", "aria-hidden": "true" }), t("uploading", {
      current: String(uploading.current),
      total: String(uploading.total),
      name: uploading.name
    })) : null, /* @__PURE__ */ React.createElement("span", { className: "dsfm-count" }, countLabel))) : null)),
    /* @__PURE__ */ React.createElement("main", { className: "dsfm-content" }, /* @__PURE__ */ React.createElement("div", { className: "dsfm-contentInner" }, data === null && loading ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-loading" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-spinner", "aria-hidden": "true" }), t("loading")) : null, data === null && !loading && error !== null ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-banner dsfm-bannerError", role: "alert" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerIcon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "warning", size: 16 })), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerText" }, t("loadError"), " ", error), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerActions" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dsfm-button dsfm-buttonSmall", onClick: retryLast }, t("retry")))) : null, data !== null && error !== null ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-banner dsfm-bannerError", role: "alert" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerIcon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "warning", size: 16 })), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerText" }, t("loadError"), " ", error), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerActions" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "dsfm-button dsfm-buttonSmall", onClick: retryLast }, t("retry")))) : null, data !== null && data.truncated ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-banner dsfm-bannerInfo" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerIcon", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "info", size: 16 })), /* @__PURE__ */ React.createElement("span", { className: "dsfm-bannerText" }, t("truncated", { count: String(data.entries.length) }))) : null, data !== null && visibleEntries.length > 0 ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-tableWrap" }, /* @__PURE__ */ React.createElement("table", { className: "dsfm-table" }, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", { className: "dsfm-colName", scope: "col" }, t("columnName")), /* @__PURE__ */ React.createElement("th", { className: "dsfm-colSize", scope: "col" }, t("columnSize")), /* @__PURE__ */ React.createElement("th", { className: "dsfm-colModified", scope: "col" }, t("columnModified")), /* @__PURE__ */ React.createElement("th", { className: "dsfm-colActions", scope: "col" }, t("columnActions")))), /* @__PURE__ */ React.createElement("tbody", null, visibleEntries.map((entry) => rowActions(entry))))) : null, data !== null && visibleEntries.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "dsfm-empty" }, /* @__PURE__ */ React.createElement("span", { className: "dsfm-emptyGlyph", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(Icon, { name: "folder", size: 28 })), /* @__PURE__ */ React.createElement("p", { className: "dsfm-emptyTitle" }, emptyTitle), emptyBody !== null ? /* @__PURE__ */ React.createElement("p", { className: "dsfm-emptyBody" }, emptyBody) : null) : null)),
    /* @__PURE__ */ React.createElement("footer", { className: "dsfm-footer" }, /* @__PURE__ */ React.createElement("div", { className: "dsfm-footerInner" }, /* @__PURE__ */ React.createElement(Icon, { name: "info", size: 12 }), /* @__PURE__ */ React.createElement("span", null, t("footerNote")))),
    /* @__PURE__ */ React.createElement("a", { ref: downloadAnchorRef, style: { display: "none" }, "aria-hidden": "true", tabIndex: -1 }),
    /* @__PURE__ */ React.createElement(
      "input",
      {
        ref: uploadInputRef,
        type: "file",
        multiple: true,
        style: { display: "none" },
        onChange: (event) => {
          void handleUploadInput(event);
        },
        disabled: isUploading
      }
    ),
    dialog?.type === "newFile" ? /* @__PURE__ */ React.createElement(
      NameDialog,
      {
        title: t("newFile"),
        label: t("fileName"),
        placeholder: t("fileNamePlaceholder"),
        submitLabel: t("create"),
        onSubmit: (name) => createItem(name, "file"),
        onClose: () => setDialog(null),
        t
      }
    ) : null,
    dialog?.type === "newFolder" ? /* @__PURE__ */ React.createElement(
      NameDialog,
      {
        title: t("newFolder"),
        label: t("folderName"),
        placeholder: t("folderNamePlaceholder"),
        submitLabel: t("create"),
        onSubmit: (name) => createItem(name, "directory"),
        onClose: () => setDialog(null),
        t
      }
    ) : null,
    dialog?.type === "rename" && dialog.entry !== null && dialog.entry !== void 0 ? /* @__PURE__ */ React.createElement(
      NameDialog,
      {
        title: t("rename"),
        label: t("newName"),
        initialValue: dialog.entry.name,
        placeholder: dialog.entry.name,
        submitLabel: t("rename"),
        onSubmit: (name) => renameItem(dialog.entry, name),
        onClose: () => setDialog(null),
        t
      }
    ) : null,
    dialog?.type === "path" ? /* @__PURE__ */ React.createElement(
      NameDialog,
      {
        title: t("goToPath"),
        label: t("pathField"),
        initialValue: dialog.initialValue,
        placeholder: t("pathPlaceholder"),
        submitLabel: t("go"),
        mode: "path",
        onSubmit: submitPath,
        onClose: () => setDialog(null),
        t
      }
    ) : null,
    dialog?.type === "delete" && dialog.entry !== null && dialog.entry !== void 0 ? /* @__PURE__ */ React.createElement(DeleteDialog, { entry: dialog.entry, onConfirm: deleteItem, onClose: () => setDialog(null), t }) : null,
    dialog?.type === "preview" && dialog.entry !== null && dialog.entry !== void 0 ? /* @__PURE__ */ React.createElement(
      PreviewDialog,
      {
        entry: dialog.entry,
        initialMode: dialog.initialMode ?? "view",
        onDownload: (path, name) => void startDownload(path, name),
        onClose: () => setDialog(null),
        onSaved: () => {
          if (currentPathRef.current !== null) {
            void loadList(currentPathRef.current, { resetFilter: false }).catch(() => {
            });
          }
        },
        t
      }
    ) : null,
    toast !== null ? /* @__PURE__ */ React.createElement(
      "div",
      {
        className: cx(
          "dsfm-toast",
          toast.tone === "error" && "dsfm-toastError",
          toast.tone === "success" && "dsfm-toastSuccess"
        ),
        role: toast.tone === "error" ? "alert" : "status"
      },
      /* @__PURE__ */ React.createElement(Icon, { name: toast.tone === "error" ? "warning" : "check", size: 14 }),
      /* @__PURE__ */ React.createElement("span", null, toast.text)
    ) : null
  );
}
var inject = ["slots", "locale"];
function apply(ctx) {
  ctx.effect(() => ctx.locale.register(NS, { en, zh }), "system-file-manager: dictionaries");
  const t = ctx.locale.bind(NS);
  ctx.slots.inject(
    "main",
    () => ctx.slots.register(
      {
        name: "main",
        key: PANEL_ID,
        locale: NS
      },
      FileManagerPage
    )
  );
  ctx.slots.inject(
    "sidebar.panellist",
    () => ctx.slots.register(
      {
        name: "sidebar.panellist",
        id: PANEL_ID,
        order: 5,
        label: () => t("panel"),
        locale: NS
      },
      FilesPanelIcon
    )
  );
}

    return module.exports;
  },
});
