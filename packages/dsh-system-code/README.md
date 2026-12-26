# DSH System Code

A VS Code-style workbench beside the chat for DeepSeek Harness (DSH). It works on the active chat session's workspace and is designed to show uncommitted changes and diffs without leaving the Harness.

> **Status: v1.0, version 0.2.0, published on npm.** Install with `dsh plugin --profile web add dsh-system-code`.

## What DSH Code provides

- A **Code** entry in the DSH sidebar (the workbench itself is branded DSH Code).
- **Placements A–D** from one workbench: the official right-side dock (default), a movable/resizable floating window, a bottom drawer and a separate browser tab. An open workbench offers **Apply now** or **Later** when placement changes; tab placement opens the active chat session only after unresolved drafts are handled.
- **Workspace Explorer** with lazy folder loading, deterministic ordering, hidden files, a fixed ignored-directory list, symlink markers, truncation notices, file/folder create, rename, delete, upload and download.
- **Local Monaco editing** for UTF-8 text up to 2 MiB, with per-tab models, undo/redo, Find, Save, conflict detection, BOM/CRLF preservation, read-only states for binary/oversized/unsupported-encoding/symlink files, and safe draft prompts before closing or changing placement.
- **Language intelligence and diagnostics** from local Monaco workers for JavaScript/TypeScript, JSON, CSS/SCSS/Less and HTML: JavaScript/TypeScript suggestions, hover, navigation and Format Document; JavaScript/TypeScript diagnostics; JSON and CSS syntax diagnostics; a Problems panel with click-to-open navigation, error/warning counts in the status bar, F8 / Shift+F8 problem navigation and a Show Problems command. Models for open files share a session-scoped URI space so TypeScript relative imports resolve across open tabs. All assets are local; no external language server or network service is used.
- **Search and replace** across the workspace with case, whole-word, regular-expression, include and exclude glob options, cancellation, result caps, revision-checked replacements and an explicit confirmation.
- **Source Control** with a repository selector for nested repositories, grouped status (Conflicts, Staged Changes, Changes, Untracked Files), whitespace-aware diffs, inline and side-by-side modes, binary/oversized notices, commit history, commit detail and Parent/Commit diffs.
- **Git actions** with explicit confirmations: stage, unstage, discard, Stage All, Unstage All, commit, branch creation/switch, fetch, fast-forward-only pull and push. Stage/commit refuses to include changes outside the workspace, dirty branch switching is refused, and no Git operation runs through a shell.
- **Quick Open, Command Palette and Split Editor**. Quick Open searches workspace files; the palette exposes editor, layout, view and Git commands; two editor panes can be split vertically or horizontally.
- **Bottom terminal panel** that reuses DSH's official user-terminal controller at the workspace root and cooperates with the official sidebar terminal's tab retention.
- **Previews** for Markdown (sanitized), raster images, SVG images and PDF (local PDF.js viewer with page and zoom controls). Markdown raw HTML is escaped, external images are blocked, external links open with `noopener noreferrer`, local images use the authenticated preview route and workspace links open inside the workbench.
- **English-only UI** with light and dark DSH themes, accessible controls, focus-trapped dialogs, keyboard shortcuts and a Settings/About dialog.

## Requirements and installation

- A DeepSeek Harness **Web** profile on **DSH 0.2.2-rc.5 or newer** and below 0.3.0.
- A DSH Web build that includes the injected client services declared in this package's `dsh.client.inject`: sidebar and layout UI, the official sidebar terminal bridge, the session controller and the terminal controller. These are part of the tested DSH Web bundle.
- Node.js 24+ and pnpm 12+ are required only to build from source or run the Node tests.

Install the published package through the DSH plugin manager:

```bash
dsh plugin --profile web add dsh-system-code
```

You can also add `dsh-system-code` from **Plugins** in the DSH Web UI.

For local development, run `pnpm install && pnpm build` in a checkout and install the packed tarball or `link:packages/dsh-system-code` only into an isolated test profile. Do not leave a local tarball or link in a production profile.

## Placements

| Option                            | ID         | Behavior                                                                                                                                                                                                         |
| --------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A — Right-side dock** (default) | `dock`     | Uses DSH's official right-sidebar panel. Resizable and maximizable through DSH; the chat remains visible beside it.                                                                                              |
| **B — Floating window**           | `floating` | A movable, resizable, non-modal window over DSH. Drag the top bar to move it, drag the right/bottom edges or corner to resize, and minimize it to a restore pill. Its default geometry avoids the chat composer. |
| **C — Bottom drawer**             | `drawer`   | A resizable drawer below the chat using DSH's public bottom slot.                                                                                                                                                |
| **D — Separate tab**              | `tab`      | Opens `/?dsh-code=open&session=<id>&tab=1` in a new tab. The client mounts a full-viewport workbench with a Chat link and leaves the original tab unchanged.                                                     |

At viewport widths of 1024 px and below, A and C open a full-height workbench layer with obvious **Close** and **Open in new tab** controls instead of squeezing the chat. B always fits inside the viewport.

## Settings

Settings are stored per browser in `localStorage` under `dsh-code:settings:v1`; invalid fields fall back individually and a corrupt document falls back entirely.

| Setting           | Default              | Notes                                                                                                |
| ----------------- | -------------------- | ---------------------------------------------------------------------------------------------------- |
| Placement         | `dock`               | `dock`, `floating`, `drawer` or `tab`                                                                |
| Dock width        | `640`                | DSH 0.2.2-rc.5 owns the live right-sidebar width; the preference is retained for future host support |
| Drawer height     | `320`                | Bottom drawer geometry                                                                               |
| Floating geometry | 760×540 at (504, 64) | Movable and resizable; fitted inside the viewport                                                    |
| Diff style        | `auto`               | `auto`, `inline` or `split`; inline separately from side-by-side                                     |
| Font size         | `13`                 | Clamped to 10–24                                                                                     |
| Word wrap         | `off`                | `on` or `off`                                                                                        |
| Auto refresh      | `on`                 | When off, external changes only mark the workbench stale until Refresh is used                       |
| Sidebar           | visible, 220 px      | Visibility and width                                                                                 |
| Bottom panel      | hidden, 200 px       | Terminal panel visibility and height                                                                 |

Keyboard shortcuts:

- `Ctrl/Cmd+P` — Quick Open
- `Ctrl/Cmd+Shift+P` — Command Palette
- `Ctrl/Cmd+S` — save the active file
- `Ctrl/Cmd+F` — Find in the editor
- `Ctrl/Cmd+G` — Go to line
- `Shift+Alt+F` — format the active document
- `F8` / `Shift+F8` — next/previous problem
- `F7` / `Shift+F7` — next/previous change in a diff
- `Ctrl/Cmd+B` — toggle the Code sidebar
- `Ctrl/Cmd+J` — toggle the bottom terminal panel
- `Ctrl/Cmd+Shift+G` — focus Source Control
- `Escape` — close the topmost dialog

## Workspace and security model

- The workspace is resolved on the Host from the active DSH session. The browser never supplies a workspace root.
- Every route is gated by DSH's authenticated, owner-only connection. The browser reaches the Host through the injected services or authenticated connection routes; the plugin opens no listener and adds no external service or telemetry.
- Filesystem and Git operations are confined to the session workspace (for a workspace inside a Git repository, operations are mapped through the repository root and refused when they would affect paths outside the workspace). Path validation rejects absolute paths, traversal, backslashes, NUL bytes, symlink escapes and writes through symlinks, and protects the workspace root and Git internals.
- No shell command is constructed from user input. Git runs as argument arrays with fixed argv, no shell, configured timeouts and size caps.
- Previews are served locally: Monaco and PDF.js assets are served by the plugin's Host routes, not a CDN. Adding an external image to Markdown does not fetch it. PDF previews are served by a sandboxed local viewer with a nonce-based CSP.
- The workbench reads and writes files with the Host user's permissions, and Git network operations use the user's configured Git credentials. Treat access to a Harness profile with this plugin as equivalent to filesystem access for that user; see [SECURITY.md](../../SECURITY.md) in the repository.

### Host routes and limits

JSON methods are registered on the owner-only DSH fetch channel under `/api/dsh-code/<method>`:

`workspace.info`; `fs.list`, `fs.read`, `fs.save`, `fs.create`, `fs.mkdir`, `fs.rename`, `fs.delete`, `fs.find`; `search.query`, `search.replace`; `git.status`, `git.diff`, `git.stage`, `git.unstage`, `git.discard`, `git.commit`, `git.log`, `git.show`, `git.branches`, `git.branch.create`, `git.branch.switch`, `git.fetch`, `git.pull`, `git.push`.

Streaming routes are gated by the same connection admission and served under `/dsh-code/`:

- `GET /dsh-code/events` — SSE invalidations for filesystem changes (watcher-based, .git internals filtered, debounced) and Git metadata; the client falls back to polling and reconnects SSE with backoff.
- `GET /dsh-code/monaco/*` and `GET /dsh-code/pdfjs/*` — local editor and PDF viewer assets.
- `GET /dsh-code/preview/file` and `GET /dsh-code/download` — authenticated preview and download streams.
- `POST /dsh-code/upload` — streaming upload with overwrite confirmation.

Representative caps: JSON request bodies 4 MiB; directory lists 2,000 entries; editable text 2 MiB (up to 512 KiB of a larger file can be shown read-only); diffs 1 MiB per side; search 1,000 matches, 200 files and 1 MiB per file; upload 100 MiB; preview/PDF 50 MiB; Git output 16 MiB; local Git timeout 15 s and network Git timeout 120 s. Ignored directories are `node_modules`, `dist`, `build`, `.next`, `coverage`, `.cache` and `.git`.

## Known limitations in v1.0

- Language intelligence comes from Monaco's built-in JS/TS, JSON, CSS and HTML workers. Diagnostics cover open files; project-wide indexing and external language servers (for example Python, Go and Rust) are not included yet. AI features, a debugger, SSH remote editing, an extension marketplace and embedded chat are also not included.
- Office previews (xlsx, docx, pptx) are unsupported; opening one shows an explicit unsupported message. Markdown raw HTML is escaped rather than rendered.
- The diff viewer does not edit conflicts and conflict content is shown as-is; resolve conflicts outside DSH Code. Office-style merge editors and conflict-resolution controls are not included.
- No stash, rebase, force-push, history rewrite, tag management, custom merge/conflict resolution UI, multi-root workspace or per-language formatting/linting.
- Search/replace is plain workspace text search (no ripgrep index or symbol search); large files and directories are capped as listed above.
- The live dock width is owned by DSH 0.2.2-rc.5 and the saved dock width preference does not drive it yet.
- Terminal reuse depends on the official DSH terminal controller and availability of the injected terminal service; when it is unavailable the panel shows an English fallback message rather than spawning its own shell.
- Git sync relies on the host's configured remotes and credentials. There is no credential storage, credential prompt or telemetry.
- Previews show the last saved content; a Markdown preview shows a dirty notice when the document has unsaved edits.

## Development and tests

```bash
pnpm --filter dsh-system-code run test
pnpm --filter dsh-system-code run build
pnpm verify
```

The package test suite covers workspace path confinement, shared ignore rules, revision/text helpers, filesystem and search APIs, diagnostics normalization, Git status parsing and Git integration against temporary repositories and a local bare remote, HTTP envelopes and limits, settings recovery, client event reconnect/polling behavior, English copy parity and an editor-label scan. Browser end-to-end checks run against an isolated DSH Web instance with a packed tarball (Explorer, Monaco editing and language diagnostics, Problems/F8/format commands, search/replace, diffs, Git actions and sync, file operations, Quick Open/palette/split, settings, placement/draft preservation, terminal, previews and security route checks).

`pnpm verify` is the repository gate: ESLint, Prettier check, all package and repository tests, esbuild rebuilds, the committed `client.js` drift check and the npm pack dry-run. The reproducible build input is `src/`; `client.js` is generated and committed for DSH to load directly.

Design reference: `docs/plans/dsh-code-v1.md` in the DSH Toolkit repository. The local planning artifact is not part of the published package.

## Third-party assets and licenses

DSH Code is MIT licensed. Its browser bundle includes third-party code served locally by the Host, including Monaco Editor (MIT), PDF.js (Apache-2.0), marked (MIT), DOMPurify (MPL-2.0 OR Apache-2.0) and, when the terminal panel is used, xterm.js and its Fit addon (MIT). See the repository [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) for attributions. No third-party plugin code was copied into this package.

## License

MIT © Rohit Bahuguna. Third-party notices are in [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md).
