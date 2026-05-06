@echo off
echo ========================================
echo   CRM System - Modo Portatil
echo ========================================
echo.
echo Iniciando servidores...

cd /d "%~dp0"

start "CRM Backend" cmd /k "cd backend && node src\index.js"

timeout /t 2 /nobreak > nul

start "CRM Frontend" cmd /k "cd frontend\public && http-server -p 3001 --proxy http://localhost:3000"

echo.
echo ========================================
echo   CRM System iniciado com sucesso!
echo ========================================
echo.
echo   Backend API: http://localhost:3000
echo   Interface:  http://localhost:3001
echo.
echo   Pressione qualquer tecla para sair...
pause > nul