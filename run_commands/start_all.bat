@echo off
title Anjalii AI Launcher
echo ==========================================
echo Starting All Anjalii AI Services...
echo ==========================================
start "Anjalii Web Frontend" cmd /k "%~dp0start_frontend.bat"
start "Anjalii RAG Server" cmd /k "%~dp0start_rag_server.bat"
start "Anjalii Voice Agent" cmd /k "%~dp0start_voice_agent.bat"
echo All services launched!
