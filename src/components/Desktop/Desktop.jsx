import { useState } from 'react';
import EventViewer from '../EventViewer/EventViewer';
import Defender from '../Defender/Defender';
import Firewall from '../Firewall/Firewall';
import TaskManager from '../TaskManager/TaskManager';

export default function Desktop() {
  const [openWindow, setOpenWindow] = useState(null);

  const iconConfig = {
    FileExplorer: { path: 'FileExplorer' },
    EventViewer: { path: 'EventViewer', component: EventViewer },
    Defender: { path: 'Defender', component: Defender },
    Firewall: { path: 'Firewall', component: Firewall },
    TaskManager: { path: 'TaskManager', component: TaskManager },
  };

  const handleIconClick = (name) => {
    setOpenWindow(openWindow === name ? null : name);
  };

  const handleCloseWindow = () => setOpenWindow(null);

  const WindowComponent = openWindow ? iconConfig[openWindow]?.component : null;

  return (
    <div className="bg-gray-800 min-h-screen flex flex-col font-sans">
      {/* Desktop Icons */}
      <div className="desktop-icons flex-1">
        {Object.keys(iconConfig).map((name) => (
          <div
            key={name}
            className="icon"
            onClick={() => handleIconClick(name)}
          >
            <svg viewBox="0 0 32 32">
              {name === 'FileExplorer' && (
                <path d="M27.5 4H4.5C3.67 4 3 4.67 3 5.5v21C3 27.33 3.67 28 4.5 28h23c.83 0 1.5-.67 1.5-1.5V5.5C29 4.67 28.33 4 27.5 4zm-10 12.5h-12v-2h12v2zm12 0h-10v-2h10v2zm-12 3.5h12v2h-12v-2zm12 0h-10v2h10v-2z"/>
              )}
              {name === 'EventViewer' && (
                <path d="M25 4H7C5.9 4 5 4.9 5 6v18c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-6 18h-2v-2h2v2zm0-4h-2v-4h2v4zm0-6h-2V7h2v5z"/>
              )}
              {name === 'Defender' && (
                <path d="M16 2L2 10v12l14 8 14-8V10L16 2zm0 2.5L27 10v10L16 22 5 20V10L16 7z"/>
              )}
              {name === 'Firewall' && (
                <path d="M16 1L2 6v11c0 6.4 8.3 11.8 14 14 5.7-2.2 14-7.6 14-14V6L16 1zm0 2.7L27 7.5v10.2C27 21.3 20 25.5 16 27.1 12 25.5 5 21.3 5 17.7V7.5L16 3.7z"/>
              )}
              {name === 'TaskManager' && (
                <path d="M3 5h6v6H3V5zm8 0h6v6h-6V5zM3 13h6v6H3v-6zm8 0h6v6h-6v-6zM19 5h2v2h-2V5zm0 6h2v2h-2v-2zm0 6h2v2h-2v-2zm-4-2h2v2h-2v-2zm-4 0h2v2H9v-2z"/>
              )}
            </svg>
            <span>{name}</span>
          </div>
        ))}
      </div>

      {/* Taskbar */}
      <div className="bg-gray-900 border-t border-gray-700 p-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-green-500 rounded-full"></div>
          <div className="bg-gray-700 px-3 py-1 rounded text-sm text-white flex-1">
            Defrix
          </div>
        </div>
      </div>

      {/* Window Overlay */}
      {openWindow && WindowComponent && (
        <div className="window-overlay">
          <div className="window">
            <div className="window-header">
              <div className="window-title">{openWindow}</div>
              <div className="window-controls">
                <button onClick={handleCloseWindow}>✕</button>
              </div>
            </div>
            <div className="window-content">
              <WindowComponent />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}