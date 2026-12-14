// Simulation time helpers. All scenario data is expressed in "sim seconds"
// counted from the start of the shift.

export function parseClock(s) {
  const [h, m, sec] = s.split(':').map(Number)
  return h * 3600 + m * 60 + (sec || 0)
}

export function clockAt(baseSec, t) {
  let x = Math.floor(baseSec + t)
  x = ((x % 86400) + 86400) % 86400
  const h = Math.floor(x / 3600)
  const m = Math.floor((x % 3600) / 60)
  const s = x % 60
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':')
}

export function mmss(sec) {
  if (sec == null || Number.isNaN(sec)) return '–'
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
