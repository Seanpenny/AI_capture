import { useState, useEffect } from 'react'
import { api } from '../api'

export default function Reports() {
  const [metrics, setMetrics] = useState(null)
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    setLoading(true)
    try {
      const [summaryData, recordsData] = await Promise.all([
        api.getSummary(),
        api.getApprovedRecords(1, 20).catch(() => ({ items: [] })),
      ])
      setMetrics(summaryData)
      setRecords(recordsData.items || [])
    } catch (e) {
      console.error('reports fetch error:', e)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return (
    <div className="panel-card p-8 text-center">
      <div className="text-sm text-slate-500 animate-pulse">Loading reports...</div>
    </div>
  )

  const avgConf = metrics?.average_confidence ?? 0
  const avgConfDisplay = typeof avgConf === 'number' ? `${(avgConf * 100).toFixed(1)}%` : `${avgConf}%`

  const reportCards = [
    { label: 'Documents Processed', value: metrics?.total_documents ?? 0, accent: 'text-white' },
    { label: 'Approved Records', value: metrics?.approved_documents ?? 0, accent: 'text-emerald-300' },
    { label: 'Average Confidence', value: avgConfDisplay, accent: 'text-sky-300' },
    { label: 'Pending Review', value: metrics?.needs_review ?? 0, accent: 'text-amber-300' },
    { label: 'Queued', value: metrics?.queued_documents ?? 0, accent: 'text-sky-300' },
    { label: 'Failed', value: metrics?.failed_documents ?? 0, accent: 'text-rose-300' },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Summary header */}
      <div className="panel-card p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-sky-300/80">Reports</div>
            <div className="text-xl font-semibold text-white mt-0.5">Analytics Summary</div>
          </div>
          <button
            onClick={fetchData}
            className="rounded-xl bg-white/[0.05] px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/[0.1]"
          >
            Refresh
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {reportCards.map((card) => (
            <div key={card.label} className="rounded-xl bg-slate-900/80 p-5 border border-white/[0.04]">
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-medium">{card.label}</div>
              <div className={`mt-2 text-3xl font-bold ${card.accent}`}>{card.value}</div>
            </div>
          ))}
        </div>

        {/* Business value text */}
        <div className="mt-6 rounded-xl bg-gradient-to-r from-sky-500/5 to-transparent p-5 border border-sky-500/10">
          <div className="text-xs text-sky-300/80 uppercase tracking-wider font-medium">Operational Summary</div>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            The EMP Capturing AI system has processed a total of <span className="text-white font-medium">{metrics?.total_documents ?? 0}</span> documents
            with an average confidence of <span className="text-sky-300 font-medium">{avgConfDisplay}</span>.
            {metrics?.approved_documents > 0
              ? ` ${metrics.approved_documents} documents have been approved and added to the validated records.`
              : ' Begin processing documents to build your validated record set.'}
          </p>
        </div>
      </div>

      {/* Approved Records */}
      <div className="panel-card p-6">
        <div className="mb-5">
          <div className="text-xs uppercase tracking-[0.22em] text-sky-300/80">Approved Records</div>
          <div className="text-lg font-semibold text-white mt-0.5">Validated Documents</div>
        </div>

        {records.length === 0 ? (
          <div className="rounded-xl bg-slate-900/60 p-8 text-center">
            <div className="text-sm text-slate-500">No approved records yet</div>
            <div className="text-xs text-slate-600 mt-1">Process and approve documents to populate this report.</div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {records.map((rec) => (
              <div key={rec.id} className="rounded-xl brand-border bg-slate-900/80 p-4 transition hover:bg-white/[0.02]">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-md bg-emerald-500/15 flex items-center justify-center">
                      <svg className="w-3 h-3 text-emerald-300" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                    </div>
                    <span className="text-sm font-medium text-white">Record #{rec.id}</span>
                    <span className="text-xs text-slate-600">Doc {rec.document_id}</span>
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">{new Date(rec.approved_at).toLocaleDateString()}</div>
                </div>
                <div className="grid gap-3 text-xs md:grid-cols-3">
                  <div className="rounded-lg bg-slate-950/60 p-2.5">
                    <div className="text-[10px] text-slate-500 uppercase tracking-wide">Patient</div>
                    <div className="mt-0.5 text-slate-200 font-medium">{rec.patient_json?.first_name || ''} {rec.patient_json?.patient_last_name || ''}</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/60 p-2.5">
                    <div className="text-[10px] text-slate-500 uppercase tracking-wide">Physician</div>
                    <div className="mt-0.5 text-slate-200 font-medium">{rec.physician_json?.physician_name || '\u2014'}</div>
                  </div>
                  <div className="rounded-lg bg-slate-950/60 p-2.5">
                    <div className="text-[10px] text-slate-500 uppercase tracking-wide">Order</div>
                    <div className="mt-0.5 text-slate-200 font-medium">{rec.order_json?.item_or_service || '\u2014'}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
