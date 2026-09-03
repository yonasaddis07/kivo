$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbsPath = Join-Path $projectDir 'start-myflow-silent.vbs'
$icoPath = Join-Path $projectDir 'app-icon.ico'

if (-not (Test-Path $icoPath)) {
    $iconScript = Join-Path $projectDir 'generate-icon.ps1'
    if (Test-Path $iconScript) {
        & $iconScript
    }
}

$WshShell = New-Object -ComObject WScript.Shell
$startupFolder = [Environment]::GetFolderPath('Startup')
$desktopFolder = [Environment]::GetFolderPath('Desktop')

# Clean up corrupted or old shortcuts
Get-ChildItem -Path $startupFolder -Filter "*.lnk" | ForEach-Object {
    if ($_.Name -like "*á*" -or $_.Name -like "*?*" -or $_.Name -eq "MyFlow.lnk" -or $_.Name -eq "ፈጽም.lnk") {
        Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue
    }
}

Get-ChildItem -Path $desktopFolder -Filter "*.lnk" | ForEach-Object {
    if ($_.Name -like "*á*" -or $_.Name -like "*?*" -or $_.Name -eq "MyFlow.lnk" -or $_.Name -eq "ፈጽም.lnk") {
        Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue
    }
}

# 1. Startup Shortcut
$startupShortcutPath = Join-Path $startupFolder 'MyFlow - Fetsim.lnk'
$startupShortcut = $WshShell.CreateShortcut($startupShortcutPath)
$startupShortcut.TargetPath = 'wscript.exe'
$startupShortcut.Arguments = "`"$vbsPath`""
$startupShortcut.WorkingDirectory = $projectDir
$startupShortcut.Description = 'MyFlow (Fetsim) - Personal Kanban and Focus'
if (Test-Path $icoPath) {
    $startupShortcut.IconLocation = "$icoPath,0"
}
$startupShortcut.Save()
Write-Host "[OK] Added to Windows Startup: $startupShortcutPath" -ForegroundColor Green

# 2. Desktop Shortcut
$desktopShortcutPath = Join-Path $desktopFolder 'MyFlow - Fetsim.lnk'
$desktopShortcut = $WshShell.CreateShortcut($desktopShortcutPath)
$desktopShortcut.TargetPath = 'wscript.exe'
$desktopShortcut.Arguments = "`"$vbsPath`""
$desktopShortcut.WorkingDirectory = $projectDir
$desktopShortcut.Description = 'MyFlow (Fetsim) - Personal Kanban and Focus'
if (Test-Path $icoPath) {
    $desktopShortcut.IconLocation = "$icoPath,0"
}
$desktopShortcut.Save()
Write-Host "[OK] Created Desktop Shortcut: $desktopShortcutPath" -ForegroundColor Green

Write-Host ""
Write-Host "App is installed and ready on your Desktop and Startup!" -ForegroundColor Cyan
