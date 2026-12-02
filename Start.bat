@echo off
REM (c) 2026 TIA Corporation - Global Technology Systems, tiacorp00@gmail.com
chcp 65001 >nul
title Lumina Zvuki - keep this window open
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto nonode
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=12)?0:2)" >nul 2>nul
if errorlevel 1 goto oldnode

node server.mjs
if errorlevel 1 pause
exit /b

:nonode
echo.
echo   [EN] Node.js was not found. Install Node.js 22.12 or newer (LTS):
echo        https://nodejs.org/
echo        After installing, close this window and run Start.bat again.
echo.
echo   [RU] Не найден Node.js. Установите Node.js 22.12 или новее (версия LTS):
echo        https://nodejs.org/
echo        После установки закройте это окно и запустите Start.bat снова.
echo.
pause
exit /b 1

:oldnode
echo.
echo   [EN] Your Node.js is too old (22.12 or newer is required). Yours:
node -v
echo        Download a newer version: https://nodejs.org/
echo.
echo   [RU] Версия Node.js слишком старая (нужна 22.12 или новее). Ваша:
node -v
echo        Скачайте новую версию: https://nodejs.org/
echo.
pause
exit /b 1
