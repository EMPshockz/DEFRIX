import { Navigate, Route, Routes } from 'react-router-dom'
import { useStore } from './store'
import Home from './pages/Home'
import Setup from './pages/Setup'
import Simulation from './pages/Simulation'
import Report from './pages/Report'
import Guide from './pages/Guide'

function RequireSession({ children, ended }) {
  const { session } = useStore()
  if (!session) return <Navigate to="/setup" replace />
  if (ended && !session.ended) return <Navigate to="/simulation" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/setup" element={<Setup />} />
      <Route path="/guide/scenarios" element={<Guide />} />
      <Route path="/simulation" element={<RequireSession><Simulation /></RequireSession>} />
      <Route path="/report" element={<RequireSession ended><Report /></RequireSession>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
