# DSH Toolkit — agent instructions

Read this before changing anything in this repository. It is the working agreement for DeepSeek Harness sessions whose workspace is `/home/developer/dsh-toolkit`.

## Repository and release facts

- Worktree: `/home/developer/dsh-toolkit` (public GitHub `rohit-bahuguna/dsh-toolkit`, MIT, default branch `main`).
- Packages and public npm names:
  - `packages/dsh-system-terminal` → **`dsh-system-terminal`** (latest released: **0.3.0**)
  - `packages/dsh-system-files` → **`dsh-system-files`** (latest released: **0.1.1**)
- The live Harness Web profile (`/home/developer/.dsh/profiles/web`) depends on the **npm** packages, not local links. Do not edit files under `~/.dsh/profiles/web/node_modules/`.
- GitHub Pages site: `site/` → https://rohit-bahuguna.github.io/dsh-toolkit/ (deployed by `.github/workflows/pages.yml`).
- Local E2E harness on this VPS: `/home/developer/Networking/system-terminal-test/`
  - `home/` — fixture credentials, sessions and workspace data for test instances (never use it as the live profile).
  - `workspace/` — dedicated test folder; destructive/file tests may only write here or under `/tmp/dsh-toolkit-*`.
  - `tooling/` — Playwright scripts (e.g. `multiterm-e2e.mjs`, `mt-core-e2e.mjs`, `mt-migration-e2e.mjs`, `terminal-files-e2e.mjs`, `files-preview-e2e.mjs`) and `playwright-core`.
  - `evidence/` — test results and storage state; `mt-storage-state.json` is a test-only login cookie. Never commit cookies or copy them into the repo.
  - Test instances bind `127.0.0.1:9199`. The live Harness is on `127.0.0.1:9118` (systemd `dsh-web.service`); never point tests at it.
- The user runs the same two plugins in the live Harness from npm. Testing must happen in an isolated Harness instance first.

## Workflow for changing an existing plugin

1. **Know the baseline.** Run `git status`; never overwrite uncommitted user work. The live profile must remain on the npm packages.
2. **Edit the source** under `packages/<plugin>/src/`. Never hand-edit the generated `client.js`; rebuild it. Do not copy code into `~/.dsh` or old Networking folders.
3. **Version the changed package** with semver in its `package.json`:
   - patch for a bug fix, minor for a user-visible feature, major for a breaking change;
   - bump only packages whose shipped files changed (docs-only commits do not need a version bump).
4. **Update documentation** for any user-visible change: the package README, root `README.md`, `CHANGELOG.md`, `docs/architecture.md` / `docs/testing.md`, and `site/` copy or screenshot if the site shows the affected behaviour.
5. **Add or update tests.** Pure helpers go in `packages/<plugin>/test/*.test.mjs`; UI behaviour must be covered in the local Harness E2E scripts (or new scripts under the harness `tooling/`). A UI change is not done until a real DSH Web instance exercised it.
6. **Run `pnpm verify`** in the repo (lint, format check, unit/metadata tests, esbuild build, built-artifact drift, npm pack dry-run).
7. **Test in the isolated Harness before npm.** Pack the changed package(s) and install the tarballs into a fresh isolated profile; never use the live profile for destructive or shell/file tests.

   ```bash
   cd /home/developer/dsh-toolkit && pnpm verify
   PREVIEW=/tmp/dsh-toolkit-preview && rm -rf "$PREVIEW" && mkdir -p "$PREVIEW"
   (cd packages/dsh-system-terminal && npm pack --pack-destination "$PREVIEW")
   (cd packages/dsh-system-files && npm pack --pack-destination "$PREVIEW")

   BASE=/home/developer/Networking/system-terminal-test
   TESTHOME=$BASE/preview-home
   rm -rf "$TESTHOME" && mkdir -p "$TESTHOME"
   cp -a "$BASE/home/.credentials.yaml" "$BASE/home/.anonymous-user-id" "$BASE/home/sessions" "$BASE/home/storages" "$TESTHOME/"
   cd "$BASE/workspace"
   DSH_HOME="$TESTHOME" dsh --profile web --dump-config >/dev/null
   cd "$TESTHOME/profiles/web"
   DSH_HOME="$TESTHOME" dsh plugin --profile web add "$PREVIEW"/*.tgz
   cd "$BASE/workspace"
   DSH_HOME="$TESTHOME" nohup dsh web --host 127.0.0.1 --port 9199 --no-open > "$BASE/evidence/preview-server.log" 2>&1 &
   echo $! > "$BASE/evidence/preview-server.pid"
   # wait until http://127.0.0.1:9199/ answers (401 is the expected unauthenticated code)
   cd "$BASE/tooling"
   node multiterm-e2e.mjs && node mt-core-e2e.mjs && node mt-migration-e2e.mjs
   kill "$(cat "$BASE/evidence/preview-server.pid")"
   ```

   Add new scripts or checks when the change needs them. Keep test servers on 9199 and stop them when done. Remove temporary test homes if they are not needed.

8. **Optional live preview before npm (only when the user asks to try it in their real Harness):** back up `~/.dsh/profiles/web/package.json` and `pnpm-lock.yaml` first, then temporarily replace the package with the local tarball (`DSH_HOME=/home/developer/.dsh dsh plugin --profile web remove <pkg>` followed by `add /path/to/<pkg>-<version>.tgz`). Test in a new chat and never run dangerous commands on live chats or sites. After approval, publish to npm and switch the live profile back to the npm package; **the normal final state of the live profile is npm dependencies, never `file:` or `link:` dependencies.**
9. **Publish only with explicit approval in the current conversation.** The user's request to "update and publish" counts; a generic feature request does not. Then:
   - `npm whoami` must be `rohitbahuguna`; never print tokens or credentials.
   - Publish only the changed package(s) from `packages/<name>`: `npm publish --access public`.
   - Wait until `npm view <package>@<version> version` equals the new version and `npm view <package> version` is the new `latest`. New releases may briefly stage under a `0.0.0-stage` placeholder; poll, do not republish.
   - Verify the installed package works from npm in a fresh isolated profile (same harness, now installing from the registry) and run the E2E suites again.
   - Commit and push `main`; create an annotated tag `v<version>` and a GitHub release; update the website if changed and confirm CI plus the Pages workflow are green.
   - Add a comment to the relevant Open Plugin Market issue (terminal: `polang233/dsh-plugin-index#1304`, files: `#1305`) with the new version when one is open.
   - Move the live `web` profile to the newly published npm version and verify read-only through a fresh loopback browser session (read the latest launch URL from the `dsh-web.service` journal; never print the token). Do not open new terminals in the user's live chats during verification.
10. **Report honestly:** versions, commits, tests run and results, npm status, dshopen status, and anything not verified. Never claim success without evidence.

## Adding a new tool, plugin, skill or guide

Do not create new plugins in the live profile first. Add them to this repository so they follow the same path:

- New DSH plugin: new folder under `packages/<public-npm-name>/` with `package.json` (`private` absent, public name, MIT, `repository` with `directory`, `engines.dsh`, `dsh.bundle.patch`, `dsh.client`), `cordis.patch.yml`, host/client entries, built `client.js`, `icon.svg`, README, LICENSE, and tests. Add root README table row, `site/index.html` card, `CHANGELOG.md` entry, and root `tests/` invariants if useful.
- New skill or guide: put it under a clearly named directory with its own README and license note; mention it in the root README and site when it is public.
- Follow the same sequence: `pnpm verify` → isolated Harness test → publish (with approval) → GitHub release/site → dshopen listing request → switch live profile to npm.

## Safety and quality rules

- Never commit or print tokens, cookies, session URLs with `?token=`, private keys or machine-specific paths. `mt-storage-state.json` is test-only and stays outside the repo.
- Tests and explorations must use the dedicated test workspace or `/tmp/dsh-toolkit-*`; never touch live sites, databases or the live Harness profile's chats for testing. Do not run destructive commands against production.
- Keep both plugins owner-only and privacy-preserving: no telemetry, no external services, no CORS wildcard, no command from model text, no secrets.
- Both plugins are privileged by design (host filesystem access and a real shell). Keep security warnings, `SECURITY.md` and README notes accurate whenever behaviour changes.
- Keep `AGENTS.md`, `CONTRIBUTING.md`, `docs/development-workflow.md` and the test harness instructions in sync when the release process changes.
