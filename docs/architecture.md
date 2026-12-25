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

## Build and release

- `pnpm build` runs each package's `scripts/build.mjs`, which uses esbuild with `react`/`react-dom` external (resolved by DSH's browser module loader) and bundles xterm into the Terminal client. Output is wrapped for `window.__ModuleLoader__.load({ id, factory })`.
- `client.js` is committed and published. CI rebuilds and fails on drift (`git diff --exit-code`).
- `pnpm check:pack` runs `npm pack --dry-run` and asserts required files are present and tests are absent.
- Packages are published to the public npm registry at the same version as the repository tag; community index listing is handled separately through the Open Plugin Market.

## Trust boundaries

- Both plugins are owner-only and rely on DSH's authenticated browser connection. Neither opens a network listener or sends telemetry.
- The Files plugin intentionally exposes the host filesystem; the Terminal plugin intentionally exposes a real shell and folder-picker file actions. Both run with the host user's privileges and are documented as such in `SECURITY.md`.
- Browser code must not import Node built-ins; host code must not trust browser-supplied paths for authorization decisions (authorization is the owner-only connection itself, and path validation is aimed at input correctness, not privilege separation).
