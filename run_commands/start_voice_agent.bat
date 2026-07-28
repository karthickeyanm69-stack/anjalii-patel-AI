@echo off
title Anjalii AI - Voice Agent Worker
cd /d "%~dp0.."
echo ==========================================
echo Starting Anjalii LiveKit Voice Agent Worker...
echo ==========================================
call .\venv\Scripts\activate.bat
python agent.py dev
pause
