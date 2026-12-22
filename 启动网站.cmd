@echo off
cd /d "%~dp0"
where npm >nul 2>&1 || (echo Install Node.js LTS from https://nodejs.org/ & pause & exit /b 1)
if not exist node_modules\.bin\vite.cmd (
 call npm ci || (pause & exit /b 1)
)
call npm run dev -- --open
if errorlevel 1 pause
