import { useMemo, useState } from 'react'
import { getScenario, startSeconds } from '../../data/scenarios'
import { clockAt } from '../../lib/time'
import { Pill, Verdict, levelColor } from './ui'

const TABS = [['overview', 'Overview'], ['logs', 'Logs'], ['intel', 'Enrichment'], ['assets', 'Assets']]

export default function AlertDetail({ session, alert, dispatch }) {
  const [tab, setTab] = useState('overview')
  const scenario = getScenario(session.scenarioId)
  const base = startSeconds(scenario)

  if (!alert) {
    return (
      <div className="grid h-full place-items-center p-8 text-center">
        <div className="max-w-sm">
          <h2 className="text-base font-semibold">Pick an alert to investigate</h2>
          <p className="mt-2 text-sm text-fg-muted">Open one from the queue. Read the raw log, search the host logs, look up addresses and accounts, then decide.</p>
        </div>
      </div>
    )
  }

  const lookup = (value) => dispatch({ type: 'LOOKUP', value, alertId: alert.id })
  const looked = (v) => session.lookups.some((l) => l.value === v)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-ink-600 px-5 pb-0 pt-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold leading-snug">{alert.title}</h2>
            <p className="mt-1 text-sm text-fg-muted">
              <span className="font-mono">{alert.host}</span> · {clockAt(base, alert.at)} · Rule {alert.rule}
            </p>
          </div>
          {session.difficulty !== 'hard' && <Pill color={levelColor(alert.level)}>Wazuh level {alert.level}</Pill>}
        </div>
        <div className="mt-3 flex gap-1" role="tablist">
          {TABS.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === k ? 'border-accent text-fg' : 'border-transparent text-fg-muted hover:text-fg'}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {tab === 'overview' && <Overview alert={alert} lookup={lookup} looked={looked} setTab={setTab} hint={session.difficulty === 'easy' ? alert.hint : null} />}
        {tab === 'logs' && <Logs key={alert.id} alert={alert} scenario={scenario} base={base} simT={session.simT} />}
        {tab === 'intel' && <Intel key={alert.id} alert={alert} scenario={scenario} lookup={lookup} looked={looked} session={session} />}
        {tab === 'assets' && <Assets alert={alert} scenario={scenario} />}
      </div>
    </div>
  )
}

function Overview({ alert, lookup, looked, setTab, hint }) {
  const label = { ip: 'IP address', user: 'Account', file: 'File', hash: 'File hash', url: 'URL' }
  return (
    <div className="space-y-5">
      {hint && (
        <div className="rounded-md border border-accent/30 bg-accent-deep/60 px-3 py-2 text-sm text-fg">
          <span className="font-medium text-accent">Hint: </span>{hint}
        </div>
      )}
      <p className="text-sm leading-relaxed">{alert.summary}</p>
      <div>
        <h3 className="mb-1.5 text-sm font-medium text-fg-muted">Raw log</h3>
        <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-md border border-ink-600 bg-ink-950 p-3 font-mono text-xs leading-relaxed text-fg">{alert.raw}</pre>
      </div>
      <div>
        <h3 className="mb-1.5 text-sm font-medium text-fg-muted">Things in this alert</h3>
        {alert.observables.length === 0 ? (
          <p className="text-sm text-fg-dim">No addresses, accounts or files to look up. Check the Logs and Assets tabs for context.</p>
        ) : (
          <ul className="divide-y divide-ink-700 rounded-md border border-ink-600">
            {alert.observables.map((o) => (
              <li key={o.value} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className="w-24 shrink-0 text-fg-muted">{label[o.type] || o.type}</span>
                <span className="min-w-0 flex-1 break-all font-mono text-xs">{o.value}</span>
                <button onClick={() => { lookup(o.value); setTab('intel') }} className="shrink-0 text-xs text-accent hover:underline">
                  {looked(o.value) ? 'View result' : 'Look up'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function Logs({ alert, scenario, base, simT }) {
  const [host, setHost] = useState(alert.host)
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return scenario.logs.filter((l) => l.t <= simT && (host === 'all' || l.host === host) && (!ql || l.msg.toLowerCase().includes(ql) || l.source.toLowerCase().includes(ql)))
  }, [scenario, simT, host, q])
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <select value={host} onChange={(e) => setHost(e.target.value)} className="rounded-md border border-ink-500 bg-ink-800 px-2 py-1.5 text-sm" aria-label="Host">
          <option value="all">All hosts</option>
          {scenario.hosts.filter((h) => scenario.logs.some((l) => l.host === h.name)).map((h) => <option key={h.name} value={h.name}>{h.name}</option>)}
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search logs, for example an address or account"
          className="min-w-[14rem] flex-1 rounded-md border border-ink-500 bg-ink-800 px-3 py-1.5 text-sm placeholder:text-fg-dim" />
        <span className="text-xs text-fg-dim">{rows.length} events</span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto rounded-md border border-ink-600 bg-ink-950">
        {rows.length === 0 ? <p className="p-4 text-sm text-fg-muted">No events match.</p> : (
          <table className="w-full border-collapse font-mono text-xs">
            <tbody>
              {rows.map((l, i) => (
                <tr key={i} className="border-b border-ink-800 align-top hover:bg-ink-800/60">
                  <td className="whitespace-nowrap px-3 py-1.5 text-fg-dim">{clockAt(base, l.t)}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-accent">{l.host}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-fg-dim">{l.source}</td>
                  <td className="break-all px-2 py-1.5 text-fg">{l.msg}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function Intel({ alert, scenario, lookup, looked, session }) {
  const [q, setQ] = useState('')
  const [manual, setManual] = useState([])
  const values = [...alert.observables.map((o) => o.value), ...manual].filter((v, i, a) => a.indexOf(v) === i)
  const done = session.lookups.map((l) => l.value)
  const submit = (e) => {
    e.preventDefault()
    const v = q.trim()
    if (!v) return
    setManual((m) => [...m, v]); lookup(v); setQ('')
  }
  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="flex gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Look up an address, account, file path or hash"
          className="flex-1 rounded-md border border-ink-500 bg-ink-800 px-3 py-1.5 font-mono text-sm placeholder:font-sans placeholder:text-fg-dim" />
        <button className="rounded-md bg-ink-600 px-3 py-1.5 text-sm hover:bg-ink-500">Look up</button>
      </form>
      {values.length === 0 && <p className="text-sm text-fg-muted">Nothing to look up in this alert yet. Type a value above.</p>}
      {values.map((v) => {
        const has = looked(v) || done.includes(v)
        const info = scenario.intel[v]
        return (
          <div key={v} className="rounded-md border border-ink-600 bg-ink-800">
            <div className="flex items-center justify-between gap-3 border-b border-ink-600 px-4 py-2.5">
              <span className="break-all font-mono text-xs">{v}</span>
              {has ? (info ? <Verdict v={info.verdict} /> : <Pill>No data</Pill>) : (
                <button onClick={() => lookup(v)} className="rounded bg-accent px-2.5 py-1 text-xs font-medium text-ink-950">Look up</button>
              )}
            </div>
            {has && (
              <div className="px-4 py-3 text-sm">
                {info ? (<>
                  <p className="font-medium">{info.headline}</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-fg-muted">{info.details.map((d) => <li key={d}>{d}</li>)}</ul>
                </>) : <p className="text-fg-muted">The threat intelligence feed has nothing on this value.</p>}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Assets({ alert, scenario }) {
  const hostNames = [alert.host]
  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-2 text-sm font-medium text-fg-muted">Hosts</h3>
        <div className="space-y-2">
          {scenario.hosts.map((h) => (
            <div key={h.name} className={`rounded-md border px-4 py-3 ${hostNames.includes(h.name) ? 'border-accent/50 bg-ink-800' : 'border-ink-600 bg-ink-900'}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-sm">{h.name}</span>
                <span className="text-xs text-fg-muted">{h.role} · {h.criticality} criticality</span>
              </div>
              <p className="mt-0.5 font-mono text-xs text-fg-dim">{h.ip} · {h.os}</p>
              <p className="mt-1.5 text-sm text-fg-muted">{h.note}</p>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-medium text-fg-muted">Accounts</h3>
        <div className="space-y-2">
          {scenario.accounts.map((a) => (
            <div key={a.name} className={`rounded-md border px-4 py-3 ${a.name === alert.user ? 'border-accent/50 bg-ink-800' : 'border-ink-600 bg-ink-900'}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-sm">{a.name}</span><span className="text-xs text-fg-muted">{a.kind}</span>
              </div>
              <p className="mt-1.5 text-sm text-fg-muted">{a.note}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
