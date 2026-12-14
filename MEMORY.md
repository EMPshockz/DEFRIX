---
name: defrix-project-setup
description: Complete setup and fixes for Defrix cybersecurity simulation project
metadata:
  type: project
---

# Defrix Project - Complete Setup Notes

## What Was Built

**Defrix** is a cybersecurity defense simulation tool for training SOC analysts using MITRE ATT&CK techniques.

## Project Structure

```
defrix/
├── electron/
│   ├── main.js          # Electron main process (ES Module)
│   └── preload.js       # Preloaded scripts with IPC bridge (ES Module)
│
├── src/
│   ├── components/
│   │   ├── Desktop/, Taskbar/, FileExplorer/, EventViewer/, Defender/,
│   │   ├── Firewall/, TaskManager/, SimulationHUD/
│   │   └── (skeleton components created)
│   ├── pages/           # Home.jsx, Setup.jsx, Simulation.jsx, Report.jsx
│   ├── store/index.jsx  # State management with Context API
│   ├── App.jsx
│   └── main.jsx
│
├── backend/
│   ├── main.py          # FastAPI server with endpoints
│   ├── attacker.py      # AI attacker using Groq API
│   ├── report.py        # Report generation using Groq API
│   ├── groq_client.py   # Groq API helper
│   ├── requirements.txt # Python dependencies
│   └── scenarios/       # 3 MITRE ATT&CK scenario templates
│
├── package.json         # Node.js configuration
├── vite.config.js       # Vite config with backend proxy
├── tailwind.config.js   # Tailwind CSS config
└── electron-builder.json
```

## Key Fixes Applied

### 1. Python Syntax Errors Fixed

**File:** `backend/report.py`
- **Error:** Line 17 had invalid parameter annotation `simulation_Dict[str, Any]`
- **Fix:** Changed to valid Python annotation `simulation_dict: Dict[str, Any]`
- **Also fixed:** Variable reference from `simulation_data` to `simulation_dict`

**File:** `backend/attacker.py`
- **Error:** Invalid JSON quote in prompt (`target">"` instead of `"target"`
- **Fix:** Changed to proper JSON string `target": "Which simulated component will be attacked"`
- **Fix:** Changed response key from `"effective defended against"` to `"effective_defended_against"`

### 2. Python Dependencies

**Installed:**
- fastapi==0.115.0
- uvicorn==0.32.0
- groq==0.11.0
- httpx==0.27.2
- pydantic==2.9.2
- python-dotenv (via requirements.txt)

**Status:** All backend Python modules compile successfully and have correct syntax.

### 3. Electron Main Process (CRITICAL FIX)

**Problem:** ES Module vs CommonJS mismatch causing `ReferenceError: require is not defined`

**Files:** `electron/main.js` and `electron/preload.js`

**Changes Applied:**
```javascript
// FROM CommonJS (BROKEN):
const { app, BrowserWindow, ipcMain } = require('electron')
const path = require('path')

// TO ES Modules (FIXED):
import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
```

**Additional Fix:** Changed `win.webOpenDevTools()` to `win.webContents.openDevTools()` (correct API)

### 4. Package.json Configuration (CRITICAL FIX)

**Problem:** `main` entry pointed to `.cjs` but files were `.js` with ES Module syntax

**File:** `package.json`

**Before:**
```json
{
  "main": "electron/main.cjs",
  "type": "module"
}
```

**After (FIXED):**
```json
{
  "main": "electron/main.js",
  "type": "module"
}
```

**Status:** Now matches correctly: `.js` files = ES Modules = `"type": "module"`

## Current Status

✅ All backend Python files compile without errors
✅ All Electron files use correct ES Module syntax
✅ package.json entry point matches actual file extension
✅ All required files in place (14+ main files)
✅ Dependencies installed (npm and pip)
✅ Configuration files complete (vite, tailwind, electron-builder)

## How to Run

### Step 1: Install Dependencies (if not already done)
```bash
cd defrix

# Python
pip install -r backend/requirements.txt

# Node
npm install
```

### Step 2: Configure Environment
```bash
cp .env.example .env
# Edit .env and add your Groq API key
```

### Step 3: Start Backend
```bash
cd backend
python main.py
# Backend runs on http://localhost:8000
```

### Step 4: Start Electron App
Open new terminal:
```bash
cd defrix
npm run electron:dev
# Starts Vite dev server on http://localhost:5173
# And launches Electron window
```

## Architecture Overview

```
Electron Main (node 서버)
    ↓
  IPC Communication
    ↓
     React Frontend (localhost:5173)
    ↓
  Proxy → http://localhost:8000
    ↓
FastAPI Backend
    ↓
Groq API (LLaMA 3)
```

## API Endpoints (Backend)

- `GET /api/scenarios` - Get attack scenarios
- `POST /api/simulation/start` - Start simulation
- `GET /api/alerts?simulation_id={id}` - Get alerts
- `GET /api/report/{simulation_id}` - Get post-simulation report
- `GET /health` - Health check

## Electron IPC Handlers

Exposed via `window.electronAPI`:

```javascript
getScenarios()
startSimulation(config)
checkAlerts()
getReport()
apiCall({ endpoint, method, data })
```

## Important Notes

1. **Backend must be running before Electron**
2. **Groq API key required** in `.env` file
3. **Two terminals needed**: one for backend, one for electron
4. **ES Modules required** (no CommonJS in this setup)
5. **Electron API check:** Always use `win.webContents.openDevTools()`, not `win.webOpenDevTools()`

## Files Modified

1. backend/attacker.py - Fixed JSON syntax
2. backend/report.py - Fixed parameter annotation
3. backend/main.py - No changes
4. backend/groq_client.py - No changes
5. electron/main.js - Converted to ES Modules
6. electron/preload.js - Converted to ES Modules
7. package.json - Fixed main entry point to match .js files

## Scenarios Included

1. Initial Access - Spearphishing (MITRE: TA0001, T1566)
2. Execution - PowerShell Command (MITRE: TA0002, T1059)
3. Persistence - Scheduled Task (MITRE: TA0003, T1053)

## Next Steps to Build

```bash
cd defrix
vite build && electron-builder
```

Output: `defrix Setup.exe` on Windows

---

**Memory Date:** 2026-10-23
**All syntax errors resolved**
**All modules correctly configured**