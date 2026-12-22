$roadStartup = [Environment]::GetFolderPath('Startup')
$roadVbsPath = Join-Path $PSScriptRoot 'start-myflow-silent.vbs'
$roadShell = New-Object -ComObject WScript.Shell
Get-ChildItem -LiteralPath $roadStartup -Filter '*.lnk' | ForEach-Object {
    $roadShortcut = $roadShell.CreateShortcut($_.FullName)
    if ($roadShortcut.Arguments.Contains($roadVbsPath) -or $roadShortcut.TargetPath -eq $roadVbsPath) {
        Remove-Item -LiteralPath $_.FullName
        Write-Output 'Removed Road from Windows Startup.'
    }
}
