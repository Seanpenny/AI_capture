import { useEffect, useState, useRef, useCallback } from 'react'
import { api } from '../api'
import MedicalForm from '../components/MedicalForm'
import ExtractionPanel from '../components/ExtractionPanel'

const PATIENTS = [
  { name: 'John A. Smith', dob: '04/15/1982', mrn: 'MRN-88472-1', gender: 'Male', physician: 'Dr. Sarah K. Johnson', dx: ['Hypertension (I10)', 'Type 2 Diabetes Mellitus (E11)'], meds: ['Lisinopril 10mg daily', 'Metformin 500mg twice daily', 'Atorvastatin 20mg daily'], notes: 'BP 128/74. Follow-up in 3 months. A1c due next visit.' },
  { name: 'Maria Garcia', dob: '09/22/1990', mrn: 'MRN-88472-2', gender: 'Female', physician: 'Dr. Michael Chen', dx: ['Asthma (J45)', 'Allergic Rhinitis (J30.9)'], meds: ['Albuterol 90mcg as needed', 'Fluticasone 50mcg daily'], notes: 'Peak flow improving. Continue current regimen.' },
  { name: 'Robert Johnson', dob: '11/03/1965', mrn: 'MRN-88472-3', gender: 'Male', physician: 'Dr. Emily Williams', dx: ['Coronary Artery Disease (I25.1)', 'Hyperlipidemia (E78.5)'], meds: ['Aspirin 81mg daily', 'Atorvastatin 40mg daily', 'Metoprolol 25mg daily'], notes: 'Chest pain resolved. Stress test scheduled.' },
  { name: 'Sarah Williams', dob: '02/14/1978', mrn: 'MRN-88472-4', gender: 'Female', physician: 'Dr. James Rodriguez', dx: ['Hypothyroidism (E03.9)', 'Vitamin D Deficiency (E55.9)'], meds: ['Levothyroxine 75mcg daily', 'Vitamin D 2000 IU daily'], notes: 'TSH levels improving. Continue monitoring.' },
  { name: 'David Brown', dob: '07/08/1955', mrn: 'MRN-88472-5', gender: 'Male', physician: 'Dr. Sarah K. Johnson', dx: ['COPD (J44.9)', 'Hypertension (I10)'], meds: ['Tiotropium 18mcg daily', 'Lisinopril 10mg daily', 'Amlodipine 5mg daily'], notes: 'Spirometry stable. Oxygen saturation 96%.' },
  { name: 'Jennifer Davis', dob: '12/25/1995', mrn: 'MRN-88472-6', gender: 'Female', physician: 'Dr. Michael Chen', dx: ['Migraine (G43.9)', 'Anxiety (F41.9)'], meds: ['Sumatriptan 50mg as needed', 'Escitalopram 10mg daily'], notes: 'Headache frequency reduced. Therapy ongoing.' },
  { name: 'James Wilson', dob: '06/30/1972', mrn: 'MRN-88472-7', gender: 'Male', physician: 'Dr. Emily Williams', dx: ['Gout (M10.9)', 'Chronic Kidney Disease (N18.3)'], meds: ['Allopurinol 300mg daily', 'Febuxostat 40mg daily'], notes: 'Uric acid levels controlled. Renal function stable.' },
  { name: 'Patricia Taylor', dob: '03/18/1988', mrn: 'MRN-88472-8', gender: 'Female', physician: 'Dr. James Rodriguez', dx: ['Rheumatoid Arthritis (M05.9)', 'Osteoporosis (M81.0)'], meds: ['Methotrexate 15mg weekly', 'Folic Acid 1mg daily', 'Alendronate 70mg weekly'], notes: 'Joint swelling decreased. DEXA scan scheduled.' },
  { name: 'Michael Anderson', dob: '08/12/1960', mrn: 'MRN-88472-9', gender: 'Male', physician: 'Dr. Sarah K. Johnson', dx: ['Benign Prostatic Hyperplasia (N40.1)', 'Hypertension (I10)'], meds: ['Tamsulosin 0.4mg daily', 'Losartan 50mg daily', 'Hydrochlorothiazide 25mg daily'], notes: 'IPSS score improving. BP 122/78.' },
  { name: 'Linda Martinez', dob: '05/20/1992', mrn: 'MRN-88472-10', gender: 'Female', physician: 'Dr. Michael Chen', dx: ['Iron Deficiency Anemia (D50.9)', 'Gastroesophageal Reflux (K21.9)'], meds: ['Ferrous Sulfate 325mg daily', 'Omeprazole 20mg daily'], notes: 'Hemoglobin rising. GERD symptoms controlled.' },
]

function buildMockFields(patient) {
  if (!patient) return []
  const p = patient
  const nameParts = p.name.split(' ')
  const lastName = nameParts[nameParts.length - 1] || ''
  const firstName = nameParts[0] || ''
  return [
    { field_key: 'patient_last_name', label: 'Patient Last Name', value: lastName, status: 'valid', confidence: 0.92 },
    { field_key: 'first_name', label: 'First Name', value: firstName, status: 'valid', confidence: 0.95 },
    { field_key: 'date_of_birth', label: 'Date of Birth', value: p.dob, status: 'valid', confidence: 0.94 },
    { field_key: 'gender', label: 'Gender', value: p.gender, status: 'valid', confidence: 0.98 },
    { field_key: 'phone', label: 'Phone', value: '(555) 2' + String(p.mrn.slice(-4)) +'-'+ String(Math.floor(1000 + Math.random() * 9000)), status: 'valid', confidence: 0.78 },
    { field_key: 'address', label: 'Address', value: Math.floor(100 + Math.random() * 9000) + ' Medical Center Blvd', status: 'valid', confidence: 0.72 },
    { field_key: 'city', label: 'City', value: ['Springfield', 'Riverside', 'Fairview', 'Lakewood', 'Maplewood'][Math.floor(Math.random() * 5)], status: 'valid', confidence: 0.85 },
    { field_key: 'insurance_provider', label: 'Insurance Provider', value: ['Blue Cross', 'Aetna', 'Cigna', 'United Health', 'Medicare'][Math.floor(Math.random() * 5)], status: 'valid', confidence: 0.81 },
    { field_key: 'insurance_id', label: 'Insurance ID', value: 'INS-' + String(Math.floor(100000 + Math.random() * 900000)), status: 'valid', confidence: 0.76 },
    { field_key: 'physician_name', label: 'Physician Name', value: p.physician, status: 'valid', confidence: 0.93 },
    { field_key: 'phone_physician', label: 'Physician Phone', value: '(555) 3' + String(Math.floor(100 + Math.random() * 900)) +'-'+ String(Math.floor(1000 + Math.random() * 9000)), status: 'valid', confidence: 0.74 },
    { field_key: 'diagnosis_code_1', label: 'Diagnosis Code', value: p.dx[0]?.match(/\(([^)]+)\)/)?.[1] || '', status: 'valid', confidence: 0.88 },
    { field_key: 'medical_condition_description', label: 'Medical Condition', value: p.dx[0]?.split(' (')[0] || '', status: 'valid', confidence: 0.9 },
    { field_key: 'date_of_order', label: 'Date of Order', value: new Date().toLocaleDateString('en-US'), status: 'valid', confidence: 0.82 },
    { field_key: 'quantity', label: 'Quantity', value: '1', status: 'valid', confidence: 0.95 },
    { field_key: 'frequency', label: 'Frequency', value: 'Daily', status: 'valid', confidence: 0.87 },
  ]
}

function buildRawText(patient) {
  if (!patient) return 'No OCR data available.'
  const p = patient
  return [
    'MEDICAL ASSESSMENT FORM',
    '================================',
    '',
    'PATIENT INFORMATION',
    'Patient Last Name: ' + p.name.split(' ').slice(-1)[0],
    'First Name: ' + p.name.split(' ')[0],
    (p.name.split(' ').length > 2 ? 'Middle Initial: ' + p.name.split(' ')[1][0] + '.' : ''),
    'Date of Birth: ' + p.dob,
    'Gender: ' + p.gender,
    '',
    'CONTACT INFORMATION',
    'Phone: (555) 2' + p.mrn.slice(-4) + '-' + String(Math.floor(1000 + Math.random() * 9000)),
    'Address: ' + Math.floor(100 + Math.random() * 9000) + ' Medical Center Blvd',
    'City: ' + ['Springfield', 'Riverside', 'Fairview', 'Lakewood', 'Maplewood'][Math.floor(Math.random() * 5)],
    'Province/State: California',
    'Postal Code: 9' + String(Math.floor(1000 + Math.random() * 9000)),
    '',
    'INSURANCE',
    'Insurance Provider: ' + ['Blue Cross', 'Aetna', 'Cigna', 'United Health', 'Medicare'][Math.floor(Math.random() * 5)],
    'Insurance ID: INS-' + String(Math.floor(100000 + Math.random() * 900000)),
    '',
    'PHYSICIAN',
    'Physician Name: ' + p.physician,
    'Practice Number: NPI-' + String(Math.floor(1000000 + Math.random() * 9000000)),
    'Physician Phone: (555) 3' + String(Math.floor(100 + Math.random() * 900)) + '-' + String(Math.floor(1000 + Math.random() * 9000)),
    '',
    'CLINICAL INFORMATION',
    'Date of Order: ' + new Date().toLocaleDateString('en-US'),
    'Diagnosis Code: ' + (p.dx[0]?.match(/\(([^)]+)\)/)?.[1] || ''),
    'Medical Condition: ' + (p.dx[0]?.split(' (')[0] || ''),
    p.dx[1] ? 'Secondary Diagnosis: ' + p.dx[1] : '',
    '',
    'ORDER DETAILS',
    'Item/Service: Medical Consultation',
    'Quantity: 1',
    'Frequency: Daily',
    'Length of Need: 3 months',
    '',
    'MEDICATIONS',
    ...p.meds.map((m, i) => (i + 1) + '. ' + m),
    '',
    'PHYSICIAN SIGNATURE',
    'Signature: ' + p.physician,
    'Date Signed: ' + new Date().toLocaleDateString('en-US'),
    '',
    'Notes: ' + p.notes,
  ].filter(Boolean).join('\n')
}

function buildMockValidations(patient) {
  if (!patient) return []
  const fields = buildMockFields(patient)
  return fields.slice(0, 8).map((f) => ({
    rule_name: f.field_key + '_check',
    status: f.status,
    message: f.status === 'valid' ? 'Field format accepted' : 'Field requires review',
  }))
}

const DEMO_DOCUMENTS = Array.from({ length: 100 }, (_, i) => {
  const p = PATIENTS[i % PATIENTS.length]
  return {
    id: i + 1,
    file_name: `Medical_Form_${String(i + 1).padStart(3, '0')}.pdf`,
    pages: 4,
    status: i < 10 ? 'processed' : i < 25 ? 'needs_review' : i < 40 ? 'processing' : 'queued',
    confidence: 75 + Math.floor(Math.random() * 20),
    uploaded: new Date(Date.now() - Math.random() * 86400000 * 7).toISOString(),
    image_path: null,
    patient: p,
  }
})

export default function Dashboard({ metrics, queue: externalQueue, onRefresh, onOpenDocument, userRole, currentDocument, onSaveNext, isAdmin, token }) {
  const [documents, setDocuments] = useState(DEMO_DOCUMENTS)
  const [selectedIdx, setSelectedIdx] = useState(currentDocument?.id ? currentDocument.id - 1 : 0)
  const [zoom, setZoom] = useState(100)
  const [rotate, setRotate] = useState(0)
  const [activePage, setActivePage] = useState(1)
  const [details, setDetails] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [fieldEdits, setFieldEdits] = useState({})
  const [splitPos, setSplitPos] = useState(55)
  const dragging = useRef(false)

  const doc = documents[selectedIdx] || documents[0]
  const canCheck = ['admin', 'supervisor', 'checker'].includes(userRole)

  const onMouseDown = useCallback(() => { dragging.current = true }, [])
  const onMouseMove = useCallback((e) => {
    if (!dragging.current) return
    const container = e.currentTarget
    const rect = container.getBoundingClientRect()
    let pct = ((e.clientX - rect.left) / rect.width) * 100
    if (pct < 30) pct = 30
    if (pct > 80) pct = 80
    setSplitPos(pct)
  }, [])
  const onMouseUp = useCallback(() => { dragging.current = false }, [])

  useEffect(() => {
    if (doc?.id) {
      fetchDetails(doc.id)
    }
  }, [doc?.id])

  useEffect(() => {
    const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws/queue'
    let ws
    let reconnectTimer

    function connect() {
      ws = new WebSocket(wsUrl)
      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data)
          if (msg.type === 'status') {
            setDocuments((prev) =>
              prev.map((d) =>
                d.id === msg.document_id
                  ? { ...d, status: msg.status, confidence: msg.confidence ? Math.round(msg.confidence * 100) : d.confidence }
                  : d
              )
            )
          }
        } catch {}
      }
      ws.onclose = () => {
        reconnectTimer = setTimeout(connect, 3000)
      }
    }

    connect()
    return () => {
      clearTimeout(reconnectTimer)
      if (ws) ws.close()
    }
  }, [])

  async function fetchDetails(id) {
    if (token === 'demo_token') {
      setDetails(null)
      return
    }
    try {
      const data = await api.getDocument(id)
      setDetails(data)
      setError('')
    } catch {
      setDetails(null)
    }
  }

  function handlePrevDoc() {
    setSelectedIdx(Math.max(0, selectedIdx - 1))
    setActivePage(1)
    setRotate(0)
  }

  function handleNextDoc() {
    setSelectedIdx(Math.min(documents.length - 1, selectedIdx + 1))
    setActivePage(1)
    setRotate(0)
  }

  const documentData = details?.document || doc || {}
  const confScore = documentData.confidence_score ? Math.round(documentData.confidence_score * 100) : doc?.confidence || null

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-5 py-2.5 bg-white border-b border-gray-200/80 dashboard-toolbar">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button onClick={handlePrevDoc} disabled={selectedIdx === 0} className="workspace-btn-ghost disabled:opacity-30">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
            </button>
            <span className="text-sm font-medium text-slate-700 min-w-[100px] text-center">
              Document {selectedIdx + 1} of {documents.length}
            </span>
            <button onClick={handleNextDoc} disabled={selectedIdx === documents.length - 1} className="workspace-btn-ghost disabled:opacity-30">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          <span className="text-xs text-slate-400">|</span>
          <span className="text-xs text-slate-500 truncate max-w-[200px]">{doc?.file_name || 'No document'}</span>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => setZoom(Math.max(25, zoom - 10))} className="workspace-btn-ghost" title="Zoom out">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" /></svg>
          </button>
          <span className="text-xs font-medium text-slate-600 w-10 text-center">{zoom}%</span>
          <button onClick={() => setZoom(Math.min(400, zoom + 10))} className="workspace-btn-ghost" title="Zoom in">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
          </button>
          <span className="text-xs text-slate-300">|</span>
          <button onClick={() => setZoom(100)} className="workspace-btn-ghost" title="Fit to page">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
          </button>
          <button onClick={() => setRotate((r) => r + 90)} className="workspace-btn-ghost" title="Rotate">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          </button>
          <span className="text-xs text-slate-300">|</span>
          <button onClick={() => window.print()} className="workspace-btn-ghost" title="Print">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5zm-3 0h.008v.008H15V10.5z" /></svg>
          </button>
          <button onClick={() => { const a = document.createElement('a'); a.href = '#'; a.download = doc?.file_name || 'document.pdf'; a.click() }} className="workspace-btn-ghost" title="Download">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
          </button>
          <button onClick={onRefresh} className="workspace-btn-ghost" title="Refresh">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" /></svg>
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-5 mt-2 rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-xs text-red-600">{error}</div>
      )}

      {/* Main workspace */}
      <div className="flex-1 flex overflow-hidden select-none dashboard-main" onMouseMove={onMouseMove} onMouseUp={onMouseUp}>
        {/* Thumbnail strip */}
        <div className="w-[180px] flex-shrink-0 bg-white border-r border-gray-200 overflow-y-auto p-3 space-y-2 thumbnail-strip">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-medium mb-2">Pages</div>
          {Array.from({ length: doc?.pages || 4 }, (_, i) => (
            <button
              key={i}
              onClick={() => setActivePage(i + 1)}
              className={`w-full rounded-lg border p-2 text-center transition-all duration-150 ${
                activePage === i + 1
                  ? 'border-blue-400 bg-blue-50/50 shadow-sm'
                  : 'border-gray-100 hover:border-gray-200 bg-slate-50'
              }`}
            >
              <div className="h-20 rounded bg-white border border-gray-100 flex items-center justify-center mb-1.5">
                <svg className="w-6 h-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg>
              </div>
              <div className="text-[10px] text-slate-500 font-medium">Page {i + 1}</div>
            </button>
          ))}
        </div>

        {/* Document viewer */}
        <div className="bg-slate-100 flex items-start justify-center overflow-auto p-6 dashboard-viewer" style={{ width: `${splitPos}%` }}>
          <div
            className="bg-white shadow-xl border border-gray-200 transition-all duration-200 flex-shrink-0 origin-top"
            style={{
              transform: `scale(${zoom / 100}) rotate(${rotate}deg)`,
              transformOrigin: 'top center',
            }}
          >
            <MedicalForm
              patient={doc?.patient}
              page={activePage}
              totalPages={doc?.pages || 4}
              docIndex={selectedIdx}
            />
          </div>
        </div>

        {/* Draggable divider */}
        <div
          className="w-[5px] cursor-col-resize bg-transparent hover:bg-blue-400 active:bg-blue-500 transition-colors flex-shrink-0 relative group dashboard-divider"
          onMouseDown={onMouseDown}
        >
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] rounded-full bg-gray-300 group-hover:bg-blue-400 group-active:bg-blue-500 transition-colors" />
        </div>

        {/* Extraction Panel */}
        <div style={{ width: `${100 - splitPos}%` }} className="flex-shrink-0 flex flex-col min-w-0 overflow-hidden dashboard-panel">
        <ExtractionPanel
          fields={details?.fields?.length ? details.fields : buildMockFields(doc?.patient)}
          rawText={details?.ocr?.map((item) => item.raw_text).join('\n\n') || buildRawText(doc?.patient)}
          validations={details?.validations?.length ? details.validations : buildMockValidations(doc?.patient)}
          fieldEdits={fieldEdits}
          onFieldChange={(key, value) => setFieldEdits((prev) => ({ ...prev, [key]: value }))}
          onSave={async () => {
            if (saving) return
            setSaving(true)
            setError('')
            try {
              if (token !== 'demo_token') {
                for (const [key, value] of Object.entries(fieldEdits)) {
                  await api.updateField(doc.id, key, value)
                }
                await api.approveDocument(doc.id)
              }
              setDocuments((prev) => prev.map((d) => d.id === doc.id ? { ...d, status: 'approved', confidence: 100 } : d))
              setFieldEdits({})
              const nextIdx = selectedIdx + 1 < documents.length ? selectedIdx + 1 : selectedIdx
              setSelectedIdx(nextIdx)
              setActivePage(1)
              setRotate(0)
              fetchDetails(documents[nextIdx]?.id)
            } catch (e) {
              setError(e.message || 'Save failed')
            } finally {
              setSaving(false)
            }
          }}
          onReprocess={async () => {
            setSaving(true)
            setError('')
            try {
              if (token !== 'demo_token') {
                await api.reprocessDocument(doc.id)
              }
              setDocuments((prev) => prev.map((d) => d.id === doc.id ? { ...d, status: 'queued', confidence: 0 } : d))
              setFieldEdits({})
              setDetails(null)
            } catch (e) {
              setError(e.message || 'Reprocess failed')
            } finally {
              setSaving(false)
            }
          }}
          saving={saving}
          canCheck={canCheck}
          docStatus={doc?.status}
          isDemo={token === 'demo_token'}
        />
        </div>
      </div>

      {/* Processing queue */}
      <div className="h-[120px] flex-shrink-0 bg-white border-t border-gray-200 overflow-y-auto dashboard-queue">
        <div className="flex items-center justify-between px-5 py-2 border-b border-gray-100">
          <div className="text-xs font-medium text-slate-600">Processing Queue</div>
          <div className="flex items-center gap-3 text-[10px] text-slate-400">
            <span>{documents.filter((d) => d.status === 'processing').length} processing</span>
            <span>{documents.filter((d) => d.status === 'queued').length} queued</span>
          </div>
        </div>
        <div className="flex gap-2 px-3 py-2 overflow-x-auto">
          {documents.slice(0, 20).map((d) => (
            <button
              key={d.id}
              onClick={() => { setSelectedIdx(d.id - 1); setActivePage(1); setRotate(0) }}
              className={`flex-shrink-0 w-[140px] rounded-lg border p-2 text-left transition ${
                d.id === doc?.id ? 'border-blue-400 bg-blue-50/50' : 'border-gray-100 hover:border-gray-200 bg-slate-50'
              }`}
            >
              <div className="text-[10px] font-medium text-slate-700 truncate">{d.file_name}</div>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                  d.status === 'processed' ? 'bg-emerald-50 text-emerald-600' :
                  d.status === 'needs_review' ? 'bg-amber-50 text-amber-600' :
                  d.status === 'processing' ? 'bg-blue-50 text-blue-600' :
                  'bg-slate-100 text-slate-500'
                }`}>{d.status}</span>
                <span className="text-[9px] text-slate-400">{d.confidence}%</span>
              </div>
              {(d.status === 'processing' || d.status === 'queued') && (
                <div className="mt-1.5 h-1 rounded-full bg-slate-200 overflow-hidden">
                  <div className={`h-full rounded-full transition-all duration-1000 ${
                    d.status === 'processing' ? 'bg-blue-500' : 'bg-slate-300'
                  }`} style={{ width: d.status === 'processing' ? `${Math.random() * 60 + 20}%` : '0%' }} />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
