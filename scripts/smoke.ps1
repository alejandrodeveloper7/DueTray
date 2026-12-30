# Opens the built exe on Windows with a reminder that is due, and waits until the app alerts and saves it.
# Usage: scripts/smoke.ps1 <DueTray.exe> <screenshot.png>
param([string]$Exe, [string]$Shot)
$ErrorActionPreference = 'Stop'
$dir = Join-Path ([IO.Path]::GetTempPath()) "duetray-smoke-$PID"
New-Item -ItemType Directory "$dir/DueTray_data" | Out-Null
Copy-Item $Exe "$dir/DueTray.exe"
$file = "$dir/DueTray_data/reminders.json"
$today = Get-Date -Format 'yyyy-MM-dd'
$old = "$((Get-Date).AddDays(-1).ToString('yyyy-MM-dd'))T00:00"
$reminder = @{ id = 'a'; kind = 'errand'; title = 'Smoke test'; date = $today; warn = 0; note = 'Due today'; told = $old }
@{ app = 'DueTray'; version = 1; reminders = @($reminder); settings = @{ lang = 'en'; hour = '00:00'; askedStart = $true } } |
  ConvertTo-Json -Depth 5 | Set-Content $file -Encoding utf8NoBOM

$app = Start-Process "$dir/DueTray.exe" -PassThru
try {
  $data = $null
  foreach ($i in 1..60) {
    Start-Sleep 1
    if ($app.HasExited) { throw "DueTray closed by itself, code $($app.ExitCode)" }
    try { $data = Get-Content $file -Raw | ConvertFrom-Json -DateKind String } catch { continue } # being written
    if ($data.reminders[0].told -ne $old) { break }
  }
  Start-Sleep 3
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing
  $b = [System.Windows.Forms.SystemInformation]::VirtualScreen
  $image = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  [System.Drawing.Graphics]::FromImage($image).CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
  $image.Save($Shot)
  $data = Get-Content $file -Raw | ConvertFrom-Json -DateKind String
  if ($data.reminders[0].told -eq $old) { throw 'The app did not alert in 60 seconds' }
  if ($data.settings.alertProblem) { throw "Windows refused the alert: $($data.settings.alertProblem)" }

  $second = Start-Process "$dir/DueTray.exe" -PassThru
  if (-not $second.WaitForExit(10000)) { $second.Kill(); throw 'A second copy stayed open' }
  if ($app.HasExited) { throw 'The second launch closed the first' }
  Stop-Process -Id $app.Id -Force

  # Start with Windows, on a computer that allows the startup list of the registry and on one that does not
  $run = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
  $link = Join-Path ([Environment]::GetFolderPath('Startup')) 'DueTray.lnk'
  function Startup($value) { (Start-Process "$dir/DueTray.exe" "--startup $value" -Wait -PassThru).ExitCode }
  function InRegistry { $null -ne (Get-ItemProperty $run -ErrorAction SilentlyContinue).DueTray }
  if ((Startup on) -or -not (InRegistry) -or (Test-Path $link)) { throw 'Startup entry not written' }
  if ((Startup off) -or (InRegistry)) { throw 'Startup entry not removed' }
  # The key stays open with the right to change its permissions: denied to itself, Set-Acl could not undo this
  $key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($run.Replace('HKCU:\', ''), [Microsoft.Win32.RegistryKeyPermissionCheck]::ReadWriteSubTree,
    [System.Security.AccessControl.RegistryRights]'ReadPermissions, ChangePermissions')
  $acl = $key.GetAccessControl('Access')
  $deny = New-Object System.Security.AccessControl.RegistryAccessRule ([Security.Principal.WindowsIdentity]::GetCurrent().User, 'SetValue', 'Deny')
  $acl.AddAccessRule($deny); $key.SetAccessControl($acl)
  try {
    if ((Startup on) -or (InRegistry) -or -not (Test-Path $link)) { throw 'Startup shortcut not written' }
    $made = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
    if ((Split-Path $made.TargetPath -Leaf) -ne 'DueTray.exe' -or $made.Arguments -ne '--tray') { throw "Wrong shortcut: $($made.TargetPath) $($made.Arguments)" }
    if ((Startup off) -or (Test-Path $link)) { throw 'Startup shortcut not removed' }
  } finally { [void]$acl.RemoveAccessRule($deny); $key.SetAccessControl($acl); $key.Close() }
  Write-Host 'Start with Windows works, also without access to the registry list.'
  Write-Host 'DueTray opened, alerted, saved, and refused a second copy.'
} finally { if (-not $app.HasExited) { Stop-Process -Id $app.Id -Force } }
