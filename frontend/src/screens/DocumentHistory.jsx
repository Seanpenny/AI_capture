import { useState, useEffect } from 'react'
import { api } from '../api'

export default function DocumentHistory() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchDocs() }, [])

  async function fetchDocs() {
    setLoading(true)
    try {
      const data = await api.getDocuments({ page_size: 50 })
      setDocuments(data.items || [])
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const getStatusStyle = (s) => {
    switch (s) {
      case 'approved': return 'bg-emerald-500/15 text-emerald-200'
      case 'needs_review': return 'bg-amber-500/15 text-amber-200'
      case 'failed': return 'bg-rose-500/15 text-rose-200'
      case 'processing': return 'bg-sky-500/15 text-sky-200'
      default: return 'bg-slate-500/15 text-slate-300'
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="panel-card p-6">
        <div className="mb-6">
          <div className="text-xs uppercase tracking-[0.22em] text-sky-300/80">Document History</div>
          <div className="text-xl font-semibold text-white mt-0.5">All Documents</div>
          <p className="mt-1 text-sm text-slate-400">Complete history of all documents processed through the system.</p>
        </div>

        {loading ? (
          <div className="text-sm text-slate-500 animate-pulse">Loading documents...</div>
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => (
              <div key={doc.id} className="rounded-xl brand-border bg-slate-900/80 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="text-sm font-medium text-white">Document {doc.id}</div>
                    <div className="text-xs text-slate-500">{doc.file_name}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-xs text-slate-500">{doc.confidence_score ? `${Math.round(doc.confidence_score * 100)}%` : '\u2014'}</div>
                    <div className={`rounded-lg px-3 py-1 text-[10px] uppercase font-semibold ${getStatusStyle(doc.status)}`}>
                      {doc.status === 'needs_review' ? 'REVIEW' : doc.status}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {documents.length === 0 && (
              <div className="text-center py-8 text-sm text-slate-500">No documents found.</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
