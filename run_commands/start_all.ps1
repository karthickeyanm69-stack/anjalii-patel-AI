# PowerShell script to launch all 3 services in separate windows
Write-Host "==========================================" -ForegroundColor Green
Write-Host "Launching Anjalii AI Services..." -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green

$RootPath = Resolve-Path "$PSScriptRoot\.."

# Terminal 1: Frontend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootPath'; npm run dev"

# Terminal 2: RAG Server
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootPath'; .\venv\Scripts\Activate.ps1; uvicorn rag.app:app --reload --port 8000"

# Terminal 3: Voice Agent Worker
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$RootPath'; .\venv\Scripts\Activate.ps1; python agent.py dev"

Write-Host "All 3 services launched successfully!" -ForegroundColor Cyan
