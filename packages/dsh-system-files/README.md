# DSH System Files

[![npm](https://img.shields.io/npm/v/dsh-system-files?color=4D6BFE)](https://www.npmjs.com/package/dsh-system-files)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](../../LICENSE)

A full system file manager for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH), in the left sidebar.

This is a community project and is not affiliated with DeepSeek.

## Features

- **Files page** — browse the host filesystem from the sidebar: breadcrumbs, **Home**, **Root**, **Up**, and **Go to path**; filter the current folder and toggle hidden entries.
- **View** — inline previews for text, images, audio and video; other types show metadata and can be opened/downloaded. Preview dialogs use a compact one-line metadata header (path, size, modified, permissions) so the document, image or media gets almost all of the dialog, while the footer keeps Open in new tab, Download, Edit and Close.
- **Edit** — edit text files in place with conflict detection when the file changed on disk.
- **Manage** — create files and folders, upload from the browser, rename, delete (with confirmation), download a file, or download a whole folder as `.tar.gz`.
- **Open terminal** — each file and folder row gets a terminal button. A folder opens a shell in itself; a file opens a shell in its containing folder. The button appears only when [DSH System Terminal](../dsh-system-terminal/README.md) is installed.
- **Owner-only** — every operation goes through DSH's authenticated owner-only connection fetch channel. No third-party services, no CORS wildcard, no telemetry.

## Install

```bash
dsh plugin --profile web add dsh-system-files
```

Optionally install the Terminal companion for the row action:

```bash
dsh plugin --profile web add dsh-system-terminal
```

Or install by package name in the DSH **Plugins** page. Requires a DSH **Web** profile on **0.2.2-rc.5 or newer** (below 0.3.0). The Files panel is exercised on Linux.

For local development from a checkout of this repository:

```bash
pnpm install
pnpm build
dsh plugin --profile web add link:packages/dsh-system-files
```

## Usage

1. Open **Files** in the left sidebar.
2. Click a folder to enter it; click a file to preview it in the large preview dialog with its metadata in a compact header.
3. Use the row buttons to view, download, open a terminal, rename or delete an item.
4. Use **New file**, **New folder**, and **Upload** in the toolbar to add items to the current folder.
5. In a text preview, choose **Edit**, change the content and press **Save** (or `Ctrl`/`Cmd` + `S`).

## Limits

- Text previews and edits are capped at 2 MiB. Larger text files can still be downloaded; larger binary files can be viewed.
- Uploads are limited to 1 GiB per file.
- A directory listing shows at most 2,000 entries and reports when more exist.
- Folder downloads use the host's `tar` command and produce `.tar.gz`; there is no ZIP writer.
- Regular files and directories are fully supported. Special nodes (sockets, devices) appear in listings but cannot be previewed or downloaded.
- Symlinks are shown and followed for browsing and downloads. Deleting or renaming a symlink acts on the link itself; saving a text file that is a symlink writes to the target.

The terminal button is only rendered for file and directory rows and only when DSH System Terminal is active.

## Security and behaviour

- The plugin runs with the permissions of the Harness process user. **The Files page can read, write, upload, rename and delete anything that user can reach on the host filesystem** — it is a system file manager, not a workspace-scoped browser. Install it only where that access is intended.
- Routes are registered on the shared owner-only fetch channel (`ctx.connection.fetch.register`); non-owner peers cannot reach them.
- Downloads and inline previews are sent with `X-Content-Type-Options: nosniff` and a sandboxed `Content-Security-Policy` so HTML/SVG files opened directly cannot run scripts in the Harness origin.
- Text writes compare the file's modification time and report a conflict instead of silently overwriting a changed file; there is no merge or lock-file handling.
- Removing a folder recurses into it; the confirmation dialog names the folder and warns that its contents will be removed.
- The panel starts in the Harness process's home directory, falling back to `/` if unreadable. **Go to path** accepts any absolute path (or `~`).
- No external network calls, telemetry or credentials.

See the repository [SECURITY.md](../../SECURITY.md) for the trust model and vulnerability reporting.

## Development

`src/client.jsx` is compiled into `client.js` by `scripts/build.mjs` using esbuild, as a `window.__ModuleLoader__` browser module. `react` and `react-dom` are external and provided by DSH. The host half `index.js` uses Node built-ins only and registers `/api/file-manager/*` routes on `ctx.connection.fetch`.

```bash
pnpm install
pnpm --filter dsh-system-files build
pnpm --filter dsh-system-files test
```

Pure path helpers are in `src/paths.js`. See [docs/architecture.md](../../docs/architecture.md) and [docs/testing.md](../../docs/testing.md).

## Verification

Verified in an isolated DSH `0.2.2-rc.5` Web profile on Linux with Playwright and headless Chromium:

- Preview layout **8/8** on the published `0.1.1` package installed from npm: compact one-line metadata header on image and text previews, all metadata visible, image and text content filling ~83% of the dialog, tall editor in edit mode, footer actions intact, narrow 480px viewport usable, no console errors.

## License

MIT © Rohit Bahuguna.
