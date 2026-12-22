@echo off
title Lomi Installer
cd /d "%~dp0"
echo ========================================================
echo             Installing Lomi App
echo ========================================================
echo.

:: Build latest assets
echo [*] Building production bundle...
call npm run build

echo.
echo [*] Setting up Desktop and Startup shortcuts...
powershell -ExecutionPolicy Bypass -File .\setup-startup.ps1

echo.
echo ========================================================
echo  [DONE] Lomi is installed on your laptop!
echo  You can now launch it directly from your Desktop icon.
echo ========================================================
echo.
pause
