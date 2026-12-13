@echo off
title Magna Carta Tattoo - Teste Local do Backend
cd /d "%~dp0"

echo ==================================================
echo   Magna Carta Tattoo - Teste Local do Backend
echo ==================================================
echo.
echo   API Publica:  http://localhost:3000/api/site-data
echo   Backoffice:   http://localhost:3000/admin
echo   Utilizador:   admin
echo   Password:     magnacarta2026
echo.
echo ==================================================
echo.

where node >nul 2>&1
if not %errorlevel%==0 (
    echo [ERRO] Node.js nao encontrado neste computador.
    pause
    goto :eof
)

netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul 2>&1
if %errorlevel%==0 (
    echo [OK] O servidor backend ja esta a correr na porta 3000.
    echo A abrir o Backoffice (/admin) e a API (/api/site-data)...
    start "" "http://localhost:3000/admin"
    start "" "http://localhost:3000/api/site-data"
    pause
    goto :eof
)

echo A iniciar o servidor backend na porta 3000...
start "" "http://localhost:3000/admin"
node --no-warnings server.js
