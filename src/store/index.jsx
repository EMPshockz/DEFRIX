import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import { getScenario, alertsFor } from '../data/scenarios'
import { computeResult } from '../engine/scoring'

const StoreContext = createContext(null)

// How fast the sim clock runs compared with real time.
export const PACE = { Slow: 0.6, Normal: 1, Fast: 1.6 }

function reducer(state, action) {
  const s = state.session
  switch (action.type) {
    case 'START':
      return {
        session: {
          scenarioId: action.scenarioId,
          difficulty: action.difficulty,
          pace: action.pace,
          analyst: action.analyst || 'Analyst',
          simT: 0,
          running: true,
          ended: false,
          selectedId: null,
          alertState: {},
          lookups: [],
          handover: '',
          result: null,
        },
      }

    case 'TICK': {
      if (!s || !s.running || s.ended) return state
      return { session: { ...s, simT: s.simT + action.dt * (PACE[s.pace] || 1) } }
    }

    case 'TOGGLE_PAUSE':
      if (!s || s.ended) return state
      return { session: { ...s, running: !s.running } }

    case 'SELECT': {
      if (!s) return state
      const scenario = getScenario(s.scenarioId)
      const alert = alertsFor(scenario, s.difficulty).find((a) => a.id === action.id)
      if (!alert || alert.at > s.simT) return state
      const prev = s.alertState[action.id] || {}
      const alertState = {
        ...s.alertState,
        [action.id]: { ...prev, openedT: prev.openedT ?? s.simT },
      }
      return { session: { ...s, selectedId: action.id, alertState } }
    }

    case 'DECIDE': {
      if (!s) return state
      const prev = s.alertState[action.id] || {}
      const before = prev.decision
      const decision = {
        ...action.decision,
        firstDecidedT: before ? before.firstDecidedT : s.simT,
        lastDecidedT: s.simT,
        revisions: before ? before.revisions + 1 : 0,
      }
      return {
        session: {
          ...s,
          alertState: {
            ...s.alertState,
            [action.id]: { ...prev, openedT: prev.openedT ?? s.simT, decision },
          },
        },
      }
    }

    case 'LOOKUP': {
      if (!s) return state
      if (s.lookups.some((l) => l.value === action.value)) return state
      return {
        session: { ...s, lookups: [...s.lookups, { value: action.value, t: s.simT, alertId: action.alertId }] },
      }
    }

    case 'END': {
      if (!s || s.ended) return state
      const scenario = getScenario(s.scenarioId)
      const withHandover = { ...s, handover: action.handover || '' }
      const result = computeResult(scenario, withHandover)
      return { session: { ...withHandover, ended: true, running: false, result } }
    }

    case 'RESET':
      return { session: null }

    default:
      return state
  }
}

export function StoreProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, { session: null })
  const last = useRef(null)

  // One clock for the whole app. It only advances while a session is running.
  useEffect(() => {
    last.current = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const dt = Math.min(1, (now - last.current) / 1000)
      last.current = now
      dispatch({ type: 'TICK', dt })
    }, 250)
    return () => clearInterval(id)
  }, [])

  const value = useMemo(() => ({ session: state.session, dispatch }), [state.session])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>')
  return ctx
}
