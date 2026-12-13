@echo off
rem Hello, Packet! launcher. Usage: play.cmd [preview]  (logic and messages: scripts\play.mjs)
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install it from https://nodejs.org/
  pause
  exit /b 1
)
node scripts\play.mjs %*
set "RC=%errorlevel%"
rem Keep the window open on failure so the message can be read after a double-click.
if not "%RC%"=="0" if not defined NO_PAUSE pause
exit /b %RC%
