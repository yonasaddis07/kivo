@echo off
title MyFlow / ፈጽም Installer
cd /d "%~dp0"
echo ========================================================
echo             Installing ፈጽም (MyFlow) App
echo ========================================================
echo.

:: Build latest assets if dist does not exist or as part of install
echo [*] Building production bundle...
call npm run build

echo.
echo [*] Setting up Desktop and Startup shortcuts...
powershell -ExecutionPolicy Bypass -File .\setup-startup.ps1

echo.
echo ========================================================
echo  [DONE] ፈጽም (MyFlow) is installed on your laptop!
echo  You can now launch it directly from your Desktop icon.
echo ========================================================
echo.
pause
