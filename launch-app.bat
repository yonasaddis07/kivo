@echo off
cd /d "%~dp0"

:: Start the background Node server (exits silently if already running)
start /b "" node server.js

:: Wait until the app is ready before opening its window.
powershell -NoProfile -WindowStyle Hidden -Command "$ready = $false; for ($attempt = 0; $attempt -lt 60; $attempt++) { try { $response = Invoke-RestMethod 'http://127.0.0.1:5173/api/storage/status' -TimeoutSec 1; if ($response.engine -eq 'sqlite') { $ready = $true; break } } catch {}; Start-Sleep -Milliseconds 500 }; if (-not $ready) { exit 1 }"
if errorlevel 1 exit /b 1

:: Launch Lomi in clean App Mode instantly
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app=http://127.0.0.1:5173 --title="Lomi"
    exit /b
)

if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
    start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app=http://127.0.0.1:5173 --title="Lomi"
    exit /b
)

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
    start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=http://127.0.0.1:5173
    exit /b
)

if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
    start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app=http://127.0.0.1:5173
    exit /b
)

:: Fallback if paths differ
where msedge >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    start msedge --app=http://127.0.0.1:5173 --title="Lomi"
    exit /b
)

where chrome >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    start chrome --app=http://127.0.0.1:5173
    exit /b
)

:: Fallback to default browser
start http://127.0.0.1:5173
exit /b
