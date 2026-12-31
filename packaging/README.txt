DueTray {{VERSION}} - portable
==========================

Unzip the folder and run DueTray.exe. No install needed, nothing else to copy.

Your reminders are saved by themselves in "DueTray_data", next to the exe (when the folder is writable), with a backup
for each of the last 14 days of use. To update, quit DueTray from its tray icon, replace DueTray.exe and keep that folder.
To move a copy to another PC: Settings > Save a copy, and there, Settings > Add from a copy.

Connections: once a day at most, DueTray asks GitHub whether there is a new version. It sends nothing about you or
your reminders, and you can turn it off in Settings. There are no other connections.

First launch: Windows SmartScreen may say "Windows protected your PC" because the exe isn't digitally signed.
Click "More info" > "Run anyway".

Requires Microsoft Edge WebView2 Runtime (already included in Windows 11). If the app doesn't open, install it from:
https://developer.microsoft.com/microsoft-edge/webview2/

How it works
- Closing the window leaves DueTray next to the clock, so it can alert. To quit, right-click its icon > Quit.
- It only alerts while it is running: turn on "Start with Windows" in Settings.
- Try an alert from Settings. If none appears, check that Windows is not in "Do not disturb".
- What DueTray writes in Windows, for your user only: its name for the notifications
  (HKCU\Software\Classes\AppUserModelId\alejandrodeveloper7.DueTray) and, if you turn it on, its startup entry
  (in HKCU\Software\Microsoft\Windows\CurrentVersion\Run or, where that is not allowed, a shortcut in the Startup folder).
  To remove the app, turn that option off, quit, and delete the folder.

License: free to use, also at work. Selling DueTray is not allowed. See LICENSE.txt and THIRD-PARTY-NOTICES.txt.
