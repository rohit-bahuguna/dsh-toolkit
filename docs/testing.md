# Testing

## Automated checks

`pnpm verify` is the single local gate and the CI command:

1. **ESLint** (`pnpm lint`) over source, tests, scripts and site assets.
2. **Prettier check** (`pnpm format:check`).
3. **Tests** (`pnpm test`): Node's test runner runs package unit tests and repository metadata tests:
   - Terminal shell quoting round-trips through bash (spaces, quotes, glob characters, newlines, backslashes).
   - Terminal picker helpers (name validation, folder-upload relative paths, numbered names) and host path guards (absolute/~/NUL/traversal checks).
   - Terminal host route integration: create file/folder, duplicate conflict, listing, single-file upload with numbered collision name, nested relative upload, traversal rejection (temp directory).
   - Files parent-path handling for POSIX paths and Windows drive paths.
   - Package manifests: public names, MIT license, repository metadata, `engines.dsh`, bundle patch, built client id, required artifacts, no local paths or old scope names, required root files.
4. **Build** (`pnpm build`) and **artifact drift** (`pnpm check:built`): regenerated `client.js` files must match what is committed.
5. **Pack check** (`pnpm check:pack`): `npm pack --dry-run --json` must include the built client, manifest, patch, README, LICENSE and icon, and exclude tests and tarballs.

## Browser end-to-end checks

Before publishing, both plugins were exercised in an **isolated** DeepSeek Harness instance (separate `DSH_HOME`, dedicated workspace folder, isolated port and headless Chromium) against DSH 0.2.2-rc.5 on Linux. The live production profile on the test machine was not touched.

| Area                    | Result                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Terminal core           | Sidebar order; PTY identity (`developer`, `/bin/bash`, `/dev/pts`); host file write; ANSI colour; resize and restore; `vim` save; `htop`; `sudo -n`; browser reload reattach (same PID); switch to Files and back; exit and New terminal; Close terminal ends process; light/dark theme; no console errors — 22/22 checks                                                 |
| 0.2.0 multi-terminal UI | Folder picker (Home, typed Go, folder rows, Open in this folder); workspace and Files actions append terminals; hidden output persists; switching preserves PIDs/environment; row kill; Kill all confirmation and process cleanup; cancelled picker — 25/25 checks                                                                                                        |
| 0.2.0 core regression   | Real bash in the Session folder; `vim` save; `htop`; ANSI colours; resize; light/dark theme; two terminals in different folders; reload reattaches both PIDs and rows; shell exit; Close terminal; row kill — 18/18 checks                                                                                                                                                |
| 0.2.0 legacy migration  | Old single-terminal binding is adopted as the first row with the same live PID and folder; persists as the new list; killing it prevents resurrection after reload — 7/7 checks                                                                                                                                                                                           |
| 0.3.0 file actions      | Folder picker file actions in the isolated profile with the packed 0.3.0 tarball: New file/folder, invalid-name validation, duplicate folder error, file upload (single, duplicate numbered name, multiple), folder upload with nested files, empty subfolders skipped, duplicate numbered folder, browsing uploaded folders, terminal opens in the folder — 17/17 checks |
| 0.1.1 preview layout    | Files preview dialog with packed 0.1.1 tarball: compact one-line metadata header on image and text previews (top region ~7% of dialog), all metadata visible, image and text content ~83% of dialog, tall editor in edit mode, footer actions intact, narrow 480px viewport usable, no console errors — 8/8 checks                                                        |
| Terminal entry points   | Workspace ⋯ menu contains `Open terminal` in order; opens shell with `pwd` equal to workspace folder; relaunch gives a fresh PID; Files directory button opens the exact folder (including spaces and apostrophe); Files file button opens the containing folder; existing Files actions remain — 10/10 checks                                                            |
| Quota                   | 11 consecutive exit → New terminal cycles produce 11 unique PIDs with one live bash child — 2/2 checks                                                                                                                                                                                                                                                                    |
| Host restart            | After stopping the isolated host, the saved terminal reports missing and New terminal recovers with a fresh shell — 6/6 functional checks (transient WebSocket errors while the host was deliberately down were expected)                                                                                                                                                 |
| Live-profile smoke      | Both bundles were picked up by an open Harness via its module graph/HMR without a server restart; the GUI listed the new workspace menu item and Files row buttons without plugin client errors                                                                                                                                                                           |

### Packed public packages

The final 0.1.0 tarballs (`npm pack`) were installed into a clean isolated DSH Web profile and re-tested through the same browser scripts: terminal core **22/22 PASS**, entry points **10/10 PASS**, and the Files terminal-button feature detection **4/4 PASS** (button shown with Terminal bridge, hidden and restored across the availability event/reload).

The 0.2.0 terminal tarball was installed the same way and passed the multi-terminal UI **25/25**, core regression **18/18**, and legacy migration **7/7** suites.

The 0.3.0 terminal tarball was installed into a fresh isolated preview profile with the 0.1.0 Files tarball and passed the multi-terminal UI **25/25**, core regression **18/18**, legacy migration **7/7**, bridge **4/4**, and folder picker file actions **17/17** suites.

The 0.1.1 Files tarball was then packed with the 0.3.0 Terminal tarball into another fresh isolated preview profile and passed the preview layout suite **8/8**.

The same 0.2.0 suites were then run with the packages installed from the public npm registry (`dsh plugin --profile web add dsh-system-files@0.1.0` and `dsh-system-terminal@0.2.0`) into another clean isolated profile: multi-terminal UI **25/25**, core regression **18/18**, and legacy migration **7/7** all passed.

The released packages were installed from the public npm registry (`dsh plugin --profile web add dsh-system-terminal@0.3.0 dsh-system-files@0.1.1`) into a clean isolated profile and passed: folder picker file actions **17/17**, multi-terminal UI **25/25**, core regression **18/18**, legacy migration **7/7**, Files bridge **4/4**, and preview layout **8/8**.

## Reproducing browser checks

Automated browser tests need a DSH Web instance you are willing to run in isolation. Set a throwaway `DSH_HOME`, start DSH from a test workspace, authenticate through the launch URL and drive Chromium with Playwright. Do not run shell/file mutation checks against a production profile. The repository's automated CI does not launch DSH; it covers build, static, unit and package guarantees so it stays fast and deterministic.

## Manual smoke checklist for a release

1. Install both packages from the packed tarballs in a clean profile (`dsh plugin --profile web add <tarball>`), or from a checkout with `link:`.
2. Open Terminal below Files; run `pwd`, `whoami`, a coloured `printf`, and `stty size`.
3. Resize the viewport; run `vim` in a temporary folder and save; run `htop` then quit.
4. Use workspace ⋯ → Open terminal and confirm `pwd`; use a Files directory and file row terminal button and confirm `pwd`.
5. Reload the page; confirm the same shell PID. Close the terminal; confirm the process ended; exit a shell and use New terminal.
6. In the folder picker, use New file and New folder, upload a file (and a duplicate name), and upload a folder containing nested files; confirm the on-disk files, nested layout, numbered collision names and notice messages, and that the picker opens a terminal in the folder.
7. Open Files and preview an image, a text file and edit mode; confirm the metadata header is a single compact line with path, size, modified and permissions, the file view fills the remaining dialog, and the footer actions still work. Repeat at a narrow viewport.
8. Open the browser console; confirm no uncaught errors. Delete temporary test files.
