param([switch]$PreserveStartup)
$ErrorActionPreference = 'Stop'
$projectDir = $PSScriptRoot
$vbsPath = Join-Path $projectDir 'start-myflow-silent.vbs'
$serverVbsPath = Join-Path $projectDir 'start-server-silent.vbs'
$icoPath = Join-Path $projectDir 'app-icon.ico'
if (-not (Test-Path -LiteralPath $icoPath)) { & (Join-Path $projectDir 'generate-icon.ps1') }
$shell = New-Object -ComObject WScript.Shell
$desktopDir = [Environment]::GetFolderPath('Desktop')
$startupDir = [Environment]::GetFolderPath('Startup')
$folders = @($desktopDir, $startupDir)

foreach ($folder in $folders) {
    $isStartup = ($folder -eq $startupDir)
    $targetVbs = if ($isStartup) { $serverVbsPath } else { $vbsPath }
    $existing = @(Get-ChildItem -LiteralPath $folder -Filter '*.lnk' -ErrorAction SilentlyContinue | Where-Object {
        $link = $shell.CreateShortcut($_.FullName)
        $link.Arguments.Contains($vbsPath) -or $link.Arguments.Contains($serverVbsPath) -or $link.TargetPath -eq $vbsPath
    })
    if ($PreserveStartup -and $isStartup -and $existing.Count -eq 0) { continue }
    $destination = Join-Path $folder 'Lomi.lnk'
    $shortcut = $shell.CreateShortcut($destination)
    $shortcut.TargetPath = 'wscript.exe'
    $shortcut.Arguments = '"' + $targetVbs + '"'
    $shortcut.WorkingDirectory = $projectDir
    $shortcut.Description = 'Lomi - Personal Flow Workspace'
    $shortcut.IconLocation = "$icoPath,0"
    $shortcut.Save()
    foreach ($old in $existing) {
        if ($old.FullName -eq $destination) { continue }
        Remove-Item -LiteralPath $old.FullName -Force -ErrorAction SilentlyContinue
    }
    Write-Output "Updated shortcut: $destination"
}
