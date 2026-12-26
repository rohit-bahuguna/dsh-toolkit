# DSH Toolkit — agent instructions

Read this before changing anything in this repository. It is the working agreement for DeepSeek Harness sessions whose workspace is this repository.

## Repository facts

- Public repository: `rohit-bahuguna/dsh-toolkit` (MIT, default branch `main`).
- Packages and public npm names:
  - `packages/dsh-system-terminal` → **`dsh-system-terminal`**
  - `packages/dsh-system-files` → **`dsh-system-files`**
  - `packages/dsh-system-code` → **`dsh-system-code`**
- GitHub Pages site: `site/` → https://rohit-bahuguna.github.io/dsh-toolkit/ (deployed by `.github/workflows/pages.yml`).
- The repository is public. Keep tracked files generic: no personal machine paths, private test-harness details, profile contents, credentials, cookies or machine-specific ports. Machine-local notes belong in an untracked `AGENTS.local.md` / `CLAUDE.local.md` overlay (DSH loads those after this file) or in the maintainer's local Harness configuration.
- A running Harness may have the published npm packages installed. Never edit files under a Harness profile's `node_modules/`; make changes here, release them, and let the install come from npm.

## Changing an existing plugin

1. **Know the baseline.** Run `git status`; never overwrite uncommitted work from another person or session. Do not commit unrelated files such as local plans, experiments or local instruction overlays.
2. **Edit the source** under `packages/<plugin>/src/`. Never hand-edit the generated `client.js`; rebuild it with the package's build script.
3. **Version the changed package** with semver in its `package.json`:
   - patch for a bug fix, minor for a user-visible feature, major for a breaking change;
   - bump only packages whose shipped files changed (docs-only commits do not need a version bump).
4. **Update documentation** for any user-visible change: the package README, root `README.md`, `CHANGELOG.md`, `docs/architecture.md` / `docs/testing.md`, and `site/` copy or screenshot if the site shows the affected behaviour.
5. **Add or update tests.** Pure helpers go in `packages/<plugin>/test/*.test.mjs`; UI behaviour must be covered by a real browser test of a DeepSeek Harness instance (local harness or new scripts kept with the contributor's test setup). A UI change is not done until a real DSH Web instance has exercised it.
6. **Run `pnpm verify`** in the repository (ESLint, Prettier check, unit/metadata tests, esbuild builds, built-artifact drift check and `npm pack --dry-run` validation).
7. **Test in an isolated Harness before publishing.**
   - Pack the changed package(s) with `npm pack --pack-destination <temp-dir>` from each package directory.
   - Use a **disposable** `DSH_HOME`/profile and a dedicated test workspace. Never point destructive tests at a profile with real chats, production data, live services or the maintainer's live installation.
   - Install the packed tarballs with `DSH_HOME=<test-home> dsh plugin --profile web add <tarball>`, start a local DSH Web server on a dedicated loopback port, and exercise the real UI with Playwright or by hand. Keep new browser tests with your test setup (outside the repo) and do not commit test cookies, session tokens or credentials.
   - Check the console and page for errors, then stop the test server and clean up temporary homes. `docs/testing.md` lists the current test coverage.
8. **Optional live preview.** Only when the maintainer explicitly asks to try an unreleased change in their real Harness: follow their local `AGENTS.local.md` instructions, back up the profile manifest/lockfile, install the local tarball temporarily, test in a new chat and never run dangerous commands on live chats, sites or databases. After approval, publish to npm and restore the profile to npm dependencies. The normal final state of a maintained profile is npm dependencies, never `file:` or `link:` dependencies. Do not leave preview installs behind.
9. **Publish only with explicit approval in the current conversation.** A request to "update and publish" / "release" counts; a generic feature request does not.
   - Verify `npm whoami`; never print or commit tokens or credentials.
   - Publish only changed packages from `packages/<name>`: `npm publish --access public`.
   - Wait until `npm view <package>@<version> version` equals the new version and the package's `latest` tag points at it. New releases may briefly show a staging placeholder or processing delay; poll instead of republishing.
   - Verify the change by installing the **npm** package in a fresh isolated profile and re-running the relevant E2E checks.
   - Commit and push `main`; create an annotated tag and GitHub release; confirm CI and the Pages workflow are green; update the website if covered.
   - If an Open Plugin Market listing is pending or active, comment on the listing issue with the new version.
   - If the maintainer asks, switch their live profile to the new npm version and verify read-only through a fresh browser session. Do not create shells or run destructive commands in live chats during verification.
10. **Report honestly:** versions, commits, tests run and results, npm status, listing status, and anything not verified. Never claim success without evidence.

## Adding a new tool, plugin, skill or guide

Do not create new plugins directly in a live profile first. Add them to this repository so they follow the same path:

- New DSH plugin: a new folder under `packages/<public-npm-name>/` with `package.json` (no `private`, public name, MIT, `repository` with `directory`, `engines.dsh`, `dsh.bundle.patch`, `dsh.client`), `cordis.patch.yml`, host/client entries, built `client.js`, `icon.svg`, README, LICENSE and tests. Add a root README row, a `site/index.html` card, a `CHANGELOG.md` entry and any root `tests/` invariants.
- New skill or guide: a clearly named directory with its own README and license note; mention it in the root README and site when public.
- Same sequence: `pnpm verify` → isolated Harness test → publish (with approval) → GitHub release/site → dshopen listing request → switch the maintainer's live profile to npm if asked.

## Safety and quality rules

- Never commit or print tokens, cookies, session URLs with `?token=`, private keys or machine-specific paths. Test cookies/session state stay outside the repository.
- Test only in dedicated disposable workspaces; never touch live sites, databases or a real Harness profile's chats for testing. Do not run destructive commands against production.
- Keep plugins owner-only and privacy-preserving: no telemetry, no external services, no CORS wildcard, no commands taken from model text, no secrets.
- The plugins are privileged by design (host filesystem access and a real shell). Keep security warnings, `SECURITY.md` and README notes accurate whenever behaviour changes.
- Keep `AGENTS.md`, `CONTRIBUTING.md`, `docs/development-workflow.md` and the test documentation in sync when the release process changes.
