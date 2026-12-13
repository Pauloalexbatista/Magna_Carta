@echo off
title Magna Carta Tattoo - Servidor Local (Site + Backoffice)
cd /d "%~dp0"

echo ==================================================
echo   Magna Carta Tattoo - Servidor Local
echo ==================================================
echo.
echo   Site Publico: http://localhost:3000
echo   Backoffice:   http://localhost:3000/admin
echo   Password:     magnacarta2026
echo.
echo   Prima Ctrl+C ou feche esta janela para parar.
echo ==================================================
echo.

where node >nul 2>&1
if %errorlevel%==0 (
    start "" "http://localhost:3000"
    node --no-warnings server.js
    goto :eof
)

echo [Aviso] Node.js nao encontrado. A iniciar modo estatico com Python...
where python >nul 2>&1
if %errorlevel%==0 (
    start "" "http://localhost:8000"
    python -m http.server 8000
    goto :eof
)

start "" "index.html"
pause
