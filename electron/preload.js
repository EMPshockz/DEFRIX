import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  getScenarios: () => ipcRenderer.invoke('get-scenarios'),
  startSimulation: (config) => ipcRenderer.invoke('start-simulation', config),
  checkAlerts: () => ipcRenderer.invoke('check-alerts'),
  getReport: () => ipcRenderer.invoke('get-report'),
  apiCall: ({ endpoint, method, data }) =>
    ipcRenderer.invoke('api-call', { endpoint, method, data }),
})