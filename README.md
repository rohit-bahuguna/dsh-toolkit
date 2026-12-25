# DSH Toolkit

[![CI](https://github.com/rohit-bahuguna/dsh-toolkit/actions/workflows/ci.yml/badge.svg)](https://github.com/rohit-bahuguna/dsh-toolkit/actions/workflows/ci.yml)
[![Website](https://img.shields.io/badge/website-live-4D6BFE)](https://rohit-bahuguna.github.io/dsh-toolkit/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Open-source plugins, skills and guides for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH).

> **Community project.** DSH Toolkit is independent and is not affiliated with, endorsed by, or sponsored by DeepSeek.

![DSH System Terminal with multiple terminals in the DeepSeek Harness sidebar](site/assets/screenshots/terminal.png)

## Contents

| Package                                                         | What it does                                                                                                                                                                                                                 |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`dsh-system-terminal`](packages/dsh-system-terminal/README.md) | A multi-terminal Linux shell page in the left sidebar: a Terminals switcher, folder picker with new file/folder and file/folder upload, kill controls and folder-aware launch from the workspace menu and the Files manager. |
| [`dsh-system-files`](packages/dsh-system-files/README.md)       | A full system file manager in the left sidebar: browse, preview, edit, upload, download, rename and delete files and folders.                                                                                                |

More DSH plugins, skills and documentation will live in this repository as they are built. Each plugin is published as its own npm package, so you install only what you need.

## Requirements

- A DeepSeek Harness **Web** profile on **DSH 0.2.2-rc.5 or newer** (below 0.3.0).
- Tested on Linux. Windows and macOS have not been verified for the terminal integration.

## Install

Install a plugin from npm through the DSH plugin manager:

```bash
dsh plugin --profile web add dsh-system-terminal
dsh plugin --profile web add dsh-system-files
```

You can also use **Plugins** in the DSH Web UI to add the package names, then enable the bundles if they are not enabled automatically. Profiles with HMR apply the change live; otherwise restart the Harness process.

### Discover through the community index

DSH supports user-added plugin indexes through **Plugins → Experimental plugins → Custom plugin indexes**, then **Discover**. The [Open Plugin Market](https://dshopen.org/) is a community-run index for DSH plugins:

1. Enable **Custom plugin indexes**.
2. Open **Discover → Add index source** and add `https://dshopen.org/index.json`.
3. Search for a plugin and install it.

DSH Toolkit plugins are submitted to that index for review. The index is independent of this project and of DeepSeek.

### Install from a checkout

```bash
pnpm install
pnpm build
dsh plugin --profile web add link:packages/dsh-system-terminal
dsh plugin --profile web add link:packages/dsh-system-files
```

## Security

These plugins are powerful by design and run with the permissions of the user running DSH:

- **DSH System Files** reads and writes files anywhere that user can reach.
- **DSH System Terminal** opens a real shell as that user, including whatever that account can do (for example `sudo` or Docker when configured); its folder picker can also list, create and upload files and folders on the host.

Both plugins are owner-only: their routes and actions go through the authenticated DSH connection, and neither adds an external network service, telemetry, or a hard-coded credential. See [SECURITY.md](SECURITY.md) for the trust model and reporting process, and read the security section of each package README before installing.

## Repository layout

```text
packages/
  dsh-system-terminal/   Real-shell terminal plugin (host file routes + browser client)
  dsh-system-files/      System file manager plugin (host routes + browser client)
site/                    GitHub Pages website (static, no runtime dependencies)
tests/                   Repository and package metadata tests
docs/                    Architecture, testing and contributor references
.github/                 CI, Pages deployment and issue/PR templates
scripts/                 Build-independent checks
```

## Development

Requires Node.js 24+ and pnpm 12+.

```bash
pnpm install
pnpm build       # rebuild both client.js bundles with esbuild
pnpm test        # unit and repository metadata tests
pnpm lint        # ESLint (flat config)
pnpm format      # Prettier
pnpm verify      # lint, format check, tests, build, artifact and pack checks
```

`client.js` files are generated from `src/` and committed deliberately: DSH loads the built file directly. CI fails if a committed bundle is out of date. See [CONTRIBUTING.md](CONTRIBUTING.md), the agent workflow in [AGENTS.md](AGENTS.md), the human overview in [docs/development-workflow.md](docs/development-workflow.md), and [docs/architecture.md](docs/architecture.md).

## License

[MIT](LICENSE) © Rohit Bahuguna. Third-party notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
