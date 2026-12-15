import { useEffect, useRef, useState } from 'react'
import { Btn } from './ui'

const T2 = '192.0.2.44'
const T1 = '198.51.100.50'

// Each step either waits for the learner to do something (check) or has a Next button.
const STEPS = [
  { title: 'Welcome to your first shift', body: 'You are the analyst on duty at Harbor Books. Alerts arrive in the queue on the left. Some are real attacks and some are noise. Your job is to tell them apart. This guide waits for you, so take your time.', manual: true },
  { title: 'Open your first alert', body: 'Click the alert in the queue on the left. If the queue is empty, wait a few seconds for the first one to arrive.', check: ({ session }) => session.selectedId != null },
  { title: 'Read the alert', body: 'The Overview tab shows a summary and the raw log, which is the exact line the security tool wrote. "Things in this alert" lists the addresses and accounts you can look up. On Easy, a hint appears at the top.', manual: true },
  { title: 'Search the logs', body: `Open the Logs tab. Type ${T1} in the search box to see everything this address did. How many events are there?`, check: ({ tab }) => tab === 'logs' },
  { title: 'Look up the address', body: 'Open the Enrichment tab and press Look up next to the address. It tells you whether the address is known to be malicious. Doing this before you decide earns evidence points.', check: ({ session }) => session.lookups.length > 0 },
  { title: 'Check the assets', body: 'Open the Assets tab. It lists the company’s hosts and accounts, and what is normal for each. This is where you find out whether something is expected.', check: ({ tab }) => tab === 'assets' },
  { title: 'Make your first decision', body: 'One failed login from a low-risk address is background noise. In the panel on the right, choose False positive, leave the response boxes empty, add a short note, and press Save decision.', check: ({ session }) => !!session.alertState.t1?.decision },
  { title: 'Open the second alert', body: 'A new alert should be in the queue by now. It is higher up the list. Open "sshd: brute force trying to get access to the system".', check: ({ session }) => session.selectedId === 't2' },
  { title: 'Investigate it', body: `Look up ${T2} in the Enrichment tab. Then check the Logs tab and count the failures. How fast did they come?`, check: ({ session }) => session.lookups.some((l) => l.value === T2) },
  { title: 'Respond to a real threat', body: 'This is a real attack. Choose Real threat and rate the severity High. For the response, tick Block the address and Escalate to incident response. Write a note, then press Save decision.', check: ({ session }) => session.alertState.t2?.decision?.verdict === 'tp' },
  { title: 'Connect the dots', body: 'Open the third alert, the successful login. It is from the same address as the brute force, which makes it the most serious alert of the shift. Choose Real threat, severity Critical, tick Block, Escalate and Disable the account, and under "Part of the same incident as" tick the brute force alert. Save your decision.', check: ({ session }) => !!session.alertState.t3?.decision?.links?.includes('t2') },
  { title: 'End the shift', body: 'Well done. You have used every part of the workstation. Press End shift at the top right to see your score, your time to respond, and what you got right and wrong.', manual: true, last: true },
]

export default function Coach({ session, tab, onSkip }) {
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const ctx = { session, tab }

  const done = step.check ? !!step.check(ctx) : false

  // Only auto-advance when the learner completes a step while it is showing.
  // If the step was already satisfied when it appeared (they did it earlier, or
  // they pressed Back), show it as done and let them move on with Next.
  const doneRef = useRef(done)
  doneRef.current = done
  const [armed, setArmed] = useState(true)
  useEffect(() => { setArmed(!doneRef.current) }, [i])

  useEffect(() => {
    if (!done || !armed) return undefined
    const id = setTimeout(() => setI((n) => Math.min(n + 1, STEPS.length - 1)), 900)
    return () => clearTimeout(id)
  }, [done, armed, i])

  return (
    <div className="flex items-start gap-4 border-b border-accent/30 bg-accent-deep/70 px-5 py-3" role="status" aria-live="polite">
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-3">
          <h2 className="text-sm font-semibold text-accent">{step.title}</h2>
          <span className="text-xs text-fg-muted">Step {i + 1} of {STEPS.length}{done ? ' · Done' : ''}</span>
        </div>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed">{step.body}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2 pt-0.5">
        {i > 0 && <Btn variant="ghost" onClick={() => setI(i - 1)}>Back</Btn>}
        {!step.last && (step.manual || done) && <Btn variant="primary" onClick={() => setI(i + 1)}>Next</Btn>}
        {!step.manual && !done && <Btn variant="ghost" onClick={() => setI(i + 1)}>Skip step</Btn>}
        <Btn variant="ghost" onClick={onSkip}>Hide guide</Btn>
      </div>
    </div>
  )
}
