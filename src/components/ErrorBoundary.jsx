import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="h-full grid place-items-center bg-ink-950 p-8">
        <div className="max-w-lg rounded-lg border border-ink-500 bg-ink-800 p-6">
          <h1 className="text-lg font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-fg-muted">The app hit an error. Your session was not saved. Reload to start again.</p>
          <pre className="mt-4 max-h-40 overflow-auto rounded bg-ink-950 p-3 font-mono text-xs text-sev-crit">{String(this.state.error?.stack || this.state.error)}</pre>
          <button className="mt-4 rounded-md bg-accent px-4 py-2 text-sm font-medium text-ink-950" onClick={() => { window.location.hash = '#/'; window.location.reload() }}>Reload</button>
        </div>
      </div>
    )
  }
}
