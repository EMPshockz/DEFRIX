import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DIFFICULTY, allScenarios } from '../data/scenarios'
import { importScenarioText, removeCustom } from '../lib/customScenarios'
import { scenarioTemplate } from '../data/scenarioTemplate'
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
  const [, refresh] = useState(0)
  const [report, setReport] = useState(null) // { ok, errors, warnings, title }
  const fileRef = useRef(null)
  const scenarios = allScenarios()

  const onFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const text = await file.text()
    const res = importScenarioText(text)
    setReport({ ...res, title: res.scenario?.title, file: file.name })
    if (res.ok) { setScenarioId(res.scenario.id); refresh((n) => n + 1) }
  }

  const remove = (id) => {
    removeCustom(id)
    if (scenarioId === id) setScenarioId('tutorial')
    refresh((n) => n + 1)
  }

  const downloadTemplate = () => {
    const blob = new Blob([JSON.stringify(scenarioTemplate, null, 2) + '\n'], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'defrix-scenario-template.json'
    a.click()
    URL.revokeObjectURL(a.href)
  }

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
              <div key={s.id} className="relative">
                <button disabled={!s.available} onClick={() => setScenarioId(s.id)} aria-pressed={scenarioId === s.id}
                  className={`block w-full rounded-lg border p-4 text-left ${scenarioId === s.id && s.available ? 'border-accent bg-ink-800' : 'border-ink-600 bg-ink-900'} ${s.available ? 'hover:border-ink-500' : 'cursor-not-allowed opacity-50'}`}>
                  <div className="flex items-baseline justify-between gap-3 pr-16">
                    <span className="font-medium">{s.title}{s.custom && <span className="ml-2 rounded bg-accent-deep px-1.5 py-0.5 text-xs font-normal text-accent">Custom</span>}</span>
                    {!s.available && <span className="text-xs text-fg-dim">Coming soon</span>}
                  </div>
                  <p className="mt-1 text-sm text-fg-muted">{s.summary}</p>
                  {s.available && <p className="mt-2 text-xs text-fg-dim">{s.company} · {Math.round(s.duration / 60 * 10) / 10} minutes of simulated time · {s.alerts ? `${s.alerts.length} alerts` : ''}{s.tutorial ? ' · Recommended for your first run' : s.mitre && s.mitre.length ? ` · ${s.mitre.join(' · ')}` : ''}</p>}
                </button>
                {s.custom && <button onClick={() => remove(s.id)} className="absolute right-3 top-3 rounded px-2 py-1 text-xs text-fg-muted hover:bg-ink-700 hover:text-sev-crit" aria-label={`Remove ${s.title}`}>Remove</button>}
              </div>
            ))}
          </div>
        </section>

        <section className="mt-4 rounded-lg border border-dashed border-ink-500 p-4">
          <h2 className="text-sm font-medium">Custom scenarios</h2>
          <p className="mt-1 text-sm text-fg-muted">Build your own shift as a JSON file and import it here. Start from the template.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Btn onClick={() => fileRef.current?.click()}>Import scenario</Btn>
            <Btn variant="ghost" onClick={downloadTemplate}>Download template</Btn>
            <Link to="/guide/scenarios" className="rounded-md px-3.5 py-2 text-sm text-accent hover:underline">How to build a scenario</Link>
            <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={onFile} data-testid="scenario-file" />
          </div>
          {report && (
            <div role="status" className={`mt-4 rounded-md border p-3 text-sm ${report.ok ? 'border-ok/40 bg-ok/10' : 'border-sev-crit/40 bg-sev-crit/10'}`}>
              <p className="font-medium">{report.ok ? `Imported "${report.title}"` : `Could not import ${report.file}`}</p>
              {report.errors.length > 0 && (<>
                <p className="mt-1 text-fg-muted">{report.errors.length === 1 ? 'Fix this problem' : `Fix these ${report.errors.length} problems`} and import again:</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-fg-muted">{report.errors.slice(0, 12).map((e, i) => <li key={i}>{e}</li>)}</ul>
                {report.errors.length > 12 && <p className="mt-1 text-fg-dim">…and {report.errors.length - 12} more.</p>}
              </>)}
              {report.warnings.length > 0 && (<>
                <p className="mt-2 text-fg-muted">Suggestions:</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-fg-muted">{report.warnings.slice(0, 8).map((e, i) => <li key={i}>{e}</li>)}</ul>
              </>)}
            </div>
          )}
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
