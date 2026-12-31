# Decisions

Format: **ID · title** – decision, why, alternatives rejected. Never delete; mark superseded.

**D-001 · Same stack as the sibling apps: Tauri 2 + plain ES modules**
CI release, exe metadata, manifest, portable folder, storage, history and test harness come from BoardWeave; tray and startup from BuildLens.

**D-002 · Five kinds, three behaviors**
Once (errands), repeated (renewals, expiry dates, payments) and counted from the last time. The kinds are how people sort these things;
the behavior follows from `every`, so there is one shape of data and one way to mark as done.

**D-003 · The clock is in Rust, the decisions in JS**
A hidden webview slows its timers down. Rust only says "tick"; what is due is worked out in a pure module that tests can run at any moment.

**D-004 · Native Windows notifications, through tauri-winrt-notification**
They follow "Do not disturb" and stay in the notification center. The official Tauri plugin does not report which button was pressed
on desktop, and answering without opening the app is the point. Rejected: an own window over the others.

**D-005 · Registry through a library, not through reg.exe**
Alerts of a portable app need their name in the registry of the user, and starting with Windows needs a value there. Launching reg.exe
at every start looks suspicious to antivirus software.

**D-006 · `told` is a moment, not a mark per alert**
Everything up to that moment is given. Several missed alerts become one, nothing repeats after a restart, and there is no list to clean up.

**D-007 · Overdue alerts once a day**
Until it is done, moved or deleted. Rejected: only once, which is how things get forgotten.

**D-008 · Automatic payments never become overdue**
Nobody marks a direct debit every month. They alert and go on.

**D-009 · "Remind me tomorrow" does not change the date**
The alert can come days before the date, and moving it would lose the real one. "Move to tomorrow" is a button of the list, only for errands of today or late.

**D-010 · Starting with Windows is offered, never assumed**
It is asked once, after the first reminder. Every launch writes the path again, because a portable folder can move.

**D-011 · No examples on the first run**
They would alert. The welcome explains the five kinds, and each one opens the editor.

**D-012 · CI opens the real exe**
The interface tests use a fake backend. `scripts/smoke.ps1` checks on Windows what they cannot: that the app starts, alerts, saves and refuses a second copy.

**D-013 · Startup shortcut when the registry refuses**
Security software or a policy can deny writing in the `Run` key. The Startup folder is the other documented place, visible and easy to remove
for the user. The registry goes first because it leaves no file behind. If both are refused, both reasons are shown.

**D-014 · One tab per kind, without "All"**
The kinds are looked at separately. What the general view gave is kept in the number on each tab: reminders for today or late.
Names and order are settings, not data: they are not undone, and a copy added from another PC does not change them.

**D-015 · No connection with the phone for now**
The app is for a computer used every day, where its own alerts are enough, and staying offline keeps it simple. If it is ever needed, the studied way is
one-way copying to a calendar of its own in Google Calendar: the phone alerts even with the PC off, and no server is needed. Scope
`calendar.app.created`. It needs an OAuth client in Google Cloud; until Google verifies the app, a warning is shown and new users are limited to 100.

**D-016 · MIT with the Commons Clause**
The code can be read, used at work and changed, but the app cannot be sold. The plain MIT License was replaced because it allows
reselling it. Write "source available", never "open source".

**D-017 · Common base as a copied folder**
Settings, languages, colors and the notice of new versions are the same in several apps. `src/common/` is copied unchanged and has a
version number. A package or a submodule was rejected: the apps have no build step, and one repository should be enough to build.

**D-018 · New versions are looked for at every tick**
The app stays open for weeks, so asking only when it starts would not be enough. The base answers without connecting until a day has passed.
The notice is a button in the window, not a Windows alert: those are only for what the person asked to remember.
