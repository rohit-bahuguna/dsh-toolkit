# Development workflow

DSH Toolkit is developed in the open and released from this repository.

## Where the code lives

| What                | Where                                                      |
| ------------------- | ---------------------------------------------------------- |
| Repository          | `rohit-bahuguna/dsh-toolkit` (GitHub)                      |
| Terminal plugin     | `packages/dsh-system-terminal` → npm `dsh-system-terminal` |
| Files plugin        | `packages/dsh-system-files` → npm `dsh-system-files`       |
| Code plugin         | `packages/dsh-system-code` → npm `dsh-system-code`         |
| Website             | `site/` → the repository's GitHub Pages site               |
| Agent guide         | [`AGENTS.md`](../AGENTS.md)                                |
| Machine-local notes | `AGENTS.local.md` (optional, git-ignored; never commit it) |

## How to get a change made

Open the repository as a workspace in DeepSeek Harness, start a new chat and describe the change you want in the Terminal or Files tool (or the new tool you want). The agent working in that workspace reads `AGENTS.md` and follows this path:

1. Edit the right package in `packages/` (existing tools are updated in place; new tools become new packages under `packages/`).
2. Bump the affected package version (semver) and update docs, changelog and site where needed.
3. Run `pnpm verify` (lint, format, unit and package tests, build, artifact check, npm pack check).
4. Test in an **isolated DeepSeek Harness instance** first — a disposable Harness home, a dedicated test workspace and measured browser tests — using the packaged tarballs. Never point tests at a live Harness, chats, sites or databases.
5. Report the result. Only with the maintainer's approval, publish the changed package to npm and create the GitHub tag/release.
6. If requested, switch the maintainer's Harness profile to the npm-published version and verify it read-only. The normal final state of a profile is npm dependencies, never `file:` or `link:` dependencies.

If you want to try an unreleased change in your **real** Harness before npm, tell the agent explicitly. It will install the locally packed tarball temporarily, test it, and after approval publish to npm and switch the profile back to the npm package.

## How to check what is installed

```bash
cat "${DSH_HOME:-$HOME/.dsh}/profiles/web/package.json"
npm view dsh-system-terminal version
npm view dsh-system-files version
npm view dsh-system-code version
```

The profile manifest lists the dependencies and the enabled `dsh.profile.bundles`.

## Adding a new tool

A new DSH plugin, skill or guide is added to this repository as its own package or folder, tested in an isolated Harness, published (if it is an npm package), added to the website/README, and submitted to the Open Plugin Market for review. Do not add it to a live profile before it has passed those steps.

## Releasing

1. `pnpm verify` in the repository.
2. Pack and test in an isolated Harness (see [testing.md](testing.md)).
3. `npm publish --access public` from the changed package directory, then confirm `npm view <package> version` shows the new version as `latest`. New releases may briefly pass through a processing stage; wait instead of republishing.
4. `git push origin main`, tag the release (`v<version>` when free, or a package-prefixed tag such as `dsh-system-code-v<version>` when another package already uses that version), and create the GitHub release.
5. Update any open Open Plugin Market listing with the new version.
6. If the maintainer asks, switch their profile to the npm package version and reload the browser.

Local instructions for a particular machine (private test-harness locations, loopback ports, profile paths and accounts) belong in the git-ignored `AGENTS.local.md`, not in this file.
