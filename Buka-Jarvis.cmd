@echo off
setlocal
cd /d "%~dp0"
title Jarvis - Chief Brain
where.exe node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum ditemukan. Gunakan Node.js 22 atau lebih baru.
  pause
  exit /b 1
)
node tools\open-local.mjs
if errorlevel 1 pause
