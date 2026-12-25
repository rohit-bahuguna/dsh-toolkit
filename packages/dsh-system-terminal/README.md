# DSH System Terminal

[![npm](https://img.shields.io/npm/v/dsh-system-terminal?color=4D6BFE)](https://www.npmjs.com/package/dsh-system-terminal)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](../../LICENSE)

A real Linux terminal for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH), in the left sidebar directly below **Files**.

This is a community project and is not affiliated with DeepSeek.

## Features

- **Real PTY shell** — a genuine Linux terminal running `bash` on the DSH host, not a simulated command box. `vim`, `htop`, colours, signals and interactive programs work normally.
- **Persistent** — reloading the page or switching to Files and back reattaches to the same shell process and recovers the screen. Processes survive browser reloads, not a Harness restart; use `tmux` for that.
- **Workspace-aware launch** — every workspace's **⋯** menu gets an **Open terminal** item that starts a fresh shell in that workspace's folder.
- **Files integration** — when [DSH System Files](../dsh-system-files/README.md) is installed, folder and file rows get a terminal button. A folder opens a shell in itself; a file opens a shell in its containing folder. Spaces and quotes in paths are handled.
- **Follows DSH** — light/dark theme, terminal font family and size, viewport resize via xterm.js and the fit addon.
- **Copy and paste** — `Ctrl+Shift+C` copies the selection and `Ctrl+Shift+V` pastes into the shell (`Ctrl+C`/`Ctrl+V` remain shell shortcuts).
- **Recovery** — Reconnect for a dropped connection, New terminal after a shell exits, and a clear “no longer exists” state with New terminal after a Harness restart.
- **Quota-safe** — replacing a terminal closes the previous shell first, so repeated exit/New terminal cycles do not fill the per-Session terminal quota.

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
2. A bash shell starts in the current chat Session's working directory. The header shows which Session owns it (for example `for my project`).
3. Use **Close terminal** to end the shell and release its quota; **New terminal** appears when the shell has exited or is missing.
4. The workspace **⋯** menu's **Open terminal** item starts a fresh shell in that workspace folder.
5. With DSH System Files installed, use the terminal icon on a folder row (shell opens in that folder) or a file row (shell opens in its containing folder).

### How the starting folder works

A terminal belongs to a chat Session. Opening Terminal by itself uses the most recently viewed chat Session (remembered in browser storage); the terminal starts in that Session's working directory. Launching from a workspace or a Files row opens a fresh shell in the requested folder by sending one `cd -- '<shell-quoted path>'` after the shell is ready. That target is consumed once, so reloads and reconnects do not repeat it. Launching from a menu closes the shell currently shown on the Terminal page first; shells in DSH's right sidebar are untouched.

### Limits

- One terminal per Terminal page. Use `tmux` or DSH's built-in right-sidebar terminals for parallel shells. DSH allows up to 8 retained terminals per Session by default.
- The page is a text terminal; browser shortcuts such as `Ctrl+W`/`Ctrl+T` belong to the browser. Touch keyboards work but are less comfortable.
- The host terminal controller keeps bounded scrollback (1,000 rows by default); xterm also bounds its own scrollback.
- A folder launch requires the folder to exist and be accessible to the DSH user. If not, the shell stays open and shows the `cd` error.
- A chat Session is required to own the terminal. With no Session, the page shows a message instead of opening a shell.

## Security

DSH System Terminal opens a **real shell as the user running DSH**. It inherits that account's privileges and tools, including `sudo` or Docker access when the account has them. Anyone who can use the authenticated Harness profile can run commands through it.

- The plugin adds no new network listener or external service and sends no telemetry.
- Terminals are scoped to the owner of the current DSH session and go through DSH's authenticated Remote connection and built-in terminal controller.
- Terminal output is never added to the model's context by this plugin.
- Keep Harness access protected (for example with Cloudflare Access or a private network) and do not expose a profile with this plugin to untrusted users.

See the repository [SECURITY.md](../../SECURITY.md) for the trust model and vulnerability reporting.

## Development

`src/client.jsx` is compiled into `client.js` by `scripts/build.mjs` using esbuild. `react` and `react-dom` are external (provided by DSH's browser module loader); `@xterm/xterm` and `@xterm/addon-fit` are bundled along with their CSS. The host half (`index.js`) is an empty plugin: no new host services or routes.

```bash
pnpm install
pnpm --filter dsh-system-terminal build
pnpm --filter dsh-system-terminal test
```

Pure helpers live in `src/shell-quote.js` and `src/theme.js`. See [docs/architecture.md](../../docs/architecture.md) and [docs/testing.md](../../docs/testing.md).

## License

MIT © Rohit Bahuguna. Third-party notices are in [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md).
