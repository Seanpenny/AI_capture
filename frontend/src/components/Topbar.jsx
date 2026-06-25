import { useState, useEffect } from 'react'
import { api } from '../api'

export default function Topbar({ user, onLogout }) {
  const [health, setHealth] = useState(null)

  useEffect(() => {
    api.getHealth().then(setHealth).catch(() => {})
  }, [])

  const isOnline = health?.status === 'ok'

  return (
    <div className="rounded-[2rem] brand-border bg-slate-950/80 p-4 shadow-lg shadow-slate-950/15">
      <div className="flex items-center justify-between">
        {/* Left: System status */}
        <div className="flex items-center gap-4">
          {/* Online indicator */}
          <div className="flex items-center gap-2">
            <span className={`relative flex h-2.5 w-2.5 ${isOnline ? '' : 'opacity-40'}`}>
              <span className={`absolute inline-flex h-full w-full rounded-full ${isOnline ? 'bg-emerald-400 animate-ping opacity-75' : 'bg-slate-500'}`} />
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-slate-500'}`} />
            </span>
            <span className="text-xs text-slate-400">
              System <span className={isOnline ? 'text-emerald-300' : 'text-slate-500'}>{isOnline ? 'Online' : 'Offline'}</span>
            </span>
          </div>

          {/* Notification bell */}
          <button className="relative rounded-xl bg-white/[0.04] p-2 text-slate-400 hover:text-slate-200 transition">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
            </svg>
          </button>
        </div>

        {/* Right: User info */}
        <div className="flex items-center gap-3">
          {user && (
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-sm font-medium text-white">{user.name || user.email}</div>
                <div className="text-[10px] uppercase tracking-wider text-sky-muted">{user.role_name || 'user'}</div>
              </div>
              <div className="h-9 w-9 rounded-full bg-gradient-to-br from-sky-500/20 to-sky-600/10 brand-border flex items-center justify-center">
                <span className="text-xs font-semibold text-sky-300">
                  {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                </span>
              </div>
            </div>
          )}
          <button
            onClick={onLogout}
            className="rounded-xl bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/[0.1] hover:text-white"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  )
}
