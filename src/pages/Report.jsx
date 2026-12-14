import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getScenario } from '../data/scenarios'
import { ACTION_NAMES } from '../data/actions'
import { buildAiPayload, buildLocalFeedback, requestAiFeedback } from '../engine/feedback'
import { mmss } from '../lib/time'
import { useStore } from '../store'
import { Btn, Pill } from '../components/soc/ui'

const names = (l) => (l && l.length ? l.map((x) => ACTION_NAMES[x] || x).join(', ') : 'None')

export default function Report() {
  const { session, dispatch } = useStore()
  const nav = useNavigate()
  const scenario = getScenario(session.scenarioId)
  const result = session.result
  // The offline review is the report. AI coaching is an optional extra.
  const local = useMemo(() => buildLocalFeedback(result), [result])
  const [ai, setAi] = useState({ status: 'idle', data: null })

  const askAi = () => {
    setAi({ status: 'loading', data: null })
    requestAiFeedback(buildAiPayload(scenario, session, result))
      .then((data) => setAi({ status: 'done', data }))
      .catch(() => setAi({ status: 'failed', data: null }))
  }

  const m = result.metrics
  const stats = [
    ['Time to open an alert', mmss(m.mtta), 'Average'],
    ['Time to respond to a threat', mmss(m.mttr), 'Average'],
    ['Threats found', `${m.threatsFound} of ${m.threatsTotal}`, ''],
    ['Unjustified actions', String(m.collateral + m.falseEscalations), ''],
    ['Alerts not reviewed', `${m.unreviewed} of ${m.alertsTotal}`, ''],
  ]

  return (
    <main className="h-full overflow-y-auto bg-ink-950">
      <div className="mx-auto max-w-4xl px-8 py-10">
        <p className="text-sm text-fg-muted">{session.analyst} · {scenario.title}</p>
        <div className="mt-2 flex items-end gap-5">
          <span className="text-6xl font-semibold tabular-nums tracking-tight">{result.total}</span>
          <div className="pb-2"><div className="text-lg font-medium">{result.label}</div><div className="text-sm text-fg-muted">out of 100</div></div>
        </div>

        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-md border border-ink-600 bg-ink-900 p-3">
              <dt className="text-xs text-fg-muted">{k}</dt><dd className="mt-1 text-lg font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-10">
          <h2 className="mb-3 text-base font-semibold">Where your points came from</h2>
          <ul className="space-y-2.5">
            {result.breakdown.map((b) => (
              <li key={b.key} className="grid grid-cols-[11rem_1fr_4rem] items-center gap-3 text-sm">
                <span>{b.label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-ink-700"><span className="block h-full rounded-full bg-accent" style={{ width: `${(b.points / b.max) * 100}%` }} /></span>
                <span className="text-right tabular-nums text-fg-muted">{b.points} / {b.max}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="mb-3 text-base font-semibold">Feedback</h2>
          <Feedback f={local} />
        </section>

        <section className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">AI coaching</h2>
            {ai.status !== 'done' && (
              <Btn onClick={askAi} disabled={ai.status === 'loading'}>
                {ai.status === 'loading' ? 'Writing…' : ai.status === 'failed' ? 'Try again' : 'Get AI coaching'}
              </Btn>
            )}
          </div>
          {ai.status === 'idle' && <p className="text-sm text-fg-muted">Optional. Sends your results to an AI coach for a more personal write-up. Your score and review above don't depend on it.</p>}
          {ai.status === 'loading' && <div className="h-24 animate-pulse rounded-md bg-ink-800" />}
          {ai.status === 'failed' && <p className="text-sm text-fg-muted">AI coaching isn't available right now. Check that the backend is running and the Groq key is set. Everything else in this report is unaffected.</p>}
          {ai.status === 'done' && <Feedback f={ai.data} />}
        </section>

        <section className="mt-10">
          <h2 className="mb-3 text-base font-semibold">Alert by alert</h2>
          <div className="space-y-3">
            {result.perAlert.map((r) => (
              <article key={r.id} className="rounded-lg border border-ink-600 bg-ink-900 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-medium">{r.title}</h3>
                  <div className="flex gap-1.5">
                    {!r.decision ? <Pill color="#FF5E73">Not reviewed</Pill> : r.verdictOk ? <Pill color="#4FD1A1">Correct call</Pill> : <Pill color="#FF5E73">Wrong call</Pill>}
                    {r.decision && r.harmful.length > 0 && <Pill color="#FF9D4A">Unjustified action</Pill>}
                    {r.decision && r.missing.length > 0 && <Pill color="#EFCB57">Missed step</Pill>}
                  </div>
                </div>
                <p className="mt-1 text-xs text-fg-dim">
                  Truth: {r.truth.verdict === 'tp' ? `real threat, ${r.truth.severity}` : 'false positive'}
                  {r.decision && <> · You said: {r.decision.verdict === 'tp' ? `real threat, ${r.decision.severity}` : 'false positive'}</>}
                  {' '}· Your actions: {names(r.decision?.actions)}
                  {r.truth.required.length > 0 && <> · Expected: {names(r.truth.required)}</>}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-fg-muted">{r.explain}</p>
                {r.decision?.note && <p className="mt-2 border-l-2 border-ink-500 pl-3 text-sm italic text-fg-muted">{r.decision.note}</p>}
              </article>
            ))}
          </div>
        </section>

        <div className="mt-10 flex gap-3 pb-6">
          <Btn variant="primary" onClick={() => { dispatch({ type: 'RESET' }); nav('/setup') }}>Run another shift</Btn>
          <Link to="/" onClick={() => dispatch({ type: 'RESET' })} className="rounded-md px-3.5 py-2 text-sm text-fg-muted hover:text-fg">Back to home</Link>
        </div>
      </div>
    </main>
  )
}

function List({ title, items }) {
  if (!items || !items.length) return null
  return (
    <div>
      <h3 className="mb-1.5 text-sm font-medium">{title}</h3>
      <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-fg-muted">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </div>
  )
}

function Feedback({ f }) {
  return (
    <div className="space-y-5 rounded-lg border border-ink-600 bg-ink-900 p-5">
      <p className="text-sm leading-relaxed">{f.summary}</p>
      <List title="What you did well" items={f.strengths} />
      <List title="What to work on" items={f.gaps} />
      {f.notes_review && <div><h3 className="mb-1.5 text-sm font-medium">Your case notes</h3><p className="text-sm leading-relaxed text-fg-muted">{f.notes_review}</p></div>}
      <List title="Next steps" items={f.next_steps} />
    </div>
  )
}
