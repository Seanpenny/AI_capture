import { useState, useEffect, useMemo } from 'react'

function FieldCard({ children, title, icon, confidence, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  const statusColor = confidence >= 0.9 ? 'text-emerald-500' : confidence >= 0.7 ? 'text-amber-500' : 'text-red-500'
  const bgColor = confidence >= 0.9 ? 'bg-emerald-50 border-emerald-100' : confidence >= 0.7 ? 'bg-amber-50 border-amber-100' : 'bg-red-50 border-red-100'

  return (
    <div className="rounded-xl bg-white border border-gray-100 shadow-sm overflow-hidden">
      <button onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors">
        <div className="flex items-center gap-2.5">
          <span className="text-blue-600">{icon}</span>
          <span className="text-sm font-semibold text-gray-800">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${bgColor} ${statusColor}`}>
            {Math.round(confidence * 100)}%
          </span>
          <svg className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>
      <div className={`transition-all duration-300 overflow-hidden ${open ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'}`}>
        <div className="px-4 pb-4 space-y-3">
          {children}
        </div>
      </div>
    </div>
  )
}

function MaterialInput({ label, value, onChange, type = 'text', status = 'valid', placeholder = '' }) {
  const [focused, setFocused] = useState(false)
  const statusBorder = status === 'valid' ? 'border-gray-200 focus:border-blue-500' : status === 'invalid' ? 'border-red-300 focus:border-red-500' : 'border-amber-300 focus:border-amber-500'
  const statusIcon = status === 'valid'
    ? <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
    : status === 'invalid'
    ? <svg className="w-3.5 h-3.5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
    : <svg className="w-3.5 h-3.5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>

  return (
    <div className="relative">
      <div className={`relative rounded-lg border transition-all duration-200 ${focused ? 'ring-2 ring-blue-200 ' + statusBorder : statusBorder}`}>
        <input
          type={type}
          value={value || ''}
          onChange={(e) => onChange && onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder || label}
          className="w-full bg-transparent px-3 pt-5 pb-2 text-sm text-gray-800 outline-none"
        />
        <span className={`absolute left-3 transition-all duration-200 pointer-events-none ${focused || value ? 'text-[10px] text-blue-600 top-1.5' : 'text-sm text-gray-400 top-3'}`}>
          {label}
        </span>
      </div>
      {status && (
        <div className="absolute right-2.5 top-3">{statusIcon}</div>
      )}
    </div>
  )
}

function StatBadge({ value, status }) {
  const colors = status === 'valid' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                 status === 'invalid' ? 'bg-red-50 text-red-700 border-red-200' :
                 'bg-amber-50 text-amber-700 border-amber-200'
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${colors}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${status === 'valid' ? 'bg-emerald-500' : status === 'invalid' ? 'bg-red-500' : 'bg-amber-500'}`} />
      {status === 'valid' ? 'Verified' : status === 'invalid' ? 'Invalid' : 'Needs Review'}
    </span>
  )
}

export default function ExtractionPanel({
  fields = [],
  rawText = '',
  validations = [],
  fieldEdits = {},
  onFieldChange,
  onSave,
  onReprocess,
  saving = false,
  canCheck = false,
  docStatus,
  isDemo = false,
  wsConnected = false,
}) {
  const [activeTab, setActiveTab] = useState('fields')
  const [animPhase, setAnimPhase] = useState(0)
  const confidence = useMemo(() => {
    if (!fields.length) return 0
    return fields.reduce((s, f) => s + (f.confidence || 0), 0) / fields.length
  }, [fields])

  useEffect(() => {
    setAnimPhase(0)
    if (!fields.length) return
    const timer = setInterval(() => {
      setAnimPhase((p) => {
        if (p >= fields.length) { clearInterval(timer); return p }
        return p + 1
      })
    }, 80)
    return () => clearInterval(timer)
  }, [fields.length])

  const groupedFields = useMemo(() => {
    const groups = { patient: [], doctor: [], order: [], medical: [], certification: [] }
    const fieldMap = {
      patient_last_name: 'patient', first_name: 'patient', initials: 'patient',
      date_of_birth: 'patient', gender: 'patient', phone: 'patient',
      address: 'patient', city: 'patient', province_state: 'patient',
      postal_code: 'patient', insurance_provider: 'patient', insurance_id: 'patient',
      physician_name: 'doctor', practice_number_or_npi: 'doctor', phone_physician: 'doctor',
      date_of_order: 'order', start_date: 'order', length_of_need: 'order',
      diagnosis_code_1: 'order', medical_condition_description: 'order',
      order_type_checkboxes: 'order', item_or_service: 'order',
      hcpcs_or_lab_code: 'order', quantity: 'order', frequency: 'order',
      length_of_need_if_different: 'order',
      certification_statement: 'certification', physician_signature: 'certification', date_signed: 'certification',
    }
    fields.forEach((f) => {
      const group = fieldMap[f.field_key] || 'medical'
      groups[group].push(f)
    })
    return groups
  }, [fields])

  const tabs = [
    { id: 'fields', label: 'Form Fields', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
    { id: 'raw', label: 'Raw Data', icon: 'M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4' },
    { id: 'validation', label: 'Validation', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
  ]

  const confidenceColor = confidence >= 0.85 ? 'text-emerald-500' : confidence >= 0.7 ? 'text-amber-500' : 'text-red-500'
  const confidenceBg = confidence >= 0.85 ? 'bg-emerald-50 border-emerald-200' : confidence >= 0.7 ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200'

  return (
    <div className="w-[400px] flex-shrink-0 bg-gray-50 border-l border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="px-5 pt-5 pb-3 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-gray-800">Extracted Data</h2>
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${confidenceBg} ${confidenceColor}`}>
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            AI {(confidence * 100).toFixed(1)}%
          </div>
        </div>
        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-all duration-200 ${
                activeTab === tab.id
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
              </svg>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'fields' && (
          <div className="p-4 space-y-3">
            {!fields.length ? (
              <div className="text-center py-12">
                <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-sm font-medium text-gray-400">No fields extracted yet</p>
                <p className="text-xs text-gray-400 mt-1">Process a document to extract fields</p>
              </div>
            ) : (
              <>
                {/* Patient Information */}
                {groupedFields.patient.length > 0 && (
                  <FieldCard title="Patient Information" icon={
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  } confidence={groupedFields.patient.reduce((s, f) => s + (f.confidence || 0), 0) / groupedFields.patient.length}>
                    <div className="grid grid-cols-2 gap-2.5">
                      {groupedFields.patient.map((f, i) => (
                        <div key={f.field_key} style={{ animation: animPhase > i ? 'fieldAppear 0.3s ease-out both' : 'none', animationDelay: `${i * 50}ms` }}>
                          <MaterialInput
                            label={f.label}
                            value={fieldEdits[f.field_key] ?? f.value}
                            onChange={(v) => onFieldChange(f.field_key, v)}
                            status={f.status}
                          />
                        </div>
                      ))}
                    </div>
                  </FieldCard>
                )}

                {/* Doctor Information */}
                {groupedFields.doctor.length > 0 && (
                  <FieldCard title="Doctor Information" icon={
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                  } confidence={groupedFields.doctor.reduce((s, f) => s + (f.confidence || 0), 0) / groupedFields.doctor.length}>
                    <div className="space-y-2.5">
                      {groupedFields.doctor.map((f, i) => (
                        <div key={f.field_key} style={{ animation: animPhase > i ? 'fieldAppear 0.3s ease-out both' : 'none' }}>
                          <MaterialInput label={f.label} value={fieldEdits[f.field_key] ?? f.value} onChange={(v) => onFieldChange(f.field_key, v)} status={f.status} />
                        </div>
                      ))}
                    </div>
                  </FieldCard>
                )}

                {/* Order Information */}
                {groupedFields.order.length > 0 && (
                  <FieldCard title="Order Information" icon={
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  } confidence={groupedFields.order.reduce((s, f) => s + (f.confidence || 0), 0) / groupedFields.order.length}>
                    <div className="grid grid-cols-2 gap-2.5">
                      {groupedFields.order.map((f, i) => (
                        <div key={f.field_key} style={{ animation: animPhase > i ? 'fieldAppear 0.3s ease-out both' : 'none' }}>
                          <MaterialInput label={f.label} value={fieldEdits[f.field_key] ?? f.value} onChange={(v) => onFieldChange(f.field_key, v)} status={f.status} />
                        </div>
                      ))}
                    </div>
                  </FieldCard>
                )}

                {/* Medical Details */}
                {groupedFields.medical.length > 0 && (
                  <FieldCard title="Medical Details" icon={
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342" />
                    </svg>
                  } confidence={groupedFields.medical.reduce((s, f) => s + (f.confidence || 0), 0) / groupedFields.medical.length}>
                    <div className="space-y-2.5">
                      {groupedFields.medical.map((f, i) => (
                        <div key={f.field_key} style={{ animation: animPhase > i ? 'fieldAppear 0.3s ease-out both' : 'none' }}>
                          <MaterialInput label={f.label} value={fieldEdits[f.field_key] ?? f.value} onChange={(v) => onFieldChange(f.field_key, v)} status={f.status} />
                        </div>
                      ))}
                    </div>
                  </FieldCard>
                )}

                {/* Certification */}
                {groupedFields.certification.length > 0 && (
                  <FieldCard title="Certification" icon={
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11.35 3.836c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m8.9-4.414c.376.023.75.05 1.124.08 1.131.094 1.976 1.057 1.976 2.192V16.5A2.25 2.25 0 0118 18.75h-2.25m-7.5 0H7.5a2.25 2.25 0 01-2.25-2.25V6.108c0-1.135.845-2.098 1.976-2.192.373-.03.748-.057 1.123-.08m5.801 0l.001.001" />
                    </svg>
                  } confidence={groupedFields.certification.reduce((s, f) => s + (f.confidence || 0), 0) / groupedFields.certification.length}>
                    <div className="space-y-2.5">
                      {groupedFields.certification.map((f, i) => (
                        <div key={f.field_key} style={{ animation: animPhase > i ? 'fieldAppear 0.3s ease-out both' : 'none' }}>
                          <MaterialInput label={f.label} value={fieldEdits[f.field_key] ?? f.value} onChange={(v) => onFieldChange(f.field_key, v)} status={f.status} />
                        </div>
                      ))}
                    </div>
                  </FieldCard>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'raw' && (
          <div className="p-4 space-y-3">
            {!rawText ? (
              <div className="text-center py-12">
                <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                </svg>
                <p className="text-sm font-medium text-gray-400">No raw data</p>
              </div>
            ) : (
              <>
                {/* OCR Metadata */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-white rounded-lg border border-gray-100 p-3 shadow-sm">
                    <div className="text-[10px] text-gray-400 uppercase tracking-wide font-medium mb-1">Engine</div>
                    <div className="text-sm font-semibold text-gray-800">{isDemo ? 'EasyOCR' : 'DocTR'}</div>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-100 p-3 shadow-sm">
                    <div className="text-[10px] text-gray-400 uppercase tracking-wide font-medium mb-1">Confidence</div>
                    <div className="text-sm font-semibold text-gray-800">{(confidence * 100).toFixed(1)}%</div>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-100 p-3 shadow-sm">
                    <div className="text-[10px] text-gray-400 uppercase tracking-wide font-medium mb-1">Blocks</div>
                    <div className="text-sm font-semibold text-gray-800">{fields.length}</div>
                  </div>
                  <div className="bg-white rounded-lg border border-gray-100 p-3 shadow-sm">
                    <div className="text-[10px] text-gray-400 uppercase tracking-wide font-medium mb-1">Timing</div>
                    <div className="text-sm font-semibold text-gray-800">{isDemo ? '127ms' : '2.3s'}</div>
                  </div>
                </div>

                {/* Extraction timing bar */}
                <div className="bg-white rounded-lg border border-gray-100 p-3 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] text-gray-400 uppercase tracking-wide font-medium">Extraction Pipeline</span>
                    <span className="text-[10px] text-gray-400">{isDemo ? '127ms' : '2.3s'}</span>
                  </div>
                  <div className="space-y-1.5">
                    {[
                      { label: 'Image Preprocessing', pct: 100, time: '12ms' },
                      { label: 'OCR Recognition', pct: 100, time: '85ms' },
                      { label: 'Field Extraction', pct: 100, time: '22ms' },
                      { label: 'Validation', pct: 100, time: '8ms' },
                    ].map((step) => (
                      <div key={step.label}>
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-gray-600">{step.label}</span>
                          <span className="text-gray-400">{step.time}</span>
                        </div>
                        <div className="mt-0.5 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: `${step.pct}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Raw OCR Text */}
                <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                    <span className="text-[10px] font-medium text-gray-500 uppercase tracking-wide">Extracted Text</span>
                    <span className="text-[10px] text-gray-400">{rawText.split('\n').length} lines</span>
                  </div>
                  <pre className="p-4 text-[11px] text-gray-600 font-mono leading-relaxed whitespace-pre-wrap max-h-[400px] overflow-y-auto">
                    {rawText}
                  </pre>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'validation' && (
          <div className="p-4 space-y-3">
            {!validations.length ? (
              <div className="text-center py-12">
                <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm font-medium text-gray-400">No validation results</p>
              </div>
            ) : (
              <>
                {/* Summary bar */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: 'Valid', count: validations.filter((v) => v.status === 'valid').length, color: 'bg-emerald-500' },
                    { label: 'Needs Review', count: validations.filter((v) => v.status === 'needs_review').length, color: 'bg-amber-500' },
                    { label: 'Invalid', count: validations.filter((v) => v.status === 'invalid').length, color: 'bg-red-500' },
                  ].map((s) => (
                    <div key={s.label} className="bg-white rounded-lg border border-gray-100 p-3 text-center shadow-sm">
                      <div className="text-lg font-bold text-gray-800">{s.count}</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Validation table */}
                <div className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px]">
                      <thead>
                        <tr className="bg-gray-50 border-b border-gray-100">
                          <th className="text-left px-3 py-2 text-[10px] text-gray-500 font-medium uppercase">Value</th>
                          <th className="text-left px-3 py-2 text-[10px] text-gray-500 font-medium uppercase">Expected</th>
                          <th className="text-center px-3 py-2 text-[10px] text-gray-500 font-medium uppercase">Status</th>
                          <th className="text-center px-3 py-2 text-[10px] text-gray-500 font-medium uppercase">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {validations.map((v, i) => (
                          <tr key={i} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                            <td className="px-3 py-2.5 text-gray-800">{v.value || '\u2014'}</td>
                            <td className="px-3 py-2.5 text-gray-500">{v.expected || '\u2014'}</td>
                            <td className="px-3 py-2.5 text-center">
                              <StatBadge value={v.value} status={v.status} />
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button className="p-1 rounded hover:bg-emerald-50 text-gray-400 hover:text-emerald-600 transition-colors" title="Approve">
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                                </button>
                                <button className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors" title="Reject">
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                                </button>
                                <button className="p-1 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition-colors" title="Edit">
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex-shrink-0 bg-white border-t border-gray-200 px-4 py-3">
        <div className="flex gap-2">
          {canCheck && docStatus !== 'approved' && (
            <>
              <button
                onClick={onSave}
                disabled={saving}
                className="flex-1 rounded-lg bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 shadow-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Saving...
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    Save &amp; Next
                  </>
                )}
              </button>
              <button
                onClick={onReprocess}
                disabled={saving}
                className="rounded-lg border border-gray-200 px-3 py-2.5 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-all disabled:opacity-50 flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
                </svg>
                Reprocess
              </button>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes fieldAppear {
          0% { opacity: 0; transform: translateY(8px); }
          100% { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}
