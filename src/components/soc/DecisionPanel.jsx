import { useState } from 'react'
import { availableActions } from '../../data/actions'
import { alertsFor, getScenario } from '../../data/scenarios'
import { Btn } from './ui'

const SEVS = ['low', 'medium', 'high', 'critical']

export default function DecisionPanel({ session, alert, dispatch }) {
  if (!alert) {
    return (
      <aside className="h-full border-l border-ink-600 bg-ink-900 p-5 text-sm text-fg-muted">
        <h2 className="text-sm font-semibold text-fg">Your decision</h2>
        <p className="mt-2">Open an alert to rate it, choose a response and write your notes.</p>
      </aside>
    )
  }
  // key resets local form state when the alert changes
  return <Form key={alert.id} session={session} alert={alert} dispatch={dispatch} />
}

function Form({ session, alert, dispatch }) {
  const existing = session.alertState[alert.id]?.decision
  const [verdict, setVerdict] = useState(existing?.verdict || null)
  const [severity, setSeverity] = useState(existing?.severity || null)
  const [actions, setActions] = useState(existing?.actions || [])
  const [note, setNote] = useState(existing?.note || '')
  const [links, setLinks] = useState(existing?.links || [])
  const [saved, setSaved] = useState(!!existing)

  const scenario = getScenario(session.scenarioId)
  const others = alertsFor(scenario, session.difficulty).filter((a) => a.at <= session.simT && a.id !== alert.id)
  const acts = availableActions(alert)
  const canSave = verdict && (verdict === 'fp' || severity)
  const touch = (fn) => (...a) => { fn(...a); setSaved(false) }
  const toggle = (list, setList, v) => touch(() => setList(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]))()

  const save = () => {
    dispatch({ type: 'DECIDE', id: alert.id, decision: { verdict, severity: verdict === 'tp' ? severity : null, actions, note, links } })
    setSaved(true)
  }

  return (
    <aside className="flex h-full min-h-0 flex-col border-l border-ink-600 bg-ink-900">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
        <h2 className="text-sm font-semibold">Your decision</h2>

        <fieldset>
          <legend className="mb-1.5 text-sm text-fg-muted">What is this alert?</legend>
          <div className="grid grid-cols-2 gap-2">
            {[['tp', 'Real threat'], ['fp', 'False positive']].map(([k, l]) => (
              <button key={k} aria-pressed={verdict === k} onClick={touch(() => setVerdict(k))}
                className={`rounded-md border px-3 py-2 text-sm ${verdict === k ? 'border-accent bg-accent-deep text-fg' : 'border-ink-500 bg-ink-800 text-fg-muted hover:text-fg'}`}>{l}</button>
            ))}
          </div>
        </fieldset>

        {verdict === 'tp' && (
          <fieldset>
            <legend className="mb-1.5 text-sm text-fg-muted">How severe is it?</legend>
            <div className="grid grid-cols-4 gap-1.5">
              {SEVS.map((s) => (
                <button key={s} aria-pressed={severity === s} onClick={touch(() => setSeverity(s))}
                  className={`rounded-md border px-1 py-1.5 text-xs capitalize ${severity === s ? 'border-accent bg-accent-deep text-fg' : 'border-ink-500 bg-ink-800 text-fg-muted hover:text-fg'}`}>{s}</button>
              ))}
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend className="mb-1.5 text-sm text-fg-muted">Response</legend>
          <div className="space-y-1.5">
            {acts.map((a) => (
              <label key={a.id} className="flex cursor-pointer items-start gap-2.5 rounded-md border border-ink-600 bg-ink-800 px-3 py-2 hover:border-ink-500">
                <input type="checkbox" className="mt-1 accent-[#5CC6EA]" checked={actions.includes(a.id)} onChange={() => toggle(actions, setActions, a.id)} />
                <span className="text-sm"><span className="block">{a.label(alert)}</span><span className="block text-xs text-fg-dim">{a.help}</span></span>
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-fg-dim">Leave all unchecked if no action is needed.</p>
        </fieldset>

        {others.length > 0 && (
          <fieldset>
            <legend className="mb-1.5 text-sm text-fg-muted">Part of the same incident as</legend>
            <div className="space-y-1">
              {others.map((o) => (
                <label key={o.id} className="flex min-w-0 cursor-pointer items-center gap-2.5 text-sm">
                  <input type="checkbox" className="accent-[#5CC6EA]" checked={links.includes(o.id)} onChange={() => toggle(links, setLinks, o.id)} />
                  <span className="min-w-0 truncate text-fg-muted">{o.title}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <label className="block">
          <span className="mb-1.5 block text-sm text-fg-muted">Case notes</span>
          <textarea value={note} onChange={touch((e) => setNote(e.target.value))} rows={4}
            placeholder="What did you find, and why did you decide this?"
            className="w-full resize-y rounded-md border border-ink-500 bg-ink-800 px-3 py-2 text-sm placeholder:text-fg-dim" />
        </label>
      </div>
      <div className="border-t border-ink-600 p-4">
        <Btn variant="primary" className="w-full" disabled={!canSave} onClick={save}>
          {saved ? (existing ? 'Decision saved' : 'Save decision') : existing ? 'Update decision' : 'Save decision'}
        </Btn>
        {!canSave && <p className="mt-2 text-xs text-fg-dim">Choose real threat or false positive{verdict === 'tp' ? ', and a severity' : ''} to save.</p>}
      </div>
    </aside>
  )
}
