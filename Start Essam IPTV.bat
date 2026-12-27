@echo off
cd /d "%~dp0"
set "NODE=%ProgramFiles%\nodejs\node.exe"
if not exist "%NODE%" set "NODE=node"
"%NODE%" scripts\desktop.js
if errorlevel 1 (
  echo.
  echo Essam IPTV did not start. Install Node.js, then try again.
  pause
)
