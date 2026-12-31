# Catalog – what exists (check here before creating anything)

Keep this in sync with the code, in the same commit.

## Dependencies
| Name | Version | Where | Why |
|---|---|---|---|
| tauri | 2 (`custom-protocol`, `tray-icon`) | Rust | Window, tray, commands, events |
| tauri-build | 2 | Rust build | Codegen, Windows resources |
| tauri-plugin-dialog | 2 | Rust + `T.dialog` | Open / save dialogs for copies |
| tauri-winrt-notification | 0.7 | Rust | Windows alerts with buttons (D-004) |
| windows | 0.61 (`Win32_System_Com`, `Win32_UI_Shell`) | Rust | Shortcut in the Startup folder (D-013). Same version that tauri-winrt-notification uses |
| windows-registry | 0.5 | Rust | Name of the alerts, startup entry (D-005) |
| serde | 1 | Rust | Arguments of `notify` |
| Figtree | 6.0.0 of `@fontsource-variable/figtree`, latin and latin-ext | `src/fonts/` | Typeface |
| rcedit | v2.0.0 | CI only | FileDescription on the exe |

## Rust commands (`src-tauri/src/main.rs`)
| Command | Signature | Notes |
|---|---|---|
| `read_data`, `write_data`, `list_data`, `remove_data` | by name | Cannot leave the data folder (`in_data`). `write_data` = temp file + rename |
| `read_copy`, `write_copy` | `(path)`, `(path, text)` | A file chosen in a dialog |
| `notify` | `(id, title, body, buttons [{label, action}], stay)` | `stay` = on screen until answered |
| `get_autostart`, `set_autostart` | `() → bool`, `(enabled)` | Starts with `--tray`, hidden. Registry, or a shortcut in the Startup folder |
| `set_tray` | `(open, quit, tooltip)` | Texts in the language of the app |
| `show_window`, `quit_app` | | |
| `open_url` | `(url)` | Opens a page of this repository in the browser; anything else is refused |

Events to JS: `tick` (15 s), `alert { id, action }`, `hidden` (window closed), `quit` (save, then call `quit_app`).
`DueTray.exe --startup on|off` changes the start with Windows and quits (used by `scripts/smoke.ps1`).
Helpers: `run_entry`, `set_run_entry`, `startup_link`, `write_link`, `refresh_autostart`, `write_safely`, `resolve_data_dir`, `single_instance`, `register_alerts`, `show_main`, `tray_menu`, `ask_to_quit`, `start_clock`.

## Pure modules
| Module | Exports |
|---|---|
| `src/model.js` | Constants `KINDS`, `UNITS`, `WARN`, `CURRENCIES`, `DEFAULTS`, `HAS`, `GROUPS`, `VERSION`. Days: `dayOf`, `stamp`, `toDate`, `gap`, `plus`. Reading: `due`, `nextDate`, `byDate`, `groupOf`, `isSoon`, `monthly`. Edits in place: `newReminder`, `tidy`, `setDate`, `complete`, `advance`. Files: `normalize`, `onlyNew`, `uid` |
| `src/alerts.js` | `moments`, `pending`, `markTold`, `remindTomorrow`, `HOUR`, `MAX` |
| `src/history.js` | `createHistory(limit) → {push, undo, redo, canUndo}` |
| `src/store.js` | `createStore(files, options) → {load, save, flush}`, `serialize`, `deserialize`, `DATA`, `BACKUPS`, `KEEP` |
| `src/format.js` | `dateText(day, today)`, `money(n, cur)`, `repeatText(r)`, `alertText(r, now) → {title, body}` |
| `src/i18n.js` | `TEXTS`, `t(key, …)` (also the texts of the base), `setLang`, `getLang` |
| `src/common/` | Common base of several apps, copied as it is: see its `README.md`. `createBase`, `wireBase`, rules of colors and versions |
| `src/setup.js` | `startBase({oldLang, onChange}) → base`, `REPO`; `GREYS`, the variables that follow the background |
| `src/io.js` | `appVersion`, `openUrl`, `files`, `saveCopy`, `openCopy`, `on(event, fn)`, `native`, `IS_TAURI` |

## UI
| Module | Exports |
|---|---|
| `src/ui/dom.js` | `$`, `h(spec, props, …)`, `toast(msg, err)`, `editInPlace(node, value, label, done)` |
| `src/ui/tabs.js` | `drawTabs(app)`, `tabOrder(saved)` |
| `src/ui/list.js` | `drawList(app, shown)`, `drawCost(shown)` |
| `src/ui/dialogs.js` | `setUpDialogs()`, `openEditor(r, nameOf, {save, remove})`, `openNext(r, today, {done, stop})` |

Patterns:
- Name of a kind on screen: `app.nameOf(kind)`, never `t(kind)`, because tabs can be renamed. The open tab is `app.tab`; change it with `app.openTab(kind)`.
- `change(edit, message)` in `app.js` for every edit; `finish(id, date)` to mark as done from anywhere.
- `#notice` (`drawNotice`) for something that needs an answer; `toast` for the rest.
- Fixed texts of `index.html`: `data-t`, `data-t-title` and `data-t-aria-label`, written by `base.localize()`.
- Buttons with only an icon in the top bar: class `square`, with `data-t-title` and `data-t-aria-label`. Settings is the last one, and the notice
  of a new version goes after it, as in the sibling apps.
- A text of the base that has to be different here has the same key in `src/i18n.js` (`base.keep`).
- Dialogs are `<dialog>`; a button with `data-close` closes its own.
- Colors by meaning: `--late`, `--soon`. `--accent` / `--on-accent` for actions and focus. A new grey is a variable of `:root` and one more name in `GREYS`.

## Scripts and tests
- `scripts/dev-server.mjs` (`npm run dev`), `scripts/icon.mjs` (icons from `icon.svg`), `scripts/notices.mjs` (licenses for the zip), `scripts/smoke.ps1` (real exe on Windows).
- `tests/*.test.mjs`: model, alerts, store, texts and history, and the common base with the greys of the app.
- `tests/ui/app.mjs`: the app in Chromium with files in memory and its own clock: `at(moment)`, `alerts()`, `event(name, payload)`, `tab(name)`, `tabs()`, `row(title)` and `act(title, button)` in the open tab, `seen(name)`, `saved()`.
  `sample.mjs` = invented reminders, `run.mjs` = scenarios, `images.mjs` = README images.
