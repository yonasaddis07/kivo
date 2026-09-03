$startupFolder = [Environment]::GetFolderPath('Startup')
$startupShortcutPath = Join-Path $startupFolder "MyFlow.lnk"
if (Test-Path $startupShortcutPath) {
    Remove-Item $startupShortcutPath -Force
    Write-Host "✓ Removed MyFlow from Windows Startup." -ForegroundColor Yellow
} else {
    Write-Host "MyFlow was not found in Windows Startup."
}
