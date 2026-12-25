# Development workflow

DSH Toolkit is developed in the open and released from this repository.

## Where the code lives

| What            | Where                                                                |
| --------------- | -------------------------------------------------------------------- |
| Repository      | `/home/developer/dsh-toolkit` (GitHub: `rohit-bahuguna/dsh-toolkit`) |
| Terminal plugin | `packages/dsh-system-terminal` → npm `dsh-system-terminal`           |
| Files plugin    | `packages/dsh-system-files` → npm `dsh-system-files`                 |
| Website         | `site/` → https://rohit-bahuguna.github.io/dsh-toolkit/              |
| Agent guide     | [`AGENTS.md`](../AGENTS.md)                                          |

## How to get a change made

You do not need to explain the build, test or publish steps. Open the **`/home/developer/dsh-toolkit`** workspace in DeepSeek Harness, start a new chat and describe the change you want in the Terminal or Files tool (or the new tool you want). The agent working in that workspace reads `AGENTS.md` automatically and follows this path:

1. Edit the right package in `packages/` (existing tools are updated in place; new tools become new packages under `packages/`).
2. Bump the affected package version (semver) and update docs/changelog/site where needed.
3. Run `pnpm verify` (lint, format, unit and package tests, build, artifact check, npm pack check).
4. Test in an **isolated DeepSeek Harness instance** first — separate home, port 9199 and the dedicated test workspace — using the packaged tarballs and the Playwright suites.
5. Show you the result; only on approval, publish the changed package to npm and create the GitHub tag/release.
6. Switch the live Harness profile to the npm-published version and verify read-only through a fresh browser session. You can then test it in a new chat.

If you want to try an unreleased change in your **real** Harness before npm, tell the agent explicitly. It will install the locally packed tarball temporarily, test it, and then after approval publish to npm and switch the profile back to the npm package. The normal state of the live profile is always npm dependencies.

## How to check what is installed

```bash
cd ~/.dsh/profiles/web
cat package.json   # dependencies + dsh.profile.bundles
npm view dsh-system-terminal version
npm view dsh-system-files version
```

## Adding a new tool

A new DSH plugin, skill or guide is added to this repository as its own package or folder, tested in the isolated Harness, published (if it is an npm package), added to the website/README and submitted to the Open Plugin Market for review. Do not add it to the live profile before it has passed those steps.

## Releasing manually

1. `pnpm verify` in the repository.
2. Pack and test in the isolated Harness (see `AGENTS.md` and [testing.md](testing.md)).
3. `npm publish --access public` from the changed package directory, then confirm `npm view <package> version` shows the new version as `latest`.
4. `git push origin main`, tag `v<version>`, and create the GitHub release.
5. Update any open Open Plugin Market listing issue with the new version.
6. Switch the live profile (`DSH_HOME=/home/developer/.dsh dsh plugin --profile web add <package>@<version>`, removing the old package or local preview first) and reload the browser.
