import { useState, useEffect } from 'react'
import { api } from '../api'

export default function AuditView() {
  const [logs, setLogs] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [actionFilter, setActionFilter] = useState('')
  const [loading, setLoading] = useState(false)
  const pageSize = 25

  useEffect(() => { fetchLogs() }, [page])

  async function fetchLogs() {
    setLoading(true)
    try {
      const params = { page, page_size: pageSize }
      if (actionFilter) params.action = actionFilter
      const data = await api.getAuditLogs(params)
      setLogs(data.items || [])
      setTotal(data.total || 0)
    } catch (e) {
      console.error('audit fetch error:', e)
    } finally {
      setLoading(false)
    }
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="panel-card p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-sky-300/80">Audit Trail</div>
            <div className="text-xl font-semibold text-white mt-0.5">Activity Log</div>
            <p className="mt-1 text-sm text-slate-400">Full audit history of all system actions for compliance and traceability.</p>
          </div>
          <div className="flex gap-2">
            <select
              value={actionFilter}
              onChange={(e) => { setActionFilter(e.target.value); setPage(1) }}
              className="rounded-xl brand-border bg-slate-900/90 px-3.5 py-2 text-xs text-slate-200 outline-none focus:border-sky-500/40"
            >
              <option value="">All Actions</option>
              <option value="login">Login</option>
              <option value="process">Process</option>
              <option value="field_update">Field Update</option>
              <option value="approve">Approve</option>
              <option value="reprocess">Reprocess</option>
              <option value="generate_demo_batch">Generate Demo</option>
              <option value="soft_delete">Delete</option>
              <option value="create_user">Create User</option>
              <option value="deactivate_user">Deactivate User</option>
              <option value="update_setting">Update Setting</option>
            </select>
            <button
              onClick={() => { setPage(1); fetchLogs() }}
              className="rounded-xl bg-sky-500/15 px-3.5 py-2 text-xs font-medium text-sky-200 transition hover:bg-sky-500/25"
            >
              Filter
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {loading && <div className="text-sm text-slate-500 animate-pulse py-4 text-center">Loading audit records...</div>}
          {!loading && logs.length === 0 && (
            <div className="text-center py-8 text-sm text-slate-500">No audit records found.</div>
          )}
          {logs.map((log) => (
            <div key={log.id} className="rounded-xl brand-border bg-slate-900/80 p-4 transition hover:bg-white/[0.02]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-[10px] font-medium text-slate-300 uppercase">{log.action}</span>
                  <span className="text-xs text-slate-300">{log.user_email || 'system'}</span>
                  <span className="text-[10px] text-slate-600">{log.entity_type}#{log.entity_id}</span>
                </div>
                <div className="text-[10px] text-slate-500 font-mono">{new Date(log.created_at).toLocaleString()}</div>
              </div>
              {log.details && (
                <div className="mt-2 text-xs text-slate-400">{log.details}</div>
              )}
              {log.before_json && (
                <div className="mt-1.5 text-[10px] text-slate-500">
                  <span className="text-amber-300 font-medium">Before:</span> {JSON.stringify(log.before_json)}
                </div>
              )}
              {log.after_json && (
                <div className="mt-0.5 text-[10px] text-slate-500">
                  <span className="text-emerald-300 font-medium">After:</span> {JSON.stringify(log.after_json)}
                </div>
              )}
              <div className="mt-1 text-[10px] text-slate-600">IP: {log.ip_address || 'N/A'}</div>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page <= 1}
              className="rounded-xl bg-white/[0.04] px-4 py-2 text-xs text-slate-300 transition hover:bg-white/[0.08] disabled:opacity-30"
            >
              Previous
            </button>
            <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page >= totalPages}
              className="rounded-xl bg-white/[0.04] px-4 py-2 text-xs text-slate-300 transition hover:bg-white/[0.08] disabled:opacity-30"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
