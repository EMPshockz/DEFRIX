import { Link } from 'react-router-dom'
import { guide, guideTitle } from '../data/scenarioGuide'

// Renders **bold** and `code` inside a line of text.
function Inline({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean)
  return parts.map((p, i) => {
    if (p.startsWith('**')) return <strong key={i} className="font-semibold text-fg">{p.slice(2, -2)}</strong>
    if (p.startsWith('`')) return <code key={i} className="rounded bg-ink-700 px-1 py-0.5 font-mono text-[0.85em] text-accent">{p.slice(1, -1)}</code>
    return <span key={i}>{p}</span>
  })
}

export default function Guide() {
  return (
    <main className="h-full overflow-y-auto bg-ink-950">
      <article className="mx-auto max-w-3xl px-8 py-10">
        <Link to="/setup" className="text-sm text-fg-muted hover:text-fg">Back to setup</Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">{guideTitle}</h1>
        <div className="mt-6 space-y-4 text-sm leading-relaxed text-fg-muted">
          {guide.map((b, i) => {
            if (b.type === 'h2') return <h2 key={i} className="!mt-10 text-lg font-semibold text-fg">{b.text}</h2>
            if (b.type === 'p') return <p key={i}><Inline text={b.text} /></p>
            if (b.type === 'ul') return <ul key={i} className="list-disc space-y-1.5 pl-5">{b.items.map((x, j) => <li key={j}><Inline text={x} /></li>)}</ul>
            if (b.type === 'ol') return <ol key={i} className="list-decimal space-y-1.5 pl-5">{b.items.map((x, j) => <li key={j}><Inline text={x} /></li>)}</ol>
            if (b.type === 'code') return <pre key={i} className="overflow-x-auto rounded-md border border-ink-600 bg-ink-900 p-4 font-mono text-xs leading-relaxed text-fg">{b.text}</pre>
            if (b.type === 'table') return (
              <div key={i} className="overflow-x-auto rounded-md border border-ink-600">
                <table className="w-full border-collapse text-left text-sm">
                  <thead><tr className="bg-ink-800 text-fg">{b.head.map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
                  <tbody>{b.rows.map((r, j) => (
                    <tr key={j} className="border-t border-ink-700 align-top">{r.map((c, k) => <td key={k} className="px-3 py-2"><Inline text={c} /></td>)}</tr>
                  ))}</tbody>
                </table>
              </div>
            )
            return null
          })}
        </div>
        <div className="mt-12"><Link to="/setup" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-ink-950">Back to setup</Link></div>
      </article>
    </main>
  )
}
