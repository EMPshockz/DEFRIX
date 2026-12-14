import { useMemo, useState } from 'react'
import { alertsFor, getScenario, startSeconds } from '../../data/scenarios'
import { clockAt } from '../../lib/time'
import { levelColor } from './ui'

export default function AlertQueue({ session, dispatch }) {
  const [filter, setFilter] = useState('all')
  const scenario = getScenario(session.scenarioId)
  const base = startSeconds(scenario)
  const hideLevel = session.difficulty === 'hard'

  const visible = useMemo(
    () => alertsFor(scenario, session.difficulty).filter((a) => a.at <= session.simT).reverse(),
    [scenario, session.difficulty, session.simT],
  )
  const pending = visible.filter((a) => !session.alertState[a.id]?.decision)
  const list = filter === 'pending' ? pending : visible

  return (
    <section className="flex h-full min-h-0 flex-col border-r border-ink-600 bg-ink-900" aria-label="Alert queue">
      <header className="flex items-center justify-between px-4 py-3">
        <h2 className="text-sm font-semibold">Alert queue</h2>
        <div className="flex gap-1 text-xs">
          {[['all', `All ${visible.length}`], ['pending', `To review ${pending.length}`]].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)}
              className={`rounded px-2 py-1 ${filter === k ? 'bg-ink-600 text-fg' : 'text-fg-muted hover:text-fg'}`}>{l}</button>
          ))}
        </div>
      </header>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {list.length === 0 && (
          <li className="px-4 py-8 text-sm text-fg-muted">
            {visible.length === 0 ? 'No alerts yet. New alerts will appear here as they come in.' : 'Every alert so far has a decision.'}
          </li>
        )}
        {list.map((a) => {
          const st = session.alertState[a.id]
          const d = st?.decision
          const selected = session.selectedId === a.id
          const fresh = session.simT - a.at < 4
          return (
            <li key={a.id} className={fresh ? 'animate-arrive' : ''}>
              <button onClick={() => dispatch({ type: 'SELECT', id: a.id })}
                className={`relative block w-full border-b border-ink-700 py-3 pl-5 pr-4 text-left hover:bg-ink-800 ${selected ? 'bg-ink-700' : ''}`}>
                {!hideLevel && <span className="absolute inset-y-0 left-0 w-1" style={{ background: levelColor(a.level) }} />}
                <div className="flex items-baseline justify-between gap-2">
                  <span className={`text-sm ${d ? 'text-fg-muted' : 'font-medium text-fg'}`}>{a.title}</span>
                  <time className="shrink-0 font-mono text-xs text-fg-dim">{clockAt(base, a.at)}</time>
                </div>
                <div className="mt-1 flex items-center gap-2 text-xs text-fg-muted">
                  <span className="font-mono">{a.host}</span>
                  {!hideLevel && <span>Level {a.level}</span>}
                  <span className="ml-auto">
                    {d ? (
                      <span className={d.verdict === 'tp' ? 'text-sev-high' : 'text-ok'}>
                        {d.verdict === 'tp' ? `Threat · ${d.severity}` : 'False positive'}
                      </span>
                    ) : st?.openedT != null ? 'Opened' : <span className="text-accent">New</span>}
                  </span>
                </div>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
