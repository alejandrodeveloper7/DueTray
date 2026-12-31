# Mistakes already made (do not repeat)

**M-001 · Test helpers replaced methods of Playwright**
Adding `emit` or `press` to the page object breaks Playwright from the inside. Names of helpers in `tests/ui/app.mjs` must not exist in `Page`.

**M-002 · A payment on the 31st drifted to the 28th**
Adding a month to 28 February gives 28 March. Each reminder keeps the day it belongs to (`day`), and `setDate` only changes it when a
different day was chosen.

**M-003 · Starting with Windows failed with "Access denied" (0x80070005)**
Writing in `Run` was taken for granted for the current user, and some computers deny it. There is a second way (D-013), and
`scripts/smoke.ps1` tests it by denying the permission.

**M-004 · A test that denied a permission could not give it back**
`Set-Acl` opens the registry key for writing, which the denied rule also blocks, and its error hid the real result. `smoke.ps1` keeps
the key open with only the right to change permissions.

**M-005 · Settings was a button with text**
The common base gives the contents, not the button, and it was drawn differently from the sibling apps. Before adding something shared, look at
how the others show it: same icon, same place.

## Inherited from the sibling apps (same stack)
- Build with MSVC on CI so `WebView2Loader.dll` is linked statically.
- FileDescription is only set by the rcedit step in CI; tauri-build ignores it.
- The development environment cannot push tags, so CI creates them.
- `[hidden]` needs `!important`, or any class with `display` wins.
