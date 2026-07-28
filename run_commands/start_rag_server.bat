@echo off
title Anjalii AI - RAG Server
cd /d "%~dp0.."
echo ==========================================
echo Starting Anjalii RAG FastAPI Server (Port 8000)...
echo ==========================================
call .\venv\Scripts\activate.bat
uvicorn rag.app:app --reload --port 8000
pause
