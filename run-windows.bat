@echo off
title Desktop Buddies Launcher
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not on PATH.
  echo Please install Node.js LTS from https://nodejs.org/
  echo.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm was not found on PATH.
  echo Please reinstall Node.js LTS from https://nodejs.org/
  echo.
  pause
  exit /b 1
)

if not exist "node_modules\electron" (
  echo Installing dependencies for Desktop Buddies - first run only...
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERROR] npm install failed. Check the message above.
    pause
    exit /b 1
  )
)

if not exist "node_modules\electron\dist\electron.exe" (
  echo Downloading Electron runtime binary - first run only...
  node "node_modules\electron\install.js"
  if errorlevel 1 (
    echo.
    echo [ERROR] Electron binary download failed. Check your internet connection or message above.
    pause
    exit /b 1
  )
)

echo Launching Desktop Buddies on your Windows desktop...
echo Keep this window open while your buddy runs, or press Ctrl+C to quit.
echo.
call npm start
if errorlevel 1 (
  echo.
  echo [ERROR] Desktop Buddies exited with an error. Check the message above.
  pause
  exit /b 1
)
