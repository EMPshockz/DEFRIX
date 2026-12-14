import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { alertsFor, getScenario, startSeconds } from '../data/scenarios'
import { clockAt } from '../lib/time'
import { useStore } from '../store'
import AlertQueue from '../components/soc/AlertQueue'
import AlertDetail from '../components/soc/AlertDetail'
import DecisionPanel from '../components/soc/DecisionPanel'
import EndShiftModal from '../components/soc/EndShiftModal'
import Coach from '../components/soc/Coach'
import { Btn } from '../components/soc/ui'

export default function Simulation() {
  const { session, dispatch } = useStore()
  const nav = useNavigate()
  const [ending, setEnding] = useState(false)
  const [autoShown, setAutoShown] = useState(false)
  const [tab, setTab] = useState('overview')
  const [guide, setGuide] = useState(true)

  const scenario = getScenario(session.scenarioId)
  const base = startSeconds(scenario)
  const all = useMemo(() => alertsFor(scenario, session.difficulty), [scenario, session.difficulty])
  const arrived = all.filter((a) => a.at <= session.simT)
  const decided = arrived.filter((a) => session.alertState[a.id]?.decision)
  const alert = all.find((a) => a.id === session.selectedId && a.at <= session.simT) || null
  const over = session.simT >= scenario.duration

  useEffect(() => {
    if (over && !autoShown && !session.ended) {
      setAutoShown(true)
      if (session.running) dispatch({ type: 'TOGGLE_PAUSE' })
      setEnding(true)
    }
  }, [over, autoShown, session.ended, session.running, dispatch])

  const confirm = (handover) => {
    dispatch({ type: 'END', handover })
    nav('/report')
  }

  return (
    <div className="flex h-full flex-col bg-ink-950">
      <header className="flex items-center justify-between gap-4 border-b border-ink-600 bg-ink-900 px-4 py-2.5">
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold">{scenario.company}</h1>
          <p className="text-xs text-fg-muted">{scenario.title}</p>
        </div>
        <div className="flex items-center gap-5 text-sm">
          <div className="text-right">
            <div className="font-mono text-base tabular-nums">{clockAt(base, Math.min(session.simT, scenario.duration))}</div>
            <div className="text-xs text-fg-dim">{session.running ? 'Shift in progress' : over ? 'Shift over' : 'Paused'}</div>
          </div>
          <Btn onClick={() => dispatch({ type: 'TOGGLE_PAUSE' })} disabled={over}>{session.running ? 'Pause' : 'Resume'}</Btn>
          <Btn variant="primary" onClick={() => setEnding(true)}>End shift</Btn>
        </div>
      </header>

      {scenario.tutorial && guide && <Coach session={session} tab={tab} onSkip={() => setGuide(false)} />}

      <div className="grid min-h-0 flex-1" style={{ gridTemplateColumns: 'minmax(260px,300px) minmax(0,1fr) minmax(300px,340px)' }}>
        <AlertQueue session={session} dispatch={dispatch} />
        <main className="min-h-0 bg-ink-950"><AlertDetail session={session} alert={alert} dispatch={dispatch} tab={tab} setTab={setTab} /></main>
        <DecisionPanel session={session} alert={alert} dispatch={dispatch} />
      </div>

      <footer className="flex items-center justify-between border-t border-ink-600 bg-ink-900 px-4 py-1.5 text-xs text-fg-muted">
        <span>{session.analyst} · {session.difficulty[0].toUpperCase() + session.difficulty.slice(1)} · {session.pace} pace</span>
        <span>{decided.length} of {arrived.length} alerts decided · {all.length - arrived.length} still to arrive</span>
      </footer>

      {ending && (
        <EndShiftModal pending={arrived.length - decided.length} upcoming={all.length - arrived.length}
          onCancel={() => setEnding(false)} onConfirm={confirm} />
      )}
    </div>
  )
}
