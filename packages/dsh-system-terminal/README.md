# DSH System Terminal

[![npm](https://img.shields.io/npm/v/dsh-system-terminal?color=4D6BFE)](https://www.npmjs.com/package/dsh-system-terminal)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](../../LICENSE)

A real Linux terminal page for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH), in the left sidebar directly below **Files**. It manages several terminals in one page with a Terminals list and folder chooser.

This is a community project and is not affiliated with DeepSeek.

## Features

- **VS Code-style terminal manager** — a right-hand **Terminals** list shows every terminal open in the page. Click a row to switch; each terminal keeps its own shell, working directory and running commands while hidden.
- **New terminal with a folder chooser** — **+** in the Terminals list (or **New terminal** in the empty state) opens a folder picker. Use **Home**, type a path and press **Go**, walk folders by clicking rows, then **Open in this folder**. Files in the folder are listed alongside folders with their sizes.
- **Create and upload in any folder** — while browsing in the picker, use **New file** or **New folder** to create an empty item in that folder, **Upload files** to upload one or more browser files (up to 1 GiB each), or **Upload folder** to upload a folder with its nested files. Uploaded files get a unique numbered name instead of overwriting an existing file; an uploaded folder gets a unique numbered folder name. Nested subfolders are recreated, while empty subfolders are skipped by the browser.
- **Many folders at once** — terminals opened from a workspace **⋯ → Open terminal** menu or from a **Files** row terminal icon are added to the same list as fresh shells in that folder, without closing the others.
- **Kill one or kill all** — each row has an **×** kill button; the header has a trash button for **Kill all terminals** with a confirmation showing the count. Terminals in DSH's right sidebar are not affected.
- **Real PTY shell** — a genuine Linux terminal running `bash` on the DSH host. `whoami`, `pwd`, `tty`, `vim`, `htop`, colours, signals and interactive prompts behave normally.
- **Runs on the Harness host** with the Harness process user's permissions (including whatever `sudo`, Docker or other tools that account has).
- **Per-chat lists** — terminals belong to a chat Session. Switching chats shows that chat's list; the header shows `for <session>`.
- **Persistent while the Host runs** — the list and active selection survive a browser reload, and each terminal reattaches to its shell process and screen, including output produced while it was hidden. Processes survive browser reloads, not a Harness restart; use `tmux` for that.
- **Follows DSH** — light/dark theme, terminal font family and size, and viewport resizing via xterm.js and the fit addon.
- **Copy and paste** — `Ctrl+Shift+C` copies the selection; `Ctrl+Shift+V` pastes into the shell (`Ctrl+C`/`Ctrl+V` remain shell shortcuts).
- **Recovery** — reconnect for a dropped attachment; a missing or exited terminal can be closed or replaced; clear states for limits and errors.
- **Upgrade path** — an old single-terminal saved binding is adopted as the first row of the new list, still attached to the same live shell.

## Install

```bash
dsh plugin --profile web add dsh-system-terminal
```

Or install by package name in the DSH **Plugins** page. Requires a DSH **Web** profile on **0.2.2-rc.5 or newer** (below 0.3.0). Tested on Linux only.

For local development from a checkout of this repository:

```bash
pnpm install
pnpm build
dsh plugin --profile web add link:packages/dsh-system-terminal
```

## Usage

1. Open **Terminal** in the left sidebar (under **Files**).
2. With no terminals open, click **New terminal**, choose a folder, then **Open in this folder**.
3. In the folder picker, use **New file**, **New folder**, **Upload files** or **Upload folder** to add items to the folder currently shown. Then choose **Open in this folder** to start a shell there.
4. With terminals open, use **+** in the **Terminals** header to add another; click a row to switch; click **×** on a row to kill it.
5. Use **Kill all terminals** (trash icon in the header) to stop every terminal in this page after confirmation.
6. From a workspace row use **⋯ → Open terminal**, or in **Files** use the terminal icon on a folder/file row to add a terminal in that folder (a file opens its containing folder).
7. To keep work running across a Harness restart, run it inside `tmux` and reattach with `tmux attach` after the restart.

## How it works

The browser plugin uses the built-in `ctx.webTerminals` client service (from `@deepseek-ai/dsh-api-terminal-controller`) to create, attach to, write to, resize and close user terminals. Each entry in the page's list is an independent terminal occurrence with its own saved identity; the Host terminal controller owns the real PTY through `node-pty`.

The Host half (`index.js`) registers owner-only routes on DSH's authenticated connection fetch channel for the folder picker's file actions: `GET /api/system-terminal/list`, `POST /api/system-terminal/create` and `POST /api/system-terminal/upload` (streaming, max 1 GiB per file). Listing includes folders and regular files; create writes an empty file or folder with exclusive creation; upload preserves nested relative paths and picks numbered names rather than overwriting. All filesystem work uses Node built-ins with the Harness process user's permissions.

Terminal entries are stored as `{ id, title, folder, applied }` under `system-terminal:terminals:<sessionId>` in browser local storage, with the active id under `system-terminal:active:<sessionId>`. A new entry applies its folder once, when its shell becomes writable, using `cd -- '<shell-quoted path>'`; the applied flag prevents the command from repeating on reload or reconnect. The folder chooser lists folders and files and performs its create/upload actions through `/api/system-terminal/*` on the same authenticated connection; it no longer depends on the workspace directory service.

Entry points:

- Workspace **⋯** menu: **Open terminal** is registered through the built-in `contextMenus` service for the `workspace` target (order 250, between _Show in folder_ and _Delete workspace_), with an icon on `contextMenu.icon`.
- **Files** integration: when this plugin is active it exposes a small browser bridge (`window.__dshToolkitSystemTerminal.openAt(path)`) and fires `dsh-toolkit:terminal-available` / `dsh-toolkit:terminal-unavailable`. The Files plugin shows its terminal buttons only while that bridge exists and calls it to add a terminal in the chosen folder. This plugin also listens for the legacy `system-terminal:open-at` DOM event used by older Files releases.
- Inactive rows stay alive in the Host while their view is unmounted. If the shared terminal controller releases a window hold during another terminal's allocation or close, the active pane reattaches automatically; this is view recovery, not a new Host terminal.

## Limits

- Up to **8 retained terminals per chat Session** by default (the terminal controller's `maxTerminals`). This includes terminals opened from the right sidebar and this page. Close unused rows to free quota.
- The active terminal is attached and receives output; inactive terminals keep running on the Host and their screen recovers when selected. The Host retains a bounded 1,000-row screen history.
- **Kill all terminals** and row **×** affect only this page's list; terminals in the built-in right sidebar are separate.
- **File actions** are limited to listing, creating empty files/folders, and uploading. The picker does not preview, edit, rename, delete or download files; use the Files plugin for those. Each upload is capped at **1 GiB per file**. Folder uploads recreate nested files but browsers do not expose empty folders through the folder picker, so empty subfolders are skipped. A directory listing shows at most 2,000 items and reports when more exist.
- Shell processes stop when the Harness Host stops (unless run under `tmux`). A browser reload or switching to Files and back does not stop them.
- Each entry belongs to the chat Session shown in the header; another chat has a separate list. Launching from a workspace or Files uses the currently bound Session for ownership and `cd`s the shell into the chosen folder without changing the Session's recorded working directory.
- This is a text terminal, not a desktop. Browser shortcuts such as `Ctrl+W` / `Ctrl+T` still belong to the browser. Touch keyboards work but are less comfortable.
- The terminal inherits the Harness process user's permissions, not a separate sandbox.

## Security

DSH System Terminal opens a **real shell as the user running DSH**. It inherits that account's privileges and tools, including `sudo` or Docker access when configured. Anyone who can use the authenticated Harness profile can run commands through it.

- The plugin adds **no new network listener** and sends no telemetry. Terminal calls go through DSH's authenticated, owner-only terminal Remote gateway; folder listing, creation and uploads use owner-only routes on DSH's authenticated connection fetch channel, with the Harness process user's filesystem permissions. The folder picker can therefore write anywhere that account can reach.
- Terminal content is never added to the model's context by this plugin.
- Closing or killing a terminal asks the controller to end its process; observable cleanup happens in the background while the row is removed immediately.
- Keep Harness access protected (for example with Cloudflare Access or a private network) and do not expose a profile with this plugin to untrusted users.

See the repository [SECURITY.md](../../SECURITY.md) for the full trust model and vulnerability reporting.

## Development

`src/client.jsx` is compiled into `client.js` by `scripts/build.mjs` using esbuild. `react` and `react-dom` are external (provided by DSH's browser module loader); `@xterm/xterm` and `@xterm/addon-fit` are bundled along with their CSS. Pure helpers live in `src/shell-quote.js`, `src/theme.js`, `src/picker-helpers.js` and `src/host-paths.js`. Host routes live in `src/host.js` and are re-exported by `index.js`.

```bash
pnpm install
pnpm --filter dsh-system-terminal build
pnpm --filter dsh-system-terminal test
```

See [docs/architecture.md](../../docs/architecture.md) and [docs/testing.md](../../docs/testing.md).

## Verification

Verified in an isolated DSH `0.2.2-rc.5` Web profile on Linux with Playwright and headless Chromium:

- Multi-terminal UI **25/25**: empty state; folder picker (Home, typed Go, row navigation, open); workspace menu and Files actions append terminals; hidden output persists; switching preserves PIDs and environment; row kill; Kill all confirmation and process cleanup; cancelled picker adds nothing; no console errors.
- Folder picker file actions **17/17** (on the published 0.3.0 package installed from npm in a fresh isolated profile): New file and New folder on disk and in the list; invalid-name validation; Escape closes only the name dialog; duplicate folder error; upload one file, duplicate file numbered name, multiple files; folder upload with nested files, empty subfolders skipped, duplicate folder numbered name; browsing uploaded folders; terminal opens in the folder and sees created/uploaded items; no unexpected console errors.
- Core regression **18/18**: real bash as the DSH user in the Session folder; `vim` save; `htop`; ANSI colours; resize; light/dark theme; two terminals in different folders; reload reattaches both PIDs and rows; shell exit; Close terminal; row kill; no console errors.
- Legacy migration **7/7**: old single-terminal binding is adopted with the same live PID and folder; persists as the new list; killing it prevents resurrection after reload.
- Unit tests for shell quoting, picker helpers, host path guards, host route create/list/upload integration (including traversal rejection) and package metadata run in CI.

## License

MIT © Rohit Bahuguna. Third-party notices are in [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md).
