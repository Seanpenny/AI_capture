import { useState, useEffect } from 'react'
import { api } from '../api'

export default function Analytics() {
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchMetrics() }, [])

  async function fetchMetrics() {
    setLoading(true)
    try {
      const data = await api.getMetrics()
      setMetrics(data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  if (loading) return <div className="panel-card p-8 text-sm text-slate-500 animate-pulse">Loading analytics...</div>

  const gaugeData = [
    { label: 'Throughput', value: metrics?.total_documents ?? 0, max: Math.max(metrics?.total_documents ?? 1, 1), color: 'bg-sky-400' },
    { label: 'Approval Rate', value: metrics?.total_documents > 0 ? Math.round((metrics.approved / metrics.total_documents) * 100) : 0, max: 100, suffix: '%', color: 'bg-emerald-400' },
    { label: 'Confidence', value: metrics?.average_confidence ? Math.round(metrics.average_confidence * 100) : 0, max: 100, suffix: '%', color: 'bg-sky-400' },
    { label: 'Queue Depth', value: metrics?.queued ?? 0, max: Math.max(metrics?.queued ?? 1, 1), color: 'bg-amber-400' },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="panel-card p-6">
        <div className="mb-6">
          <div className="text-xs uppercase tracking-[0.22em] text-sky-300/80">Analytics</div>
          <div className="text-xl font-semibold text-white mt-0.5">System Metrics</div>
          <p className="mt-1 text-sm text-slate-400">Performance indicators and operational metrics for the AI extraction pipeline.</p>
        </div>

        {/* Gauges */}
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {gaugeData.map((g) => {
            const pct = Math.min((g.value / g.max) * 100, 100)
            return (
              <div key={g.label} className="rounded-xl bg-slate-900/80 p-5 border border-white/[0.04]">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">{g.label}</div>
                <div className="mt-2 text-3xl font-bold text-white">{g.value}{g.suffix || ''}</div>
                <div className="mt-4 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className={`h-full rounded-full ${g.color} transition-all duration-700`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            )
          })}
        </div>

        {/* Timestamp */}
        <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-900/60 p-4">
          <div className="text-xs text-slate-500">Last updated</div>
          <div className="text-xs text-slate-400 font-mono">{metrics?.timestamp ? new Date(metrics.timestamp).toLocaleString() : '\u2014'}</div>
        </div>
      </div>

      {/* Additional metrics */}
      <div className="panel-card p-6">
        <div className="text-xs uppercase tracking-[0.22em] text-sky-300/80 mb-4">Status Breakdown</div>
        <div className="grid gap-3 md:grid-cols-2">
          {[
            { label: 'Approved', value: metrics?.approved ?? 0, color: 'text-emerald-300' },
            { label: 'Pending Review', value: metrics?.pending_review ?? 0, color: 'text-amber-300' },
            { label: 'Queued', value: metrics?.queued ?? 0, color: 'text-sky-300' },
            { label: 'Failed', value: metrics?.failed ?? 0, color: 'text-rose-300' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-slate-900/80 p-4 flex items-center justify-between">
              <span className="text-sm text-slate-300">{s.label}</span>
              <span className={`text-lg font-bold ${s.color}`}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
