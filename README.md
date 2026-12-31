# DueTray

![The days go by on a calendar and every reminder counts down. When one is due, an alert appears next to the clock; clicking "Done" moves it to next year](docs/images/hero.gif)

**Reminders that live next to the clock.** DueTray is a portable Windows app for everything with a date: appointments, renewals, expiry dates, payments and that backup you keep putting off. It waits in the tray, shows how many days are left, and alerts you when it is time, with its window closed.

![The Renewals tab of DueTray, in groups by date, with the days left for each one and what they cost per month and per year](docs/images/screenshot.png)

**Download:** get the latest `DueTray-<version>-portable-win64.zip` from [Releases](../../releases), unzip the folder and run `DueTray.exe`. There is nothing to install.

## Highlights

- **Sorted by what comes first.** One tab per type of reminder. What is overdue goes on top, and the passport of 2036 stays at the bottom without bothering anyone.
- **Alerts you can answer.** Windows notifications with "Done" and "Remind me tomorrow", without opening the app.
- **It knows what happens next.** An errand disappears once done, a renewal moves to its next date, and a direct debit goes on by itself.
- **When did I last do that?** Counts the days since a backup or an oil change, and alerts you if you set a limit.
- **Yours and private.** No account and no install. Everything is saved in a folder next to the app, with daily backups, and your reminders never leave your PC.

## All features

- **Five types of reminder:**
  - Appointments and errands, with a time if they have one.
  - Renewals, such as insurance, domains and documents. They turn yellow when there is less than a year left.
  - Expiry dates, such as warranties and trademarks.
  - Payments, with their amount.
  - Last time done, which counts the days since then.
- **Repeats** every so many days, months or years. A payment on the 31st falls on the last day of shorter months and then returns to the 31st.
- **Automatic charges:** mark a payment or renewal as automatic. It alerts you, and moves to the next date without marking it.
- **Costs:** what your payments and your renewals add up to per month and per year, in euros, dollars and pounds.
- **Your own tabs:** double-click one to rename it, and drag them into the order you like. A number shows how many reminders are for today or late.
- **Alerts:**
  - From 1 to 90 days before, and again on the day, at the time you choose. Appointments with a time also alert one hour before.
  - Overdue reminders alert once a day until they are done.
  - If the computer was off, you get what you missed when it is back.
- **Tray:** closing the window leaves DueTray running. It can start with Windows, if you want it to.
- **Notes** on any reminder, also shown in its alert.
- **Safe:** saves by itself, undo and redo, a backup for each of the last 14 days of use, and copies to move your reminders to another PC.
- **Shortcuts:** `Ctrl+N` new reminder, `Ctrl+Z` undo, `Ctrl+Y` redo.
- **Interface:** English and Spanish, dark, with the background and accent colors you choose. Colors with a meaning, such as overdue, stay the same.
- **Private:** the only connection asks GitHub, once a day at most, whether there is a new version. It sends nothing about you, and you can turn it off.

Requirements: Windows 11 with Microsoft Edge WebView2, which is already included. The .exe is not signed, so SmartScreen may warn the first time. Choose "More info" and then "Run anyway".

## Building on Windows

1. Install [Rust](https://rustup.rs) with the Visual Studio Build Tools ("Desktop development with C++" workload).
2. In `src-tauri/`, run `cargo build --release`. The executable is written to `src-tauri/target/release/duetray.exe`.

DueTray is built with Tauri 2 (Rust) and plain JavaScript modules, with no JS dependencies. To try the interface in a browser, run `npm run dev` with [Node.js](https://nodejs.org) 22 and open http://localhost:5180.

## Tests

`npm test` needs Node.js 22 and installs nothing. It checks dates and repeats, when each alert is due, saving and backups, and both languages.

`node tests/ui/run.mjs` drives the whole interface in a browser. It needs [Playwright](https://playwright.dev). `scripts/smoke.ps1` opens the built app on Windows and waits for a real alert.

## License

DueTray is source available under the [MIT License with the Commons Clause](LICENSE). You can use it for free, also at work, read the code and change it. You cannot sell DueTray, or a product or service whose value comes mostly from it.

The libraries inside the app keep their own licenses, listed in `THIRD-PARTY-NOTICES.txt` in the download. The typeface is [Figtree](https://github.com/erikdkennedy/figtree), under the [SIL Open Font License](src/fonts/OFL.txt).
