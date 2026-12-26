# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [dsh-system-code 0.2.0] - 2026-12-26

### Added

- `dsh-system-code`: built-in language intelligence from local Monaco workers for JavaScript/TypeScript, JSON, CSS/SCSS/Less and HTML, including JavaScript/TypeScript compiler settings and cross-file resolution among open files.
- `dsh-system-code`: a Problems tab in the bottom panel with error/warning counts, click-to-open diagnostics, F8/Shift+F8 navigation, status-bar counts and a Show Problems command.
- `dsh-system-code`: Format Document for JavaScript/TypeScript, JSON, CSS/SCSS/Less and HTML files via the command palette, with Shift+Alt+F listed in settings.

### Changed

- `dsh-system-code`: open-file Monaco models now use session-scoped URIs so the TypeScript worker resolves relative imports across open tabs; diagnostics, navigation and formatting remain local to the extension and open files.

## [dsh-system-code 0.1.2] - 2026-12-26

### Fixed

- Plugin details: restore the MIT copyright footer (`Rohit Bahuguna`) in the packaged README so the Harness plugin details page shows the author.

## [dsh-system-code 0.1.1] - 2026-12-26

### Fixed

- Package README: restore the complete README with known limitations, development/test commands and third-party attribution in the published package.

## [dsh-system-code 0.1.0] - 2026-12-26

### Added

- `dsh-system-code` 0.1.0: a VS Code-style workbench beside the chat for the active DSH workspace.
  - **Shell and placements:** Code sidebar entry, official right-side dock (default A), movable/resizable floating window (B) with minimize/restore, bottom drawer (C), separate tab (D), narrow-screen fallback, persisted settings, geometry, light/dark DSH themes, focus-trapped dialogs, English-only copy and keyboard shortcuts.
  - **Explorer and editing:** lazy workspace tree with ignored directories and symlink markers; file/folder create, rename, delete, upload/download; per-tab local Monaco models with BOM/CRLF and revision tracking; read-only binary, oversized and unsupported-encoding states; save conflict protection; safe draft prompts for close, placement change and tab switch.
  - **Search and navigation:** workspace search with case/whole-word/regex and include/exclude filters, cancellation and revision-checked replace; Quick Open; Command Palette; split editor; go-to-line.
  - **Source Control and Git:** multi-repository discovery, grouped working-tree status, staged/unstaged/commit/untracked diffs, inline and side-by-side modes, binary/oversized notices, commit history and detail; stage/unstage/discard/stage-all/commit, branches, fetch, fast-forward-only pull and push with confirmations. Git runs as argument arrays without a shell; dirty branch switching and out-of-workspace staging are refused.
  - **Terminal and previews:** bottom panel reuses DSH's official terminal controller at the workspace root; sanitized Markdown, image, SVG and local PDF.js previews; external assets are not fetched.
  - **Host and safety:** owner-only JSON and streaming routes, workspace-confined filesystem and Git path mapping, size/time caps, local Monaco and PDF.js assets, no telemetry or external services, and no runtime install scripts.
  - **Tests:** Node unit/integration tests for path guards, filesystem/search APIs, Git integration against a local bare remote, settings, protocol envelopes and reconnect/fallback behavior, plus isolated packed-tarball browser end-to-end checks for all seven phases.

## [0.3.0] - 2026-12-25

### Added

- `dsh-system-terminal` 0.3.0: the folder picker now lists files as well as folders and can create a new file or folder and upload files or a whole folder (with nested files) in any folder it is browsing. File uploads use numbered names instead of overwriting, and uploads are capped at 1 GiB per file. The picker uses owner-only `/api/system-terminal/list`, `create` and `upload` routes on DSH's authenticated connection instead of the workspace directory service.

## [0.1.1] - 2026-12-25

### Changed

- `dsh-system-files` 0.1.1: the preview dialog for every file type now uses a compact single-line metadata header (path, size, modified, permissions) and a full-height flexible content area, so images, documents, text and media get most of the dialog while the existing footer actions stay unchanged.

## [0.2.0] - 2026-12-25

### Added

- `dsh-system-terminal`: multi-terminal page with a **Terminals** list to switch between independent shells, each keeping its own process, working directory and screen while hidden.
- `dsh-system-terminal`: folder picker for new terminals (Home, typed path, folder rows, **Open in this folder**), per-row kill, and **Kill all terminals** with confirmation.
- `dsh-system-terminal`: per-chat persisted terminal lists and active selection; old single-terminal bindings migrate into the new list without losing the live shell.

### Changed

- `dsh-system-terminal`: workspace and Files launch actions now **append** terminals to the list instead of replacing the current shell; each terminal applies its requested folder once when its shell becomes writable.
- `dsh-system-terminal`: Files integration now uses the optional browser bridge and availability events; the legacy `system-terminal:open-at` event is still supported.

## [0.1.0] - 2026-12-25

First public release.

### Added

- `dsh-system-terminal`: real PTY terminal in the left sidebar, persistent across page reloads, xterm.js rendering, light/dark theme support, resize, copy/paste chords, reconnect/exit/missing recovery, and one-time `cd` into a requested folder.
- `dsh-system-terminal`: **Open terminal** item in every workspace's three-dot menu, plus a browser bridge for the Files manager.
- `dsh-system-files`: system file manager in the left sidebar with browse, preview, edit, upload, download, rename and delete actions.
- `dsh-system-files`: terminal button on file and folder rows; shown only when `dsh-system-terminal` is installed.
- Open-source repository setup: MIT license, third-party notices, unit/metadata tests, ESLint/Prettier, CI, GitHub Pages website, security and contribution policies.
