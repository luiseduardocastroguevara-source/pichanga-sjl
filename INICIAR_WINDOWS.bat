@echo off
cd /d %~dp0
echo.
echo Pichanga SJL - iniciador inteligente
echo -----------------------------------
node scripts\start-smart.js
if errorlevel 1 pause
