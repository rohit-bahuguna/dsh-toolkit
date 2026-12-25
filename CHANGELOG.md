# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
