export const SEV = {
  critical: { label: 'Critical', color: '#FF5E73' },
  high: { label: 'High', color: '#FF9D4A' },
  medium: { label: 'Medium', color: '#EFCB57' },
  low: { label: 'Low', color: '#66B9E9' },
}

export function levelColor(level) {
  if (level >= 12) return '#FF5E73'
  if (level >= 9) return '#FF9D4A'
  if (level >= 6) return '#EFCB57'
  if (level >= 4) return '#66B9E9'
  return '#586783'
}

export function Btn({ variant = 'default', className = '', ...p }) {
  const v = {
    primary: 'bg-accent text-ink-950 hover:brightness-110 font-medium',
    default: 'bg-ink-600 text-fg hover:bg-ink-500',
    ghost: 'text-fg-muted hover:text-fg hover:bg-ink-700',
  }[variant]
  return <button {...p} className={`rounded-md px-3.5 py-2 text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${v} ${className}`} />
}

export function Pill({ color = '#586783', children }) {
  return (
    <span className="inline-flex items-center rounded px-1.5 py-0.5 text-xs" style={{ color, background: `${color}22` }}>
      {children}
    </span>
  )
}

export function Verdict({ v }) {
  const map = { malicious: ['#FF5E73', 'Malicious'], suspicious: ['#EFCB57', 'Suspicious'], benign: ['#4FD1A1', 'Benign'], unknown: ['#93A1BB', 'Unknown'] }
  const [c, l] = map[v] || map.unknown
  return <Pill color={c}>{l}</Pill>
}
