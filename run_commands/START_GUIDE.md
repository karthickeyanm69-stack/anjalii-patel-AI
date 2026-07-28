# 🚀 How to Start the Anjalii AI Application

This quick reference guide contains all copy-paste commands to start your application components.

---

## 1. Web Frontend (Vite React UI)
Open a terminal in the project root folder (`anjalii patel`) and run:

```powershell
npm run dev
```

---

## 2. RAG Backend Server (FastAPI on Port 8000)
Open a second terminal in the project root folder and run:

```powershell
.\venv\Scripts\Activate.ps1
uvicorn rag.app:app --reload --port 8000
```

---

## 3. LiveKit Voice Agent Worker
Open a third terminal in the project root folder and run:

```powershell
.\venv\Scripts\Activate.ps1
python agent.py dev
```

---

## 💡 Quick Launch via Double-Click (.bat scripts)
You can also simply double-click any of the script files in this `run_commands` directory:
- `start_all.bat` -> Launches all 3 services at once in separate windows!
- `start_frontend.bat` -> Launches the Vite React web app
- `start_rag_server.bat` -> Launches the FastAPI RAG server
- `start_voice_agent.bat` -> Launches the Python Voice Agent
