# Architecture

```
index.html ─ app.js ──┬─ model.js     reminders, dates, repeats, groups, costs, edits   (pure)
                      ├─ alerts.js    when to alert                                     (pure)
                      ├─ history.js   undo and redo                                     (pure)
                      ├─ format.js    dates, amounts and alerts as text
                      ├─ i18n.js      texts in English and Spanish
                      ├─ store.js     one file, backups, repair   ← files (io.js, or a fake in tests)
                      ├─ setup.js     joins common/ (language, colors, new versions) with this app
                      ├─ io.js        Tauri or browser: files, native commands, events
                      └─ ui/  list.js     groups, rows, costs, welcome
                              tabs.js     tabs: open, rename, reorder
                              dialogs.js  editor, next date
                              dom.js      h, $, toast
main.rs   files · Windows alerts · tray · startup · single instance · clock
```

## Data
Described at the top of `src/model.js`. One flat list; groups, days left and costs are worked out when drawing.

## Life of an alert
1. `main.rs` emits "tick" every 15 s, also with the window hidden.
2. `tick()` in `app.js` asks `pending()` for the reminders with a moment between `told` and now. Missed moments of one reminder count once.
3. It sets `told`, moves automatic payments whose date has passed, saves, and calls the command `notify`.
4. Windows answers through the event "alert" with `{ id, action }`: `done`, `later` or `open` (a click on the alert, which Rust also uses to show the window).
5. If `notify` fails, the reason is kept in `settings.alertProblem` and the window opens with it.

## Closing
The window only hides. "Quit" in the tray emits "quit"; `app.js` saves and calls `quit_app`. Without an answer in 3 s, Rust quits anyway.

## Files
`DueTray_data/` next to the exe, or `%APPDATA%\DueTray` when that folder is not writable:
`reminders.json` (data and settings), `backups/reminders-YYYY-MM-DD.json`, `reminders-damaged-*.json`, `icon.png` (for the alerts), `webview/` (also language and colors), `instance.lock`.

Network: only `common/base.js` connects, to `api.github.com`, for the number of the last release. The `csp` allows nothing else, and
`open_url` opens only pages of this repository.

Registry, current user only: `Software\Classes\AppUserModelId\alejandrodeveloper7.DueTray` (name and icon of the alerts) and, if chosen, the value `DueTray` in `Run`.
Where `Run` cannot be written, `DueTray.lnk` in the Startup folder instead.
