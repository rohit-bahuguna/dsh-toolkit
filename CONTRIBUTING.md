# Contributing to DSH Toolkit

Thanks for wanting to improve DSH Toolkit. Issues and pull requests are welcome.

## Development setup

1. Install Node.js 24 LTS or newer and pnpm 12+.
2. Fork and clone the repository, then run `pnpm install`.
3. Create a branch describing your change.

```bash
pnpm install
pnpm verify
```

`pnpm verify` runs ESLint, Prettier's check, unit/metadata tests, all esbuild builds, an artifact-drift check, and an npm pack dry-run. Use `pnpm format` before committing and `pnpm build` whenever you change `src/` in a package; commit the resulting `client.js`.

## Project layout

- `packages/dsh-system-terminal` — DSH System Terminal plugin.
- `packages/dsh-system-files` — DSH System Files plugin.
- `packages/dsh-system-code` — DSH Code workbench plugin.
- `site/` — static GitHub Pages site. It has no build step and no external runtime dependency.
- `docs/` — architecture and testing notes.

Each plugin package follows the DSH bundle layout:

- `package.json` declares `dsh.bundle.patch` (the profile layer) and `dsh.client` (the browser plugin).
- `cordis.patch.yml` inserts the host plugin row.
- `index.js` is the host half (Node ESM).
- `src/client.jsx` or `src/client/index.jsx` is the browser half; `scripts/build.mjs` turns it into `client.js` in the `window.__ModuleLoader__` format DSH serves.
- `test/` holds Node tests for pure helpers and package guarantees.

## Adding a plugin or package

1. Keep each installable DSH plugin as its own folder under `packages/` with a public npm name, `license`, `repository` (with `directory`), `engines.dsh`, `dsh.bundle.patch`, `dsh.client`, `cordis.patch.yml`, built `client.js`, README and LICENSE.
2. Do not add install-time lifecycle scripts. Bundle dependencies at build time or use peers already provided by DSH.
3. Add unit tests for pure logic and extend `tests/packages.test.mjs` with any new package invariant.
4. Update the root README, the website `site/index.html` and `CHANGELOG.md`.
5. If the package adds host routes, authenticate them through the owner-only DSH connection channel and never widen CORS on sensitive routes.

## Release and test workflow

Changes are tested in an isolated DeepSeek Harness instance before they are published to npm. See [AGENTS.md](AGENTS.md) for the complete agent workflow and [docs/development-workflow.md](docs/development-workflow.md) for the human overview.

## Code style

- TypeScript is not required; plain ESM JavaScript and JSX are used with ESLint's recommended rules and Prettier (single quotes, no semicolons, width 120).
- Prefer small pure helpers in `src/` with Node tests over side-effect-heavy code.
- Browser code talks to the Host only through DSH's injected services or authenticated `/api` routes. Do not add local network servers or inline secrets.
- Follow the existing plugin patterns: return disposers from `ctx.effect`, clean up listeners and timers, and handle unavailable services gracefully.

## Pull request process

- Keep changes focused and explain the user-visible behaviour and test evidence.
- Confirm `pnpm verify` passes and that any visible change was checked in a real DSH Web instance (state the DSH version and OS).
- For security-sensitive changes (permissions, authentication, command execution, path handling), describe the threat model impact.
- Pull requests are reviewed for correctness, security and maintainability. By contributing you agree your work is licensed under the repository's MIT License.

## Reporting bugs and requesting features

Use the issue templates. For plugin-specific issues include the package name and version, DSH version, browser/OS and steps to reproduce. Do not paste secrets, session tokens or private file contents.
