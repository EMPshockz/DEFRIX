import { alertsFor } from '../data/scenarios'

export const SEVERITIES = ['low', 'medium', 'high', 'critical']
const sevIdx = (s) => SEVERITIES.indexOf(s)

export const CATEGORY_WEIGHTS = {
  verdict: 35,
  severity: 15,
  response: 20,
  correlation: 10,
  evidence: 10,
  notes: 10,
}

export const CATEGORY_LABELS = {
  verdict: 'Triage accuracy',
  severity: 'Severity rating',
  response: 'Response actions',
  correlation: 'Linking related alerts',
  evidence: 'Evidence gathered',
  notes: 'Case notes',
}

const NEUTRAL = ['patch-ticket']

function isHarmful(truth, action) {
  return !truth.required.includes(action) && !(truth.optional || []).includes(action) && !NEUTRAL.includes(action)
}

function scoreResponse(truth, chosen) {
  const harmful = chosen.filter((x) => isHarmful(truth, x))
  const req = truth.required
  const hit = req.length ? req.filter((x) => chosen.includes(x)).length / req.length : 1
  let f
  if (truth.verdict === 'fp') f = harmful.length ? 0 : hit
  else f = harmful.length ? hit * 0.5 : hit
  return { f, harmful, missing: req.filter((x) => !chosen.includes(x)) }
}

function scoreNote(alert, note) {
  const text = (note || '').trim()
  if (text.length < 15) return 0
  const lower = text.toLowerCase()
  const hit = (alert.keyTerms || []).some((k) => lower.includes(k.toLowerCase()))
  return hit ? 1 : 0.5
}

function correlationScore(alerts, alertState) {
  const targets = alerts.filter((a) => a.truth.verdict === 'tp').map((a) => a.id)
  if (targets.length < 2) return null
  // union-find over analyst links
  const parent = {}
  const find = (x) => {
    if (parent[x] === undefined) parent[x] = x
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]]
      x = parent[x]
    }
    return x
  }
  const union = (a, b) => {
    parent[find(a)] = find(b)
  }
  alerts.forEach((a) => {
    const d = alertState[a.id]?.decision
    if (!d) return
    find(a.id)
    ;(d.links || []).forEach((l) => union(a.id, l))
  })
  const groups = {}
  Object.keys(parent).forEach((id) => {
    const root = find(id)
    groups[root] = groups[root] || []
    groups[root].push(id)
  })
  let best = 0
  Object.values(groups).forEach((members) => {
    const good = members.filter((m) => targets.includes(m)).length
    const purity = good / members.length
    best = Math.max(best, (good / targets.length) * purity)
  })
  return best
}

export function computeResult(scenario, session) {
  const alerts = alertsFor(scenario, session.difficulty)
  const state = session.alertState || {}
  const lookups = session.lookups || []

  const cat = {}
  const add = (key, weight, f) => {
    cat[key] = cat[key] || { num: 0, den: 0 }
    cat[key].num += weight * f
    cat[key].den += weight
  }

  let collateral = 0
  let falseEscalations = 0
  const perAlert = alerts.map((a) => {
    const st = state[a.id]
    const d = st?.decision || null
    const w = a.weight ?? 1
    const t = a.truth
    const row = {
      id: a.id,
      title: a.title,
      host: a.host,
      at: a.at,
      weight: w,
      truth: t,
      decision: d,
      explain: a.explain,
      lesson: a.lesson,
      flags: [],
      verdictOk: false,
      severityOk: null,
      responseOk: false,
      harmful: [],
      missing: [],
      respondedIn: d ? d.firstDecidedT - a.at : null,
      openedIn: st?.openedT != null ? st.openedT - a.at : null,
    }

    // verdict
    const vOk = !!d && d.verdict === t.verdict
    row.verdictOk = vOk
    add('verdict', w, vOk ? 1 : 0)
    if (!d) row.flags.push('No decision')

    // severity (only for real threats)
    if (t.verdict === 'tp') {
      let f = 0
      if (d && d.verdict === 'tp' && d.severity) {
        const diff = Math.abs(sevIdx(d.severity) - sevIdx(t.severity))
        f = diff === 0 ? 1 : diff === 1 ? 0.5 : 0
      }
      row.severityOk = f === 1 ? true : f === 0 ? false : 'close'
      add('severity', w, f)
    }

    // response
    if (d) {
      const r = scoreResponse(t, d.actions || [])
      row.responseOk = r.f >= 0.999
      row.harmful = r.harmful
      row.missing = r.missing
      add('response', w, r.f)
      r.harmful.forEach((x) => {
        if (x === 'escalate') falseEscalations += 1
        else collateral += 1
      })
    } else {
      add('response', w, 0)
      row.missing = t.required
    }

    // evidence
    if (a.evidence && a.evidence.length) {
      let f = 0
      if (d) {
        const seen = a.evidence.filter((v) =>
          lookups.some((l) => l.value === v && l.t <= d.firstDecidedT),
        ).length
        f = seen / a.evidence.length
      }
      row.evidenceOk = f >= 0.999
      add('evidence', w, f)
    }

    // notes
    add('notes', w, d ? scoreNote(a, d.note) : 0)

    return row
  })

  const corr = correlationScore(alerts, state)
  if (corr !== null) {
    cat.correlation = { num: corr, den: 1 }
  }

  const breakdown = Object.keys(CATEGORY_WEIGHTS).map((key) => {
    const c = cat[key]
    const max = CATEGORY_WEIGHTS[key]
    const points = c && c.den ? (c.num / c.den) * max : 0
    return { key, label: CATEGORY_LABELS[key], points: Math.round(points * 10) / 10, max }
  })
  const total = Math.round(breakdown.reduce((s, b) => s + b.points, 0))

  // metrics
  const avg = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)
  const mtta = avg(perAlert.filter((r) => r.openedIn != null).map((r) => r.openedIn))
  const realThreats = perAlert.filter((r) => r.truth.verdict === 'tp')
  const mttr = avg(realThreats.filter((r) => r.respondedIn != null).map((r) => r.respondedIn))
  const threatsFound = realThreats.filter((r) => r.decision && r.decision.verdict === 'tp').length
  const unreviewed = perAlert.filter((r) => !r.decision).length

  let label = 'Needs practice'
  if (total >= 90) label = 'Excellent triage'
  else if (total >= 75) label = 'Solid work'
  else if (total >= 55) label = 'Getting there'

  return {
    total,
    label,
    breakdown,
    perAlert,
    metrics: {
      mtta,
      mttr,
      threatsFound,
      threatsTotal: realThreats.length,
      collateral,
      falseEscalations,
      unreviewed,
      alertsTotal: perAlert.length,
    },
  }
}
