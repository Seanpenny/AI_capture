import { useEffect, useState } from 'react'
import { api } from '../api'

const TABS = [
  { id: 'fields', label: 'Form Fields' },
  { id: 'raw', label: 'Raw Data' },
  { id: 'validation', label: 'Validation' },
]

export default function DocumentProcessing({ document, onSaveNext, canCheck, isAdmin }) {
  const [details, setDetails] = useState(null)
  const [activeTab, setActiveTab] = useState('fields')
  const [fieldUpdates, setFieldUpdates] = useState({})
  const [processing, setProcessing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [batchDocs, setBatchDocs] = useState([])
  const [selectedDocId, setSelectedDocId] = useState(document?.id)

  useEffect(() => {
    if (document?.id) {
      setSelectedDocId(document.id)
      fetchDetails(document.id)
      fetchBatchDocuments(document.batch_id)
    }
  }, [document?.id])

  useEffect(() => {
    setFieldUpdates({})
  }, [selectedDocId])

  async function fetchDetails(id) {
    try {
      const data = await api.getDocument(id)
      setDetails(data)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }

  async function fetchBatchDocuments(batchId) {
    if (!batchId) return
    try {
      const data = await api.getDocuments({ batch_id: batchId, page_size: 50 })
      setBatchDocs(data.items || [])
    } catch {}
  }

  async function processDocument() {
    if (!selectedDocId) return
    setProcessing(true)
    setError('')
    try {
      await api.processDocument(selectedDocId)
      await fetchDetails(selectedDocId)
    } catch (e) {
      setError(e.message)
    } finally {
      setProcessing(false)
    }
  }

  async function saveField(fieldKey, value) {
    if (!selectedDocId) return
    setSaving(true)
    try {
      await api.updateField(selectedDocId, fieldKey, value)
      await fetchDetails(selectedDocId)
      setFieldUpdates((prev) => {
        const next = { ...prev }
        delete next[fieldKey]
        return next
      })
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  async function approveDocument() {
    if (!selectedDocId) return
    setProcessing(true)
    setError('')
    try {
      await api.approveDocument(selectedDocId)
      onSaveNext()
    } catch (e) {
      setError(e.message)
    } finally {
      setProcessing(false)
    }
  }

  async function reprocessDocument() {
    if (!selectedDocId) return
    setProcessing(true)
    setError('')
    try {
      await api.reprocessDocument(selectedDocId)
      await fetchDetails(selectedDocId)
    } catch (e) {
      setError(e.message)
    } finally {
      setProcessing(false)
    }
  }

  if (!document) {
    return (
      <div className="panel-card p-12 text-center animate-fade-in">
        <div className="flex justify-center mb-4">
          <div className="h-16 w-16 rounded-2xl bg-sky-500/10 flex items-center justify-center">
            <svg className="w-8 h-8 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
        </div>
        <div className="text-lg font-medium text-slate-300">Select a document</div>
        <div className="mt-2 text-sm text-slate-500">Choose a document from the queue to begin processing.</div>
      </div>
    )
  }

  const documentData = details?.document || document
  const isApproved = documentData.status === 'approved'
  const confScore = details ? Math.round(documentData.confidence_score * 100) : null

  return (
    <div className="space-y-5 animate-fade-in">
      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-5 py-3 text-sm text-rose-200 flex items-center gap-2">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v4a1 1 0 002 0V5zm0 8a1 1 0 10-2 0v1a1 1 0 002 0v-1z" clipRule="evenodd" /></svg>
          {error}
        </div>
      )}

      {/* 3-column workspace */}
      <div className="grid gap-5 lg:grid-cols-[240px_1.4fr_1fr]">
        {/* Left: Batch list / thumbnails */}
        <div className="panel-card p-4">
          <div className="mb-3 text-[10px] uppercase tracking-[0.22em] text-sky-300/80 font-medium">Documents in Batch</div>
          <div className="space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
            {batchDocs.map((bdoc) => (
              <button
                key={bdoc.id}
                onClick={() => window.location.reload()}
                className={`w-full rounded-xl p-3 text-left text-xs transition ${
                  bdoc.id === selectedDocId
                    ? 'bg-sky-500/12 text-white border border-sky-500/20'
                    : 'bg-slate-900/60 text-slate-400 hover:bg-white/[0.03] border border-transparent'
                }`}
              >
                <div className="font-medium">{bdoc.file_name?.slice(0, 20)}</div>
                <div className={`mt-1 ${bdoc.id === selectedDocId ? 'text-sky-300/60' : 'text-slate-600'}`}>
                  {bdoc.status}
                </div>
              </button>
            ))}
            {batchDocs.length === 0 && (
              <div className="text-xs text-slate-600 py-4 text-center">No documents in this batch</div>
            )}
          </div>
        </div>

        {/* Center: Document viewer */}
        <div className="panel-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-sky-300/80 font-medium">Document Viewer</div>
              <div className="text-base font-semibold text-white mt-0.5">{document.file_name}</div>
            </div>
            <div className="flex gap-2">
              {canCheck && !isApproved && (
                <button
                  onClick={processDocument}
                  disabled={processing}
                  className="rounded-xl bg-gradient-to-r from-sky-500 to-sky-600 px-4 py-2 text-xs font-semibold text-white transition hover:from-sky-400 hover:to-sky-500 disabled:opacity-50 shadow-sm shadow-sky-500/15"
                >
                  {processing ? 'Processing...' : 'Run AI Extraction'}
                </button>
              )}
              {isAdmin && !isApproved && (
                <button
                  onClick={reprocessDocument}
                  disabled={processing}
                  className="rounded-xl bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20 disabled:opacity-50"
                >
                  Reprocess
                </button>
              )}
            </div>
          </div>
          <div className="rounded-xl brand-border overflow-hidden bg-slate-900/90">
            <img
              src={`/storage/forms/${document.image_path}`}
              alt="Document preview"
              className="w-full object-contain max-h-[480px]"
              onError={(e) => { e.target.style.display = 'none' }}
            />
          </div>
        </div>

        {/* Right: Tabs panel */}
        <div className="panel-card p-5 flex flex-col">
          {/* Document summary mini-cards */}
          <div className="grid grid-cols-2 gap-2 mb-4">
            <div className="rounded-xl bg-slate-900/80 p-3">
              <div className="text-[10px] text-slate-500 uppercase tracking-wide">Status</div>
              <div className={`mt-1 text-sm font-semibold ${
                isApproved ? 'text-emerald-300' : document.status === 'failed' ? 'text-rose-300' : 'text-sky-300'
              }`}>
                {documentData.status}
              </div>
            </div>
            <div className="rounded-xl bg-slate-900/80 p-3">
              <div className="text-[10px] text-slate-500 uppercase tracking-wide">Confidence</div>
              <div className="mt-1 text-sm font-semibold text-white">
                {confScore !== null ? `${confScore}%` : '\u2014'}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 rounded-xl bg-slate-900/60 p-1 mb-4">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 rounded-lg py-2 text-xs font-medium transition ${
                  activeTab === tab.id
                    ? 'bg-slate-800 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto min-h-[280px]">
            {activeTab === 'fields' && (
              <div className="space-y-2.5">
                {details?.fields?.map((field) => (
                  <div key={field.field_key} className="rounded-xl brand-border bg-slate-900/80 p-3">
                    <div className="mb-1 text-[10px] uppercase tracking-[0.15em] text-slate-500">{field.label}</div>
                    <input
                      value={fieldUpdates[field.field_key] ?? field.value ?? ''}
                      onChange={(event) => setFieldUpdates({ ...fieldUpdates, [field.field_key]: event.target.value })}
                      disabled={isApproved}
                      className="w-full rounded-lg brand-border bg-slate-950/90 px-3 py-2 text-sm text-white outline-none focus:border-sky-500/40 disabled:opacity-40"
                    />
                    <div className="mt-2 flex items-center justify-between text-[10px]">
                      <span className={`font-medium ${
                        field.status === 'valid' ? 'text-emerald-300' :
                        field.status === 'invalid' ? 'text-rose-300' :
                        field.status === 'missing' ? 'text-slate-500' :
                        'text-amber-300'
                      }`}>
                        {field.status.toUpperCase()} \u00B7 {Math.round(field.confidence * 100)}%
                      </span>
                      {canCheck && !isApproved && (
                        <button
                          onClick={() => saveField(field.field_key, fieldUpdates[field.field_key] ?? field.value)}
                          disabled={saving}
                          className="rounded-lg bg-sky-500/15 px-2.5 py-1 text-sky-200 font-medium hover:bg-sky-500/25 disabled:opacity-40 transition"
                        >
                          {saving ? 'Saving...' : 'Save'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {(!details?.fields || details.fields.length === 0) && (
                  <div className="text-center py-8 text-sm text-slate-500">
                    <div className="text-slate-600 mb-1">No fields extracted</div>
                    <div className="text-xs">Click "Run AI Extraction" to process this document.</div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'raw' && (
              <div>
                <div className="rounded-xl bg-slate-900/80 p-4">
                  <pre className="max-h-[360px] overflow-auto whitespace-pre-wrap text-xs text-slate-300 font-mono leading-relaxed">
                    {details?.ocr?.map((item) => item.raw_text).join('\n\n') || 'No OCR results available.'}
                  </pre>
                </div>
                {details?.extraction_runs && details.extraction_runs.length > 0 && (
                  <div className="mt-3 space-y-1.5">
                    <div className="text-[10px] uppercase tracking-wide text-slate-500 font-medium">Extraction History</div>
                    {details.extraction_runs.map((run) => (
                      <div key={run.id} className="flex items-center gap-2 text-[10px] text-slate-500 rounded-lg bg-slate-900/60 px-3 py-2">
                        <span className={`h-1.5 w-1.5 rounded-full ${
                          run.status === 'completed' ? 'bg-emerald-400' : run.status === 'failed' ? 'bg-rose-400' : 'bg-amber-400'
                        }`} />
                        <span className="font-medium">{run.model}</span>
                        <span>v{run.prompt_version}</span>
                        <span className="text-slate-600">{run.created_at?.slice(0, 10)}</span>
                        {run.error_message && <span className="text-rose-400 ml-auto">{run.error_message}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'validation' && (
              <div className="space-y-2">
                {details?.validations?.map((validation) => (
                  <div key={validation.id} className="rounded-xl brand-border bg-slate-900/80 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-medium text-white">{validation.rule_name}</div>
                      <div className={`rounded-lg px-2.5 py-1 text-[10px] font-medium ${
                        validation.status === 'valid' ? 'bg-emerald-500/15 text-emerald-200' :
                        validation.status === 'invalid' ? 'bg-rose-500/15 text-rose-200' :
                        'bg-amber-500/15 text-amber-200'
                      }`}>
                        {validation.status}
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-400">{validation.message}</p>
                  </div>
                ))}
                {(!details?.validations || details.validations.length === 0) && (
                  <div className="text-center py-8 text-sm text-slate-500">
                    No validation results available.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom action row */}
      <div className="panel-card px-6 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            {canCheck && !isApproved && (
              <button
                onClick={approveDocument}
                disabled={processing}
                className="rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3 text-sm font-semibold text-white transition hover:from-emerald-400 hover:to-emerald-500 disabled:opacity-50 shadow-lg shadow-emerald-500/15"
              >
                {processing ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    Approving...
                  </span>
                ) : 'Approve & Save'}
              </button>
            )}
            {canCheck && !isApproved && (
              <button
                onClick={onSaveNext}
                className="rounded-xl bg-white/[0.06] px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/[0.1]"
              >
                Save & Next
              </button>
            )}
            {isApproved && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-5 py-3 text-sm font-medium text-emerald-200">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                Approved
              </div>
            )}
          </div>
          <div className="text-xs text-slate-500">
            {isApproved
              ? 'This document has been approved and added to the records.'
              : 'Review extracted fields, correct any values, and approve this document.'}
          </div>
        </div>
      </div>
    </div>
  )
}
