# Architecture

DSH Toolkit packages are DeepSeek Harness **plugin bundles**. Each package contains a host half (Node ESM), a browser half (a `window.__ModuleLoader__` bundle) and a `cordis.patch.yml` layer that inserts the host plugin into the composed profile.

## Package manifest

Each plugin's `package.json` declares:

- `dsh.bundle.patch`: the profile patch layered in when the bundle is enabled.
- `dsh.client`: browser metadata (`platform: web`, eager loading, and the DSH client packages whose services the bundle consumes).
- `exports.` and `exports."./client"`: host entry and browser entry.
- `engines.dsh`: the compatible DSH version range (`>=0.2.2-rc.5 <0.3.0` for this release).
- `files`: explicit publish allow-list, including the prebuilt `client.js`.

## DSH System Terminal

```text
browser: xterm.js + FitAddon + src/theme.js
   │  ctx.webTerminals.view(sessionId, key, contentId)   (built-in terminal controller)
   │  stream frames / input / resize / retention
   ▼
DSH host terminal controller ── real PTY (node-pty) ── bash / user shell
```

The plugin does not spawn processes itself. It reuses DSH's built-in user-terminal controller (`@deepseek-ai/dsh-api-terminal-controller`) and `@deepseek-ai/dsh-terminal-panel`/controller composition, so authentication, owner scoping, process cleanup and screen retention stay in the Harness.

- `src/client.jsx` registers the `main` panel and `sidebar.panellist` entry, renders xterm with the app theme, and exposes the workspace-target context menu item through `contextMenus`.
- Each chat Session owns a list of terminal occurrences in browser storage: `system-terminal:terminals:<sessionId>` holds `{ id, title, folder, applied }` entries and `system-terminal:active:<sessionId>` holds the selected id. Every entry is an independent `TerminalView` created through `ctx.webTerminals`; an inactive row unmounts its xterm view while the Host shell keeps running. The folder of a new entry is applied once, when its shell becomes writable, with `cd -- '<shell-quoted path>'`; the `applied` flag prevents the command from repeating on reload or reconnect. Legacy single-terminal generation/target keys are migrated into the first list row.
- The folder chooser lists folders and files, creates empty files/folders and uploads files or folder trees through owner-only routes on DSH's authenticated connection fetch channel (`src/host.js`, mounted by `index.js`): `GET /api/system-terminal/list`, `POST /api/system-terminal/create` and `POST /api/system-terminal/upload` (streaming, max 1 GiB per file, numbered names for collisions, nested paths for folder uploads). It no longer uses `ctx.uiWorkspace.listDirectory`.
- `src/shell-quote.js` isolates POSIX single-quote escaping; `src/picker-helpers.js` isolates picker name/folder-upload helpers and `src/host-paths.js` isolates host path validation so they can be unit tested.
- The Files plugin integration is an optional browser bridge: the Terminal plugin publishes `window.__dshToolkitSystemTerminal.openAt(path)` and dispatches `dsh-toolkit:terminal-available` / `dsh-toolkit:terminal-unavailable`; the Files plugin shows its terminal button only while that bridge exists and calls it to append a terminal. A legacy `system-terminal:open-at` event listener remains so an older Files plugin copy keeps working.

### Terminal file-action routes

The Host half of the Terminal bundle registers these routes on DSH's owner-only connection fetch channel:

| Route                         | Method | Purpose                                                                 |
| ----------------------------- | ------ | ----------------------------------------------------------------------- |
| `/api/system-terminal/list`   | GET    | List folders and files in a directory (capped at 2,000)                 |
| `/api/system-terminal/create` | POST   | Create an empty file or a folder (exclusive creation)                   |
| `/api/system-terminal/upload` | POST   | Stream a file, or a relative file path inside a folder tree (max 1 GiB) |

All filesystem work uses Node built-ins with the Harness process user's permissions. Uploads validate every relative path segment, reject traversal and never overwrite an existing file.

## DSH System Files

The host half registers authenticated routes on DSH's owner-only fetch channel (`ctx.connection.fetch.register`) under `/api/file-manager/*`:

| Route      | Method | Purpose                                    |
| ---------- | ------ | ------------------------------------------ |
| `list`     | GET    | List a directory (capped at 2,000 entries) |
| `read`     | GET    | Read a text preview / file metadata        |
| `download` | GET    | Stream a file or folder tarball            |
| `create`   | POST   | Create a file or directory                 |
| `write`    | POST   | Save a text file with conflict detection   |
| `rename`   | POST   | Rename an item                             |
| `delete`   | POST   | Delete a file or directory tree            |
| `upload`   | POST   | Stream an upload (max 1 GiB)               |

All filesystem work uses Node built-ins with the Harness process user's permissions. The browser half (`src/client.jsx`) owns the UI, dialogs, drag-free uploads and previews; it talks only to those owner-only routes. The preview dialog uses a dedicated tall layout (class `dsfm-modalPreview`) with a compact one-line metadata strip and a flexible content area so the file view takes the remaining height. Text previews and inline media are served with `nosniff` and a sandboxed `Content-Security-Policy` so HTML/SVG cannot run in the Harness origin.

The Files plugin's terminal button calls the optional Terminal bridge described above instead of dispatching DOM events directly in new releases. If Terminal is not installed the button is not rendered.

## DSH System Code

DSH Code is a workbench for the active chat session's workspace. It has a Host half for
workspace-confined files, search, Git, previews, local editor assets and invalidation
events, and a browser half that renders the workbench in four placement shells.

### Host half

- `index.js` re-exports `src/host/index.js`. The plugin injects `connection` and optionally
  consumes `webServer` through `ctx.inject` to serve asset, preview and event streams.
- JSON methods are registered with `ctx.connection.fetch.register` on the owner-only
  connection fetch channel under `/api/dsh-code/<method>`. DSH 0.2.2-rc.5 mounts the Fetch
  registry below `/api`, so the browser calls `/api/dsh-code/<method>`. Methods cover
  workspace info; filesystem listing/read/save/create/mkdir/rename/delete/find; search
  query/replace; and Git status/diff/stage/unstage/discard/commit/log/show/branches/
  branch-create/branch-switch/fetch/pull/push. Every request uses a streaming JSON body
  capped at 4 MiB and returns the shared success/error envelope from `src/host/wire.js`.
- Streaming routes are registered on the optional Web server and gated per request by
  `ctx.connection.admit(req)` with owner-only admission: `GET /dsh-code/events` (SSE
  invalidations), `/dsh-code/monaco/*` and `/dsh-code/pdfjs/*` (local editor and PDF
  viewer assets), `GET /dsh-code/preview/file`, `GET /dsh-code/download`, and
  `POST /dsh-code/upload` (streaming, 100 MiB cap, overwrite confirmation). The SSE route
  closes per-client watchers on disconnect and when the plugin disposes.
- `src/host/workspace.js` resolves the workspace host-side. A live session prefers DSH's
  effective working directory; an inactive session falls back to its persisted header. A
  missing, unreadable or non-directory workspace returns `workspace-unavailable`.
- `src/host/paths.js` and `src/host/walk.js` enforce workspace confinement. Paths reject
  traversal, absolute paths, backslashes, NUL bytes and symlink escapes; writes reject
  workspace-root targets and symlink destinations; the fixed ignore list hides
  `node_modules`, `dist`, `build`, `.next`, `coverage`, `.cache` and `.git` while
  allowing hidden files such as `.env` (except Git internals). Directory listing,
  recursive find and search caps live in `src/shared/protocol.js`.
- `src/host/files.js`, `src/host/search.js` and `src/host/wire.js` implement listing,
  revision-checked saves and replacements, create/rename/delete/find, streaming uploads
  and downloads, and error mapping. Revisions preserve BOM, CRLF/LF endings and file mode
  where a save does not change them. Unexpected host errors are logged server-side and
  never leak raw messages to the browser.
- `src/host/git.js` runs Git as argument arrays (no shell) with local and network
  timeouts, output caps and a sanitized remote-path mapping. `src/shared/git-status.js`
  parses porcelain v2 into staged/unstaged/conflict/untracked groups. Status and diff map
  workspace paths through the repository root, discover nested repositories and use an
  outer repository when the workspace is a subdirectory. Stage/commit refuse changes
  outside the workspace; unstage uses `git reset -q HEAD --`; branch switching refuses a
  dirty tree; pull is fast-forward only; fetch/pull/push never expose credentials.
- `src/host/http.js`, `src/host/assets.js`, `src/host/previews.js`,
  `src/host/events.js` and `src/host/pdf-viewer.html` implement authentication helpers,
  local Monaco/PDF.js assets, previews, streaming and recursive debounced file events.
  Monaco and PDF.js assets are served only from their packaged `vs/` and viewer/build/
  cmaps/standard-fonts/image-decoder directories; the PDF viewer uses a nonce-based CSP.
  Previews are limited to images, SVG and PDF, with sandboxed CSP and `nosniff`; Markdown
  is rendered in the browser and sanitized.
- Runtime npm dependencies are `monaco-editor` and `pdfjs-dist` on the Host. `marked`,
  `DOMPurify`, `@xterm/xterm` and `@xterm/addon-fit` are dev dependencies bundled into
  `client.js`; React and ReactDOM remain external and come from DSH's browser loader.

### Client half

- `src/client/index.jsx` registers the Code sidebar panel, an official right-sidebar tab
  type, a full-workbench overlay, a bottom-slot drawer and the workspace launcher. It
  injects DSH's slots, sidebar/right-sidebar and layout services, the session controller,
  the sidebar terminal bridge and the terminal controller, and initializes terminal tab
  retention for the bottom panel.
- `src/client/placement.jsx` provides the four shells from one shared workbench: A through
  the official right-sidebar tab, B as a fixed floating frame with drag, edge/corner
  resize and a minimize/restore pill, C in DSH's public `shell.bottom` slot, and D as a
  full-viewport layer driven by `?dsh-code=open&session=<id>&tab=1`. At widths of 1024 px
  and below A and C use a full-height layer with Close and Open in new tab controls.
  Placement switching, pop-out and tab creation ask the shared dirty-draft flow first.
- `src/client/app.jsx` is the workbench: top bar, activity bar, Explorer/Search/Source
  Control views, editor area, bottom Terminal/Problems panels, status bar, toasts, context
  menus, Quick Open, Command Palette and dialogs. Keyboard shortcuts are captured at the
  workbench root; Ctrl/Cmd+B toggles the sidebar, Ctrl/Cmd+J the bottom panel,
  Ctrl/Cmd+P Quick Open, Ctrl/Cmd+Shift+P the palette, Ctrl/Cmd+S saves, Ctrl/Cmd+G goes
  to a line (Monaco handles it while the editor is focused), Ctrl/Cmd+Shift+G focuses
  Source Control, F8/Shift+F8 move through diagnostics and F7/Shift+F7 through diff
  changes. Status-bar error/warning counts and the Show Problems, Format Document and
  next/previous problem commands use the active editor and diagnostics state.
- `src/client/session.js` is the per-session store for tabs, per-pane active tabs, split
  layout, stale flags, repository selection and commit message. Document flows in
  `src/client/documents.js` open files, diffs, commit detail and previews, close dirty
  tabs safely, refresh open tabs/diffs/previews after invalidation and handle save
  conflicts with explicit Overwrite/Reload/Cancel choices. `src/client/editor-models.js`
  caches one Monaco model per tab and tracks saved versions so drafts survive tab and
  placement changes. Model URIs are scoped by session so the TypeScript worker can resolve
  relative imports across open tabs; `src/client/editor-status.js` exposes cursor positions
  and `src/client/editor-registry.js` exposes the mounted pane editor to commands.
- `src/client/monaco.js` loads the local AMD bundle and language workers, configures
  JavaScript/TypeScript compiler options (JSX, allowJs, ESNext modules and Node module
  resolution), JSON validation and the DSH light/dark theme, and sets the shared font.
  `src/shared/problems.js` normalizes marker severities, locations and ordering;
  `src/client/diagnostics.js` collects markers for open file models and refreshes on
  Monaco marker changes. The Problems panel and status bar consume that state.
  Monaco language workers (`typescript`, `json`, `css`, `html`) are served from the
  same local Monaco package as the editor and never from a CDN. `src/client/markdown.js` renders with marked,
  escapes raw HTML, blocks external images, routes local images through the authenticated
  preview endpoint and sanitizes with DOMPurify. `src/client/git.js` and
  `src/client/git-actions.js` implement Source Control state, history, branches and sync.
  `src/client/terminal-retention.js` merges the bottom panel's terminal tabs with the
  official sidebar terminal's retained tabs.
- `src/client/events.js` subscribes to `/dsh-code/events` and refreshes on focus. On an
  SSE failure it falls back to five-second polling, retries SSE with exponential backoff
  and returns to SSE (and stops polling) after reconnect. With auto refresh off, events only
  mark the workbench stale until the user refreshes. Effects clean up SSE watchers and
  timers when the workbench unmounts (closed tab, hidden floating window, closed workbench),
  and the subscription pauses while the browser document is hidden.
- `src/client/settings.js` owns browser-local settings and geometry. File operations,
  search, diffs and Git actions follow the current view's state; clean open tabs refresh
  after invalidations, while dirty drafts and conflict states are protected.

### Settings, limits and compatibility

- Settings persist under `dsh-code:settings:v1`: placement (`dock` default, `floating`,
  `drawer`, `tab`), diff style (`auto`/`inline`/`split`), font size 10–24, word wrap
  on/off, auto refresh, sidebar visibility/width, bottom-panel visibility/height, drawer
  height and floating geometry. Invalid fields fall back individually; a corrupt document
  falls back entirely. Open workbenches offer Apply now or Later after a placement change.
- Placement B and C geometry persists. DSH 0.2.2-rc.5 owns the official right-sidebar
  width preference and resets it on reload, so the stored `dockWidth` does not drive the
  dock's live width yet.
- All client-visible copy is English and lives in `src/client/strings.js`; a test rejects
  CJK characters in client, host and shared source. The shell uses DSH theme tokens for
  light and dark surfaces. No CDN or external network asset is used by the workbench.
- Language intelligence comes from Monaco's built-in browser workers for JavaScript/
  TypeScript, JSON, CSS/SCSS/Less and HTML. Diagnostics are collected for open file models
  only; project-wide indexing, external language servers (LSP) and a debugger are not part
  of this increment.

## Build and release

- `pnpm build` runs each package's `scripts/build.mjs`, which uses esbuild with `react`/`react-dom` external (resolved by DSH's browser module loader). The Terminal client bundles xterm; the Code client bundles its own code plus xterm, marked and DOMPurify, and receives React from DSH. Monaco Editor and PDF.js are served as local Host assets from runtime dependencies. Output is wrapped for `window.__ModuleLoader__.load({ id, factory })`.
- `client.js` is committed and published. CI rebuilds and fails on drift (`git diff --exit-code`); the root `check:built` script covers all three packages' client bundles.
- `pnpm check:pack` runs `npm pack --dry-run` and asserts required files are present and tests are absent.
- Packages are published to the public npm registry at the same version as the repository tag; community index listing is handled separately through the Open Plugin Market.

## Trust boundaries

- All plugins are owner-only and rely on DSH's authenticated browser connection. None opens a network listener or sends telemetry.
- The Files plugin intentionally exposes the host filesystem; the Terminal plugin intentionally exposes a real shell and folder-picker file actions. Both run with the host user's privileges and are documented as such in `SECURITY.md`.
- DSH Code resolves its workspace from the active session and confines filesystem, search and Git operations to that workspace through `src/host/paths.js` and repository mapping in `src/host/git.js`. Its JSON routes, asset streams, preview/download/upload routes and SSE endpoint are gated by the owner-only DSH connection; Git runs as argument arrays without a shell. Previews and Markdown sanitization keep untrusted content off the Harness origin.
- Browser code must not import Node built-ins; host code must not trust browser-supplied paths for authorization decisions (authorization is the owner-only connection itself, and path validation is aimed at input correctness, not privilege separation).
