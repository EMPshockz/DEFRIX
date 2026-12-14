import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DIFFICULTY, scenarios } from '../data/scenarios'
import { PACE, useStore } from '../store'
import { Btn } from '../components/soc/ui'

function Choice({ options, value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={`rounded-md border px-3 py-2.5 text-left ${value === o.value ? 'border-accent bg-accent-deep' : 'border-ink-500 bg-ink-800 hover:border-ink-500'}`}>
          <span className="block text-sm font-medium">{o.label}</span>
          {o.blurb && <span className="mt-0.5 block text-xs text-fg-muted">{o.blurb}</span>}
        </button>
      ))}
    </div>
  )
}

export default function Setup() {
  const nav = useNavigate()
  const { dispatch } = useStore()
  const [scenarioId, setScenarioId] = useState('tutorial')
  const [difficulty, setDifficulty] = useState('easy')
  const [pace, setPace] = useState('Normal')
  const [analyst, setAnalyst] = useState('')

  const start = () => {
    const guided = scenarioId === 'tutorial'
    dispatch({ type: 'START', scenarioId, difficulty: guided ? 'easy' : difficulty, pace: guided ? 'Normal' : pace, analyst: analyst.trim() })
    nav('/simulation')
  }

  return (
    <main className="h-full overflow-y-auto bg-ink-950">
      <div className="mx-auto max-w-3xl px-8 py-10">
        <Link to="/" className="text-sm text-fg-muted hover:text-fg">Back</Link>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Set up your shift</h1>

        <section className="mt-8">
          <h2 className="mb-3 text-sm font-medium text-fg-muted">Scenario</h2>
          <div className="space-y-2">
            {scenarios.map((s) => (
              <button key={s.id} disabled={!s.available} onClick={() => setScenarioId(s.id)} aria-pressed={scenarioId === s.id}
                className={`block w-full rounded-lg border p-4 text-left ${scenarioId === s.id && s.available ? 'border-accent bg-ink-800' : 'border-ink-600 bg-ink-900'} ${s.available ? 'hover:border-ink-500' : 'cursor-not-allowed opacity-50'}`}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-medium">{s.title}</span>
                  {!s.available && <span className="text-xs text-fg-dim">Coming soon</span>}
                </div>
                <p className="mt-1 text-sm text-fg-muted">{s.summary}</p>
                {s.available && <p className="mt-2 text-xs text-fg-dim">{s.company} · {Math.round(s.duration / 60)} minutes of simulated time{s.tutorial ? ' · Recommended for your first run' : ` · ${s.mitre.join(' · ')}`}</p>}
              </button>
            ))}
          </div>
        </section>

        {scenarioId !== 'tutorial' && (<>
        <section className="mt-8">
          <h2 className="mb-3 text-sm font-medium text-fg-muted">Difficulty</h2>
          <Choice label="Difficulty" value={difficulty} onChange={setDifficulty}
            options={Object.entries(DIFFICULTY).map(([value, d]) => ({ value, label: d.label, blurb: d.blurb }))} />
        </section>

        <section className="mt-8">
          <h2 className="mb-3 text-sm font-medium text-fg-muted">Pace</h2>
          <Choice label="Pace" value={pace} onChange={setPace}
            options={Object.keys(PACE).map((p) => ({ value: p, label: p, blurb: { Slow: 'More time to read', Normal: 'Realistic', Fast: 'Quicker shift' }[p] }))} />
        </section>
        </>)}

        <label className="mt-8 block">
          <span className="mb-2 block text-sm font-medium text-fg-muted">Your name (shown on the report)</span>
          <input value={analyst} onChange={(e) => setAnalyst(e.target.value)} placeholder="Analyst"
            className="w-64 rounded-md border border-ink-500 bg-ink-800 px-3 py-2 text-sm placeholder:text-fg-dim" />
        </label>

        <div className="mt-10"><Btn variant="primary" className="px-6 py-2.5" onClick={start}>Start shift</Btn></div>
      </div>
    </main>
  )
}
