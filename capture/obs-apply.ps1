# Closes OBS politely, applies obs-setup.mjs, then reopens OBS.
# Run from capture/:  & .\obs-apply.ps1  [extra options for obs-setup.mjs]
$ErrorActionPreference = "Stop"
$obs = Get-Process obs64 -ErrorAction SilentlyContinue
if ($obs) {
    Write-Host "Closing OBS..."
    $obs | ForEach-Object { $_.CloseMainWindow() | Out-Null }
    $obs | Wait-Process -Timeout 20 -ErrorAction SilentlyContinue
    if (Get-Process obs64 -ErrorAction SilentlyContinue) { throw "OBS did not close. Close it by hand and run this again." }
}
node "$PSScriptRoot\obs-setup.mjs" @args
if ($LASTEXITCODE -ne 0) { throw "obs-setup.mjs failed" }
$bin = "C:\Program Files\obs-studio\bin\64bit"
Start-Process -FilePath "$bin\obs64.exe" -WorkingDirectory $bin
Write-Host "OBS reopened."
