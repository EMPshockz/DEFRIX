import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <main className="grid h-full place-items-center bg-ink-950 p-8">
      <div className="max-w-xl">
        <div className="flex items-center gap-3">
          <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <circle cx="18" cy="18" r="16" stroke="#5CC6EA" strokeWidth="2" />
            <circle cx="12.5" cy="16" r="3.2" fill="#5CC6EA" /><circle cx="23.5" cy="16" r="3.2" fill="#5CC6EA" />
            <path d="M16 22l2 3 2-3z" fill="#5CC6EA" />
          </svg>
          <span className="text-2xl font-semibold tracking-tight">Defrix</span>
        </div>
        <h1 className="mt-10 text-4xl font-semibold leading-tight tracking-tight">Learn to triage alerts the way a SOC analyst does.</h1>
        <p className="mt-4 max-w-md text-base leading-relaxed text-fg-muted">
          Work a simulated overnight shift. Alerts arrive in your queue. Some are real attacks and some are noise. Investigate each one, decide, respond, and get a scored review.
        </p>
        <div className="mt-8 flex items-center gap-4">
          <Link to="/setup" className="rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-ink-950 hover:brightness-110">Start a shift</Link>
          <span className="text-sm text-fg-dim">About 10 minutes</span>
        </div>
      </div>
    </main>
  )
}
