# Progress

_Version: 0.2.0_

## State
The interface is checked in headless Chromium with a fake backend, and the Rust side compiles for Windows.
Still to be checked by hand on Windows: the buttons of an alert, file dialogs, quitting from the tray.

## Done (v0.2.0)
- Starting with Windows also works where apps cannot write in the startup list of the registry.
- One tab per kind, without "All". Tabs can be renamed and reordered, and count what is for today or late.
- The cost per month and per year are two separate figures.

## Done (v0.1.0)
- Five kinds of reminder in one list by date, with repeats, amounts, notes and costs.
- Windows alerts with "Done" and "Remind me tomorrow"; automatic payments; overdue alerts once a day; one alert when there are many.
- Tray, start with Windows, single instance.
- One data file with daily backups, repair of damaged files, copies, undo and redo.
- English and Spanish.

## Next steps
- **Google Calendar.** One way, from the PC to the phone: the app creates its own calendar in the account of the user and copies dates and
  alerts, so the phone alerts even if the PC is off. Optional, with a choice of kinds. Narrowest scope: `calendar.app.created`. Needs an OAuth client
  in Google Cloud; until Google verifies the app, a warning is shown and new users are limited to 100.

## Ideas, not decided
- Marking as done from the phone (reading the calendar back, or an own Android app).
- A history of what was done and paid. Search.
