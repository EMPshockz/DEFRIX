import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  })

  // Development - use Vite dev server
  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL)
    win.webContents.openDevTools()
  } else {
    // Production - load built files
    if (process.env.NODE_ENV !== 'production') {
      win.loadURL('http://localhost:5173')
    } else {
      win.loadFile(path.join(__dirname, '../dist/index.html'))
    }
  }
}

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// IPC handlers for backend communication
ipcMain.handle('get-scenarios', async () => {
  const response = await fetch('http://localhost:8000/api/scenarios')
  return await response.json()
})

ipcMain.handle('start-simulation', async (event, config) => {
  const response = await fetch('http://localhost:8000/api/simulation/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  })
  return await response.json()
})

ipcMain.handle('check-alerts', async () => {
  const response = await fetch('http://localhost:8000/api/alerts')
  return await response.json()
})

ipcMain.handle('get-report', async () => {
  const response = await fetch('http://localhost:8000/api/report')
  return await response.json()
})

// Handle API requests
ipcMain.handle('api-call', async (event, { endpoint, method, data }) => {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (data) options.body = JSON.stringify(data)

  const response = await fetch(`http://localhost:8000${endpoint}`, options)
  return response.ok ? await response.json() : { error: 'API request failed' }
})
