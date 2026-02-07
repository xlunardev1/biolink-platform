@echo off
echo ╔════════════════════════════════════════╗
echo ║   🚀 LinkHub Setup Script              ║
echo ╚════════════════════════════════════════╝
echo.

:: Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js found
node --version
echo.

:: Navigate to server directory
cd server

echo 📦 Installing dependencies...
call npm install

echo.
echo 🗄️ Initializing database...
call npm run init-db

echo.
echo ╔════════════════════════════════════════╗
echo ║   ✅ Setup Complete!                   ║
echo ╚════════════════════════════════════════╝
echo.
echo 🚀 To start the server:
echo    cd server
echo    npm start
echo.
echo 🌐 Then open client\index.html in your browser
echo.
echo 📚 Read README.md for full documentation
echo.
pause
