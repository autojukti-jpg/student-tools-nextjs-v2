@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js install koro: https://nodejs.org & pause & exit /b 1)
if not exist node_modules call npm ci || (pause & exit /b 1)
start "" cmd /c "timeout /t 8 >nul & start http://localhost:3000/student-tools-nextjs/"
call npm run dev
pause
