export default function ValidationQueue({ queue, onRefresh, onOpenDocument }) {
  const getStatusStyle = (status) => {
    switch (status) {
      case 'needs_review': return 'bg-amber-500/15 text-amber-200 border-amber-500/20'
      case 'processing': return 'bg-sky-500/15 text-sky-200 border-sky-500/20'
      case 'queued': return 'bg-slate-500/15 text-slate-300 border-slate-500/20'
      case 'approved': return 'bg-emerald-500/15 text-emerald-200 border-emerald-500/20'
      case 'failed': return 'bg-rose-500/15 text-rose-200 border-rose-500/20'
      default: return 'bg-slate-500/15 text-slate-300 border-slate-500/20'
    }
  }

  return (
    <div className="panel-card p-6 animate-fade-in">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.22em] text-sky-300/80">Validation Queue</div>
          <div className="text-xl font-semibold text-white mt-0.5">Pending Documents</div>
          {queue.length > 0 && (
            <div className="text-xs text-slate-500 mt-1">{queue.length} document{queue.length !== 1 ? 's' : ''} awaiting review</div>
          )}
        </div>
        <button
          onClick={onRefresh}
          className="rounded-xl bg-white/[0.05] px-4 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/[0.1] hover:text-white"
        >
          Refresh
        </button>
      </div>

      <div className="space-y-2.5">
        {queue.map((doc) => (
          <button
            key={doc.id}
            onClick={() => onOpenDocument(doc)}
            className="w-full rounded-xl brand-border bg-slate-900/80 p-4 text-left transition hover:bg-white/[0.03] hover:brand-glow"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                  doc.status === 'needs_review' ? 'bg-amber-500/10' :
                  doc.status === 'processing' ? 'bg-sky-500/10' :
                  doc.status === 'approved' ? 'bg-emerald-500/10' :
                  'bg-slate-500/10'
                }`}>
                  <svg className={`w-4 h-4 ${
                    doc.status === 'needs_review' ? 'text-amber-300' :
                    doc.status === 'processing' ? 'text-sky-300' :
                    doc.status === 'approved' ? 'text-emerald-300' :
                    'text-slate-400'
                  }`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">Document {doc.id}</div>
                  <div className="text-xs text-slate-500 truncate">{doc.file_name}</div>
                  <div className="text-[10px] text-slate-600 mt-0.5">
                    Confidence: {doc.confidence_score ? `${Math.round(doc.confidence_score * 100)}%` : '\u2014'}
                  </div>
                </div>
              </div>
              <div className={`rounded-lg border px-3 py-1 text-[10px] uppercase font-semibold tracking-wider flex-shrink-0 ${getStatusStyle(doc.status)}`}>
                {doc.status === 'needs_review' ? 'REVIEW' : doc.status === 'processing' ? 'PROCESSING' : doc.status === 'approved' ? 'APPROVED' : doc.status.toUpperCase()}
              </div>
            </div>
          </button>
        ))}
        {queue.length === 0 && (
          <div className="rounded-xl bg-slate-900/60 p-10 text-center">
            <div className="flex justify-center mb-3">
              <div className="h-12 w-12 rounded-2xl bg-slate-800/80 flex items-center justify-center">
                <svg className="w-6 h-6 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
            </div>
            <div className="text-sm text-slate-400 font-medium">No Documents in Queue</div>
            <div className="text-xs text-slate-600 mt-1">Generate a demo batch or upload documents to populate the queue.</div>
          </div>
        )}
      </div>
    </div>
  )
}
