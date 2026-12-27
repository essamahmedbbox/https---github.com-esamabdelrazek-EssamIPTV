@echo off
cd /d "%~dp0"
title Essam IPTV
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server.ps1"
if errorlevel 1 pause
