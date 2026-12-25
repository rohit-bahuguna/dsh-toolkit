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
- Terminals belong to a chat Session. The page remembers the last Session on screen (or uses the most recent non-subagent Session) and stores its generation and pending target folder in local storage.
- Launching from a menu or Files row closes the previous Terminal-page shell, bumps the generation, stores the requested folder for that generation, and once the fresh shell accepts input sends `cd -- '<shell-quoted path>'`. The target is recorded per generation and removed after it is used; reconnects never repeat the command.
- `src/shell-quote.js` isolates POSIX single-quote escaping so it can be unit tested.
- The Files plugin integration is an optional browser bridge: the Terminal plugin publishes `window.__dshToolkitSystemTerminal.openAt(path)` and dispatches `dsh-toolkit:terminal-available` / `dsh-toolkit:terminal-unavailable`; the Files plugin hides its terminal button when that bridge is absent. A legacy `system-terminal:open-at` event listener remains so an older Files plugin copy keeps working.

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

All filesystem work uses Node built-ins with the Harness process user's permissions. The browser half (`src/client.jsx`) owns the UI, dialogs, drag-free uploads and previews; it talks only to those owner-only routes. Text previews and inline media are served with `nosniff` and a sandboxed `Content-Security-Policy` so HTML/SVG cannot run in the Harness origin.

The Files plugin's terminal button calls the optional Terminal bridge described above instead of dispatching DOM events directly in new releases. If Terminal is not installed the button is not rendered.

## Build and release

- `pnpm build` runs each package's `scripts/build.mjs`, which uses esbuild with `react`/`react-dom` external (resolved by DSH's browser module loader) and bundles xterm into the Terminal client. Output is wrapped for `window.__ModuleLoader__.load({ id, factory })`.
- `client.js` is committed and published. CI rebuilds and fails on drift (`git diff --exit-code`).
- `pnpm check:pack` runs `npm pack --dry-run` and asserts required files are present and tests are absent.
- Packages are published to the public npm registry at the same version as the repository tag; community index listing is handled separately through the Open Plugin Market.

## Trust boundaries

- Both plugins are owner-only and rely on DSH's authenticated browser connection. Neither opens a network listener or sends telemetry.
- The Files plugin intentionally exposes the host filesystem; the Terminal plugin intentionally exposes a real shell. Both run with the host user's privileges and are documented as such in `SECURITY.md`.
- Browser code must not import Node built-ins; host code must not trust browser-supplied paths for authorization decisions (authorization is the owner-only connection itself, and path validation is aimed at input correctness, not privilege separation).
