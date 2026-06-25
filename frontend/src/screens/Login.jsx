import { useState } from 'react'
import { api } from '../api'

const DEMO_USERS = [
  { email: 'admin@example.com', password: 'password123', name: 'Admin User', role_name: 'admin' },
  { email: 'supervisor@example.com', password: 'password123', name: 'Supervisor User', role_name: 'supervisor' },
  { email: 'checker@example.com', password: 'password123', name: 'Checker User', role_name: 'checker' },
  { email: 'viewer@example.com', password: 'password123', name: 'Viewer User', role_name: 'viewer' },
]

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@example.com')
  const [password, setPassword] = useState('password123')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await api.login(email, password)
      const me = await api.getMe()
      onLogin({ token: data.access_token, refreshToken: data.refresh_token, user: me })
    } catch {
      const user = DEMO_USERS.find((u) => u.email === email && u.password === password)
      if (user) {
        onLogin({ token: 'demo_token', refreshToken: 'demo_refresh', user })
      } else {
        setError('Authentication failed. Please check your credentials.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center px-4 overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[500px] h-[500px] rounded-full bg-sky-500/5 blur-[120px]" />

      <div className="relative w-full max-w-lg animate-fade-in">
        <form onSubmit={handleSubmit} className="rounded-[3rem] brand-border bg-slate-950/90 p-10 shadow-2xl shadow-slate-950/40 brand-glow">
          {/* Brand identity */}
          <div className="mb-8 text-center">
            <div className="mb-5 inline-flex items-center justify-center">
              <div className="h-16 w-16 rounded-[1.25rem] bg-gradient-to-br from-sky-500 to-sky-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
                <span className="text-xl font-bold tracking-tight text-white">EMP</span>
              </div>
            </div>
            <div className="text-2xl font-bold text-white">EMP Capturing AI System</div>
            <p className="mt-2 text-sm text-sky-muted">Medical document capture & validation command center</p>
          </div>

          {/* Divider */}
          <div className="mx-auto mb-8 h-px w-16 bg-gradient-to-r from-transparent via-sky-500/30 to-transparent" />

          <div className="space-y-5">
            <label className="block text-sm text-slate-300">
              Email
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-2xl brand-border bg-slate-900/90 px-4 py-3.5 text-white outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500/30 placeholder:text-slate-600"
                placeholder="you@company.com"
                autoFocus
              />
            </label>
            <label className="block text-sm text-slate-300">
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-2xl brand-border bg-slate-900/90 px-4 py-3.5 text-white outline-none transition focus:border-sky-500 focus:ring-1 focus:ring-sky-500/30 placeholder:text-slate-600"
                placeholder="Enter your password"
              />
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-gradient-to-r from-sky-500 to-sky-600 px-5 py-3.5 text-sm font-semibold text-white transition hover:from-sky-400 hover:to-sky-500 disabled:opacity-50 shadow-lg shadow-sky-500/15"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Signing in...
                </span>
              ) : 'Sign in'}
            </button>

            {error && (
              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/20 px-4 py-3.5 text-sm text-rose-200">
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v4a1 1 0 002 0V5zm0 8a1 1 0 10-2 0v1a1 1 0 002 0v-1z" clipRule="evenodd" />
                  </svg>
                  {error}
                </div>
              </div>
            )}

            <div className="mt-6 rounded-2xl bg-slate-900/80 p-4 text-xs text-slate-500 brand-border">
              <div className="mb-2 text-xs font-semibold text-slate-400 uppercase tracking-wide">Demo Access</div>
              <div className="space-y-1">
                <div><span className="text-sky-300">admin</span> &mdash; admin@example.com / password123</div>
                <div><span className="text-sky-300">supervisor</span> &mdash; supervisor@example.com / password123</div>
                <div><span className="text-sky-300">checker</span> &mdash; checker@example.com / password123</div>
                <div><span className="text-sky-300">viewer</span> &mdash; viewer@example.com / password123</div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
