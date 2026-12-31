# DueTray – working rules

Portable Windows 11 desktop app (Tauri 2 + vanilla JS) for everything with a date: appointments, renewals, expiry dates, payments
and things last done. It stays in the tray and alerts with Windows notifications.

## Before touching code
1. Read `docs/progress.md` (current state, next steps).
2. Read `docs/catalog.md` before creating **any** function, module, command, dependency or UI pattern.
   If something similar exists, reuse or extend it. Do not duplicate.
3. Skim `docs/mistakes.md` so known errors are not repeated.
4. For structural changes, read `docs/architecture.md` and the relevant entries in `docs/decisions.md`.

## After every change (same commit)
- `docs/progress.md`: update state, done items, next steps.
- `docs/catalog.md`: add / change / remove every module, export, command, dependency or reusable helper you touched.
- `docs/decisions.md`: add an entry for any non-obvious choice (what, why, alternatives rejected).
- `docs/mistakes.md`: add any bug or wrong approach worth not repeating, with the fix.
- `docs/architecture.md`: update if layers, data flow or file layout changed.

## Checks and releases
- Run `npm test` (Node 22, no install) before every commit. CI runs it too.
- UI changes: `NODE_PATH=$(npm root -g) node tests/ui/run.mjs [screenshot folder]` (needs Playwright installed globally;
  `ONLY=<part of a name>` runs one scenario). A new flow adds a scenario.
- CI opens the built exe on Windows and waits for a real alert (`scripts/smoke.ps1`); its screenshot is an artifact of the run.
- Rust changes: `cargo check --target x86_64-pc-windows-gnu` in `src-tauri` (needs `gcc-mingw-w64-x86-64`).
- Release: write `packaging/release-notes/X.Y.Z.md` for users, bump the version (see below) and merge to `main`. GitHub
  Actions builds on Windows and, when no release `vX.Y.Z` exists yet, creates the tag and publishes the portable zip.
  A merge without a version bump builds but publishes nothing. Never hand-build release zips.

## Public repo
- Treat the repo as public. `README.md` is for people who use the app, in this order: title, animated GIF that explains
  the app with little text, short description, screenshot, 4 or 5 highlights, all features, how to build and test.
  Release and documentation details stay in this file and `docs/`.
- Docs, comments, test data, commits, PRs and release notes are neutral: no personal data, no quotes of conversations, no
  notes about who asked for or tested something, no session links.
- After a visible UI change, remake the README images: `NODE_PATH=$(npm root -g) node tests/ui/images.mjs`.

## Code rules
- `src/model.js`, `alerts.js`, `history.js`, `store.js`, `format.js` and `i18n.js` have no DOM and no Tauri. The current moment is an argument.
- Every edit of the data goes through `change()` in `app.js`. When to alert is decided only in `alerts.js`, and sent only by `tick()`.
- Never rely on timers of the webview for alerts: the window is usually hidden. The clock is the "tick" event of `main.rs`.
- An edit that changes a date sets `told` (use `setDate`), or old alerts come back.
- A new field needs its line in `newReminder` and `normalize`, or it is lost when the file is opened. A field of some kinds only goes in `HAS`.
- `src/io.js` is the only module that knows about Tauri. `src/ui/` draws and hands over values. `src/app.js` owns the state `S` and wires everything.
- `src/common/` is the common base shared by several apps. Never edit it for DueTray only: read its `README.md` first.
- The only address the app contacts is `api.github.com` (`csp` in `tauri.conf.json`). `open_url` opens only pages of this repository.
- The license is MIT with the Commons Clause: write "source available", never "open source".
- Every text of the interface lives in `src/i18n.js`, in English and Spanish at the same time.
- User text reaches the DOM only as text nodes (`h()` in `ui/dom.js`), never as HTML.
- Rust (`src-tauri/src/main.rs`) only does what the webview cannot. Keep commands small and generic. Nothing outside the data folder
  except the name for alerts and the startup entry described in `packaging/README.txt`.
- No new runtime dependency without a decision entry. The JS side has zero dependencies on purpose.
- Dark theme only; colors come from the CSS variables in `src/styles.css`. A new grey (surface, line, dim text) is one more variable there
  and in `GREYS` (`src/setup.js`), or it ignores the background color. `--late` and `--soon` never use `--accent`.
- Bump the version in `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, the root package in `src-tauri/Cargo.lock` and
  the `assemblyIdentity` in `src-tauri/windows-app-manifest.xml` (as X.Y.Z.0) together. CI fails if they differ.
