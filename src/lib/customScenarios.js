import { ACTIONS } from '../data/actions'
import { getCustomScenarios, scenarios as builtin, setCustomScenarios } from '../data/scenarios'
import { parseClock } from './time'

const KEY = 'defrix.customScenarios.v1'
const SEVS = ['low', 'medium', 'high', 'critical']
const LEVELS = ['easy', 'medium', 'hard']
const OBS = ['ip', 'user', 'file', 'hash', 'url']
const VERDICTS = ['malicious', 'suspicious', 'benign', 'unknown']
const ACTION_IDS = ACTIONS.map((a) => a.id)
export const MAX_BYTES = 1024 * 1024

const isStr = (x) => typeof x === 'string' && x.trim().length > 0
const isNum = (x) => typeof x === 'number' && Number.isFinite(x)
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x)

// Checks a scenario file and returns { ok, errors, warnings, scenario }.
// Every message says where the problem is and how to fix it.
export function validateScenario(input) {
  const errors = []
  const warnings = []
  const err = (m) => errors.push(m)

  if (!isObj(input)) return { ok: false, errors: ['The file must contain one JSON object, starting with { and ending with }.'], warnings }

  if (!isStr(input.id)) err('"id" is missing. Use a short name with no spaces, for example "phishing-finance-pc".')
  if (!isStr(input.title)) err('"title" is missing. This is the name shown on the setup screen.')
  if (!isStr(input.summary)) err('"summary" is missing. Write one or two sentences about the scenario.')
  if (!isStr(input.company)) err('"company" is missing. This is the organisation the analyst works for.')

  let startOk = false
  if (isStr(input.startClock) && /^\d{1,2}:\d{2}(:\d{2})?$/.test(input.startClock.trim())) startOk = true
  else err('"startClock" must look like "02:14:00" (hours:minutes:seconds, 24-hour).')
  if (!isNum(input.duration) || input.duration < 30) err('"duration" must be a number of seconds, at least 30. For example 240 is four minutes.')

  const hosts = Array.isArray(input.hosts) ? input.hosts : []
  if (hosts.length === 0) err('"hosts" must list at least one host, for example { "name": "web-01", "ip": "10.0.0.5", "os": "Ubuntu", "role": "Web server", "criticality": "High", "note": "..." }.')
  const hostNames = new Set()
  hosts.forEach((h, i) => {
    if (!isObj(h) || !isStr(h.name)) err(`hosts[${i}] needs a "name".`)
    else hostNames.add(h.name)
  })

  const accounts = Array.isArray(input.accounts) ? input.accounts : []
  accounts.forEach((a, i) => { if (!isObj(a) || !isStr(a.name)) err(`accounts[${i}] needs a "name".`) })

  if (input.intel !== undefined && !isObj(input.intel)) err('"intel" must be an object whose keys are the values to look up, for example "203.0.113.9": { "verdict": "malicious", ... }.')
  if (isObj(input.intel)) {
    Object.entries(input.intel).forEach(([k, v]) => {
      if (!isObj(v) || !VERDICTS.includes(v.verdict)) err(`intel["${k}"] needs a "verdict" of ${VERDICTS.join(', ')}.`)
      else if (!isStr(v.headline)) err(`intel["${k}"] needs a "headline".`)
    })
  }

  const logs = Array.isArray(input.logs) ? input.logs : []
  logs.forEach((l, i) => {
    if (!isObj(l) || !isNum(l.t) || !isStr(l.host) || !isStr(l.msg)) err(`logs[${i}] needs "t" (seconds), "host" and "msg".`)
    else if (hostNames.size && !hostNames.has(l.host)) warnings.push(`logs[${i}] uses host "${l.host}", which is not in "hosts".`)
  })

  const alerts = Array.isArray(input.alerts) ? input.alerts : []
  if (alerts.length === 0) err('"alerts" must contain at least one alert.')
  if (alerts.length > 40) err('Use 40 alerts or fewer. A shift with more than about 15 is hard to work through.')
  const ids = new Set()
  alerts.forEach((a, i) => {
    const w = `alerts[${i}]${isObj(a) && a.id ? ` (${a.id})` : ''}`
    if (!isObj(a)) { err(`${w} must be an object.`); return }
    if (!isStr(a.id)) err(`${w} needs an "id" such as "a1".`)
    else if (ids.has(a.id)) err(`${w}: the id "${a.id}" is used twice. Every alert id must be different.`)
    else ids.add(a.id)
    if (!isNum(a.at) || a.at < 0) err(`${w} needs "at": the second of the shift when it arrives, 0 or more.`)
    else if (isNum(input.duration) && a.at > input.duration) err(`${w}: "at" is ${a.at}, which is after the shift ends at ${input.duration}.`)
    if (!isStr(a.rule)) err(`${w} needs a "rule" as text, for example "5712".`)
    if (!isNum(a.level) || a.level < 0 || a.level > 15) err(`${w} needs a "level" from 0 to 15.`)
    if (!isStr(a.title)) err(`${w} needs a "title".`)
    if (!isStr(a.host)) err(`${w} needs a "host".`)
    else if (hostNames.size && !hostNames.has(a.host)) err(`${w}: host "${a.host}" is not listed in "hosts".`)
    if (!isStr(a.summary)) err(`${w} needs a "summary".`)
    if (!isStr(a.raw)) err(`${w} needs a "raw" log line.`)
    if (a.levels !== undefined && (!Array.isArray(a.levels) || a.levels.length === 0 || a.levels.some((x) => !LEVELS.includes(x)))) err(`${w}: "levels" must be a list using only ${LEVELS.join(', ')}.`)
    if (a.weight !== undefined && (!isNum(a.weight) || a.weight < 0.5 || a.weight > 5)) err(`${w}: "weight" must be between 0.5 and 5.`)
    ;(a.observables || []).forEach((o, j) => { if (!isObj(o) || !OBS.includes(o.type) || !isStr(o.value)) err(`${w}: observables[${j}] needs a "type" of ${OBS.join(', ')} and a "value".`) })

    const t = a.truth
    if (!isObj(t)) { err(`${w} needs "truth", the correct answer: { "verdict": "tp" or "fp", "severity": ..., "required": [...] }.`); return }
    if (t.verdict !== 'tp' && t.verdict !== 'fp') err(`${w}: truth.verdict must be "tp" (real threat) or "fp" (false positive).`)
    if (t.verdict === 'tp' && !SEVS.includes(t.severity)) err(`${w}: a real threat needs truth.severity of ${SEVS.join(', ')}.`)
    const req = t.required || []
    const opt = t.optional || []
    if (!Array.isArray(req) || !Array.isArray(opt)) err(`${w}: truth.required and truth.optional must be lists.`)
    else {
      ;[...req, ...opt].forEach((x) => { if (!ACTION_IDS.includes(x)) err(`${w}: "${x}" is not an action. Use ${ACTION_IDS.join(', ')}.`) })
      req.forEach((x) => {
        if (x === 'block-ip' && !isStr(a.srcIp)) err(`${w}: "block-ip" is required, but the alert has no "srcIp" to block.`)
        if (x === 'reset-account' && !isStr(a.user)) err(`${w}: "reset-account" is required, but the alert has no "user".`)
      })
      if (t.verdict === 'fp' && req.some((x) => x !== 'patch-ticket')) warnings.push(`${w} is a false positive but requires a response. Only "patch-ticket" usually makes sense here.`)
    }
    if (!isStr(a.explain)) warnings.push(`${w} has no "explain". Learners see this in their report, so it is worth writing.`)
  })

  const tps = alerts.filter((a) => isObj(a) && isObj(a.truth) && a.truth.verdict === 'tp').length
  if (alerts.length > 0 && tps === 0) warnings.push('No alert is a real threat. A scenario with only false positives teaches little.')
  if (alerts.length > 0 && tps === alerts.length) warnings.push('Every alert is a real threat. Add some normal activity so learners have to tell them apart.')

  if (errors.length) return { ok: false, errors, warnings }
  return { ok: true, errors, warnings, scenario: normalize(input, startOk) }
}

function normalize(input, startOk) {
  const slug = String(input.id).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'scenario'
  const alerts = input.alerts.map((a) => ({
    agent: '000', srcIp: null, user: null, observables: [], evidence: [], keyTerms: [], hint: null,
    explain: '', lesson: '', levels: LEVELS, weight: 1,
    ...a,
    truth: { severity: null, required: [], optional: [], ...a.truth },
  }))
  const logs = input.logs && input.logs.length
    ? input.logs
    : alerts.map((a) => ({ t: a.at, host: a.host, source: 'alert', msg: a.raw }))
  return {
    id: `custom-${slug}`,
    custom: true,
    available: true,
    title: input.title.trim(),
    summary: input.summary.trim(),
    company: input.company.trim(),
    startClock: startOk ? input.startClock.trim() : '00:00:00',
    duration: input.duration,
    mitre: Array.isArray(input.mitre) ? input.mitre : [],
    hosts: input.hosts,
    accounts: input.accounts || [],
    intel: input.intel || {},
    logs: [...logs].sort((x, y) => x.t - y.t),
    alerts,
  }
}

// ---- storage (browser localStorage; safe if it is blocked) ----
export function loadCustom() {
  try {
    const raw = localStorage.getItem(KEY)
    const list = raw ? JSON.parse(raw) : []
    // re-validate, so a bad or outdated saved file can never break the app
    const good = list.map((s) => validateScenario(s.source || s)).filter((r) => r.ok).map((r) => r.scenario)
    setCustomScenarios(good)
  } catch { setCustomScenarios([]) }
  return getCustomScenarios()
}

function persist(sources) {
  try { localStorage.setItem(KEY, JSON.stringify(sources)) } catch { /* storage unavailable: scenario lasts until the app closes */ }
}

let sources = []
export function initCustom() {
  try { sources = JSON.parse(localStorage.getItem(KEY) || '[]') } catch { sources = [] }
  return loadCustom()
}

export function importScenarioText(text) {
  if (text.length > MAX_BYTES) return { ok: false, errors: ['The file is larger than 1 MB. Scenario files are small text files, so check you picked the right one.'], warnings: [] }
  let data
  try { data = JSON.parse(text) } catch (e) {
    return { ok: false, errors: [`This is not valid JSON: ${e.message}. Common causes: a missing comma, a trailing comma after the last item, or straight quote marks replaced by curly ones.`], warnings: [] }
  }
  const res = validateScenario(data)
  if (!res.ok) return res
  if (builtin.some((b) => b.id === res.scenario.id)) return { ok: false, errors: ['That id is used by a built-in scenario. Pick a different "id".'], warnings: [] }
  sources = [...sources.filter((s) => `custom-${String(s.id).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}` !== res.scenario.id), data]
  persist(sources)
  loadCustom()
  return res
}

export function removeCustom(id) {
  sources = sources.filter((s) => {
    const r = validateScenario(s)
    return !(r.ok && r.scenario.id === id)
  })
  persist(sources)
  return loadCustom()
}
