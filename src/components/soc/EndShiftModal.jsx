import { useState } from 'react'
import { Btn } from './ui'

export default function EndShiftModal({ pending, upcoming, onCancel, onConfirm }) {
  const [handover, setHandover] = useState('')
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="End shift">
      <div className="w-full max-w-lg rounded-lg border border-ink-500 bg-ink-800 p-6">
        <h2 className="text-lg font-semibold">End your shift?</h2>
        <p className="mt-2 text-sm text-fg-muted">
          {pending > 0 ? `${pending} alert${pending === 1 ? ' has' : 's have'} no decision yet and will count as missed. ` : 'Every alert so far has a decision. '}
          {upcoming > 0 && `${upcoming} more alert${upcoming === 1 ? '' : 's'} would still have arrived.`}
        </p>
        <label className="mt-4 block">
          <span className="mb-1.5 block text-sm text-fg-muted">Handover note for the next analyst (optional)</span>
          <textarea value={handover} onChange={(e) => setHandover(e.target.value)} rows={4}
            placeholder="Summarise the incident and what is still open."
            className="w-full resize-y rounded-md border border-ink-500 bg-ink-900 px-3 py-2 text-sm placeholder:text-fg-dim" />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <Btn variant="ghost" onClick={onCancel}>Keep working</Btn>
          <Btn variant="primary" onClick={() => onConfirm(handover)}>End shift and see report</Btn>
        </div>
      </div>
    </div>
  )
}
