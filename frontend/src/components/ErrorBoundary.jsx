import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error }
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-3xl border border-rose-500/20 bg-rose-950/30 p-8 text-center">
          <div className="text-2xl font-semibold text-rose-200">Something went wrong</div>
          <p className="mt-3 text-slate-300">{this.state.error?.message || 'An unexpected error occurred.'}</p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null })
              window.location.reload()
            }}
            className="mt-6 rounded-2xl bg-sky-500 px-6 py-3 font-semibold text-white hover:bg-sky-400"
          >
            Reload
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
