import { useState, useEffect } from 'react'
import { api } from '../api'

export default function BatchProcessing() {
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchBatches() }, [])

  async function fetchBatches() {
    setLoading(true)
    try {
      const data = await api.getBatches(1, 50)
      setBatches(data.items || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="panel-card p-6">
        <div className="mb-6">
          <div className="text-xs uppercase tracking-[0.22em] text-sky-300/80">Batch Processing</div>
          <div className="text-xl font-semibold text-white mt-0.5">Document Batches</div>
          <p className="mt-1 text-sm text-slate-400">View and manage all document batches submitted for AI extraction.</p>
        </div>

        {loading ? (
          <div className="text-sm text-slate-500 animate-pulse">Loading batches...</div>
        ) : (
          <div className="space-y-2.5">
            {batches.map((batch) => (
              <div key={batch.id} className="rounded-xl brand-border bg-slate-900/80 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-white">{batch.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">Source: {batch.source} &middot; Created: {new Date(batch.created_at).toLocaleDateString()}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-xs text-slate-400">{batch.processed_count}/{batch.total_docs} processed</div>
                    <div className={`rounded-lg px-3 py-1 text-[10px] uppercase font-medium ${
                      batch.status === 'completed' ? 'bg-emerald-500/15 text-emerald-200' :
                      batch.status === 'processing' ? 'bg-sky-500/15 text-sky-200' :
                      'bg-slate-500/15 text-slate-300'
                    }`}>{batch.status}</div>
                  </div>
                </div>
              </div>
            ))}
            {batches.length === 0 && (
              <div className="text-center py-8 text-sm text-slate-500">No batches found. Generate a demo batch to get started.</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
