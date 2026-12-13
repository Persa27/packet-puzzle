@echo off
rem Hello, Packet! test launcher. Usage: test.cmd [watch | <test file>]  (logic and messages: scripts\test.mjs)
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install it from https://nodejs.org/
  pause
  exit /b 1
)
node scripts\test.mjs %*
set "RC=%errorlevel%"
rem Without arguments (e.g. double-click) wait for a key so the result can be read.
if "%~1"=="" if not defined NO_PAUSE pause
exit /b %RC%
