import { ACTION_NAMES } from '../data/actions'

export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000'

const names = (list) => (list && list.length ? list.map((x) => ACTION_NAMES[x] || x).join(', ') : 'none')

// Always available, works offline. Built from the same scoring the report uses.
export function buildLocalFeedback(result) {
  const strengths = []
  const gaps = []
  const next = []
  const { perAlert, metrics } = result

  perAlert.forEach((r) => {
    if (r.decision && r.verdictOk && r.responseOk) {
      if (r.truth.verdict === 'fp') {
        strengths.push(`You correctly closed “${r.title}” as not a threat, without taking disruptive action.`)
      } else {
        strengths.push(`You caught “${r.title}” as a real threat and responded appropriately.`)
      }
    }
  })

  perAlert.forEach((r) => {
    if (!r.decision) {
      gaps.push(`“${r.title}” was never triaged. ${r.explain}`)
      if (r.lesson) next.push(r.lesson)
      return
    }
    if (!r.verdictOk) {
      const said = r.decision.verdict === 'tp' ? 'a real threat' : 'not a threat'
      const was = r.truth.verdict === 'tp' ? 'a real threat' : 'not a threat'
      gaps.push(`You called “${r.title}” ${said}, but it was ${was}. ${r.explain}`)
      if (r.lesson) next.push(r.lesson)
      return
    }
    if (r.harmful.length) {
      gaps.push(`On “${r.title}” you took actions that were not justified (${names(r.harmful)}). ${r.lesson || ''}`.trim())
    } else if (r.missing.length) {
      gaps.push(`On “${r.title}” you did not take a required response step (${names(r.missing)}).`)
    }
    if (r.severityOk === false || r.severityOk === 'close') {
      gaps.push(`You rated “${r.title}” as ${r.decision.severity}, but it should be ${r.truth.severity}.`)
    }
  })

  if (metrics.threatsFound < metrics.threatsTotal) {
    next.push('Re-read the alerts you called benign. Check the Logs and Enrichment tabs before you decide.')
  }
  if (metrics.collateral > 0) {
    next.push('Before you block or isolate, ask what the action would take offline and who would be affected.')
  }
  next.push('Link alerts that share an address, an account or a host, so the incident reads as one story.')

  const summary =
    `You scored ${result.total} out of 100 and found ${metrics.threatsFound} of ${metrics.threatsTotal} real threats. ` +
    (metrics.collateral || metrics.falseEscalations
      ? `${metrics.collateral + metrics.falseEscalations} of your actions were not justified. `
      : 'None of your actions caused avoidable disruption. ') +
    (metrics.unreviewed ? `${metrics.unreviewed} alert${metrics.unreviewed === 1 ? ' was' : 's were'} left without a decision.` : '')

  return {
    summary: summary.trim(),
    strengths: strengths.slice(0, 5),
    gaps: gaps.slice(0, 6),
    notes_review: null,
    next_steps: Array.from(new Set(next)).slice(0, 4),
  }
}

export function buildAiPayload(scenario, session, result) {
  return {
    scenario: scenario.title,
    difficulty: session.difficulty,
    score: result.total,
    metrics: result.metrics,
    handover: session.handover || '',
    alerts: result.perAlert.map((r) => ({
      title: r.title,
      host: r.host,
      truth: r.truth.verdict === 'tp' ? 'real threat' : 'not a threat',
      your_call: r.decision ? (r.decision.verdict === 'tp' ? 'real threat' : 'not a threat') : 'no decision',
      call_correct: r.verdictOk,
      your_severity: r.decision?.severity || null,
      expected_severity: r.truth.severity,
      your_actions: r.decision?.actions || [],
      required_actions: r.truth.required,
      unjustified_actions: r.harmful,
      note: r.decision?.note || '',
    })),
  }
}

export async function requestAiFeedback(payload, timeoutMs = 20000) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${API_BASE}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    })
    if (!res.ok) throw new Error(`Feedback service returned ${res.status}`)
    const data = await res.json()
    if (!data || !data.feedback) throw new Error('Feedback service returned no feedback')
    return data.feedback
  } finally {
    clearTimeout(timer)
  }
}
