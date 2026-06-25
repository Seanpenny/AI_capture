import { useMemo } from 'react'

const URGENCY = ['Routine', 'Urgent', 'STAT', 'Priority']
const SPECIMEN = ['Blood', 'Serum', 'Plasma', 'Urine', 'CSF', 'Tissue', 'Swab', 'Stool']
const TESTS = [
  'Full Blood Count', 'Lipid Profile', 'Liver Function Test', 'Renal Function Test',
  'Thyroid Function Test', 'HbA1c', 'Blood Glucose', 'Coagulation Profile',
  'Cardiac Enzymes', 'C-Reactive Protein', 'Vitamin D Level', 'Iron Studies',
  'Hormone Panel', 'Tumor Markers', 'Infectious Disease Screen', 'Urinalysis',
  'Microbiology Culture', 'Drug Level Monitoring', 'Allergy Panel', 'Autoimmune Screen',
]

function generateMockData(patient, docIndex) {
  const seed = docIndex || 0
  const rng = (min, max) => Math.floor(((seed * 9301 + 49297) % 233280 + min * (max - min + 1)) / 233280 + min)
  const pick = (arr) => arr[((seed * 7 + arr.indexOf(arr[seed % arr.length])) * 13) % arr.length]
  const nameParts = patient.name.split(' ')
  const surname = nameParts[nameParts.length - 1] || ''
  const first = nameParts[0] || ''
  const middle = nameParts.length > 2 ? nameParts[1] : ''
  return {
    surname, first, middle,
    dob: patient.dob,
    gender: patient.gender,
    address: `${100 + (seed % 900)} Medical Center Blvd`,
    city: pick(['Springfield', 'Riverside', 'Fairview', 'Lakewood', 'Maplewood', 'Brookside', 'Hillcrest', 'Oakridge']),
    province: pick(['Gauteng', 'Western Cape', 'KwaZulu-Natal', 'Eastern Cape', 'Free State', 'Limpopo', 'North West']),
    postalCode: `${seed % 9 + 1}${String(1000 + (seed * 7) % 9000)}`,
    phone: `(011) ${String(200 + (seed * 13) % 800)}-${String(1000 + (seed * 31) % 9000)}`,
    medicalAid: pick(['Discovery Health', 'Medihelp', 'Bonitas', 'Momentum Health', 'Fedhealth', 'GEMS']),
    medicalAidNo: `MA-${String(100000 + (seed * 17) % 900000)}`,
    patientId: `PID-${String(10000 + (seed * 23) % 90000)}`,
    doctor: patient.physician,
    practiceNo: `PR${String(10000 + (seed * 11) % 90000)}`,
    npi: `${String(1000000 + (seed * 37) % 9000000)}`,
    clinic: pick(['Sunninghill Medical Centre', 'Vincent Pallotti Hospital', 'Life Fourways Hospital', 'Netcare Milpark', 'Mediclinic Morningside']),
    practiceAddress: `${200 + (seed * 3) % 800} Oxford Rd, Johannesburg`,
    practicePhone: `(011) ${String(300 + (seed * 19) % 700)}-${String(1000 + (seed * 41) % 9000)}`,
    practiceFax: `(011) ${String(400 + (seed * 23) % 600)}-${String(1000 + (seed * 53) % 9000)}`,
    doctorEmail: `${first.toLowerCase()}.${surname.toLowerCase().replace(/\s/g, '')}@practice.co.za`,
    diagnosisCode: patient.dx[0]?.match(/\(([^)]+)\)/)?.[1] || '',
    diagnosisDesc: patient.dx[0]?.split(' (')[0] || '',
    secondaryDx: patient.dx[1] || '',
    tests: [pick(TESTS), pick(TESTS.reverse()), pick(TESTS.slice(5))].filter((v, i, a) => a.indexOf(v) === i).slice(0, 3),
    testCodes: tests => tests.map((_, i) => `LAB-${String(1000 + (seed * (i + 1) * 7) % 9000)}`),
    urgency: pick(URGENCY),
    specimen: pick(SPECIMEN),
    collectionDate: new Date(Date.now() + (seed % 7) * 86400000).toLocaleDateString('en-ZA'),
    notes: patient.notes,
    medications: patient.meds,
    certificationText: 'I hereby certify that the above information is true and correct and that the services ordered are medically necessary for the diagnosis and treatment of the above-named patient.',
  }
}

function SectionHeader({ label }) {
  return (
    <div className="bg-gray-100 border-b border-gray-300 px-4 py-1.5">
      <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">{label}</span>
    </div>
  )
}

function FormLine({ label, value, width = 'w-48', className = '' }) {
  return (
    <div className={`flex items-center ${className}`}>
      <span className="text-xs text-gray-600 w-32 flex-shrink-0 font-medium">{label}</span>
      <div className="flex-1 border-b border-gray-300 pb-0.5">
        <span className="text-xs text-gray-900">{value || '\u00A0'}</span>
      </div>
    </div>
  )
}

function CheckboxGroup({ items, cols = 2 }) {
  return (
    <div className={`grid ${cols === 2 ? 'grid-cols-2' : 'grid-cols-1'} gap-x-4 gap-y-1`}>
      {items.map((item, i) => (
        <label key={i} className="flex items-center gap-2 cursor-pointer">
          <div className="w-3.5 h-3.5 border border-gray-500 rounded-sm flex items-center justify-center flex-shrink-0">
            {item.checked && <div className="w-2 h-0.5 bg-gray-700 rotate-45 -translate-y-0.5" />}
          </div>
          <span className="text-xs text-gray-700">{item.label}</span>
        </label>
      ))}
    </div>
  )
}

export default function MedicalForm({ patient, page = 1, totalPages = 4, docIndex = 0 }) {
  const data = useMemo(() => generateMockData(patient || {
    name: 'John A. Smith', dob: '04/15/1982', gender: 'Male',
    physician: 'Dr. Sarah K. Johnson',
    dx: ['Hypertension (I10)'], meds: ['Lisinopril 10mg daily'],
    notes: 'Patient reports good adherence.',
  }, docIndex), [patient, docIndex])

  const testCodes = useMemo(() => data.testCodes(data.tests), [data.tests])

  return (
    <div className="bg-white text-gray-900" style={{ fontFamily: "'Courier New', 'Lucida Console', monospace", fontSize: '11px', lineHeight: '1.4' }}>
      {/* Letter-size page */}
      <div className="mx-auto" style={{ width: '756px', minHeight: '972px', padding: '36px 40px' }}>
        {/* Header */}
        <div className="flex items-start justify-between mb-4 pb-3 border-b-2 border-gray-300">
          <div className="flex items-start gap-3">
            <div className="w-16 h-16 flex-shrink-0">
              <img src="/ampath-logo.png" alt="AMPATH" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight text-gray-800">AMPATH MEDICAL CENTRE</div>
              <div className="text-[9px] text-gray-500 leading-tight">Pathology &amp; Diagnostic Services</div>
              <div className="text-[9px] text-gray-500 leading-tight">Laboratory Reference Number: LRS-{String(docIndex * 13 % 100000).padStart(5, '0')}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-gray-800 leading-tight">PHYSICIAN'S ORDER /</div>
            <div className="text-xs font-bold text-gray-800 leading-tight">MEDICAL NECESSITY FORM</div>
            <div className="text-[9px] text-gray-500 mt-1">Page {page} of {totalPages}</div>
          </div>
        </div>

        {/* SECTION A */}
        <div className="mb-3 border border-gray-300 rounded-sm overflow-hidden">
          <SectionHeader label="SECTION A \u2014 PATIENT INFORMATION" />
          <div className="p-3 space-y-2">
            <div className="grid grid-cols-2 gap-x-4">
              <FormLine label="Surname:" value={data.surname} />
              <FormLine label="Patient ID:" value={data.patientId} />
            </div>
            <div className="grid grid-cols-2 gap-x-4">
              <FormLine label="First Name(s):" value={`${data.first} ${data.middle}`.trim()} />
              <FormLine label="Date of Birth:" value={data.dob} />
            </div>
            <div className="grid grid-cols-2 gap-x-4">
              <div className="flex items-center">
                <span className="text-xs text-gray-600 w-32 flex-shrink-0 font-medium">Gender:</span>
                <div className="flex-1 flex gap-6">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${data.gender === 'Male' ? 'border-gray-700' : 'border-gray-400'}`}>
                      {data.gender === 'Male' && <div className="w-2 h-2 rounded-full bg-gray-700" />}
                    </div>
                    <span className="text-xs text-gray-700">Male</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${data.gender === 'Female' ? 'border-gray-700' : 'border-gray-400'}`}>
                      {data.gender === 'Female' && <div className="w-2 h-2 rounded-full bg-gray-700" />}
                    </div>
                    <span className="text-xs text-gray-700">Female</span>
                  </label>
                </div>
              </div>
              <FormLine label="Phone:" value={data.phone} />
            </div>
            <FormLine label="Address:" value={data.address} />
            <div className="grid grid-cols-3 gap-x-4">
              <FormLine label="City:" value={data.city} />
              <FormLine label="Province:" value={data.province} />
              <FormLine label="Postal Code:" value={data.postalCode} />
            </div>
            <div className="grid grid-cols-2 gap-x-4">
              <FormLine label="Medical Aid:" value={data.medicalAid} />
              <FormLine label="Medical Aid No:" value={data.medicalAidNo} />
            </div>
          </div>
        </div>

        {/* SECTION B */}
        <div className="mb-3 border border-gray-300 rounded-sm overflow-hidden">
          <SectionHeader label="SECTION B \u2014 PHYSICIAN INFORMATION" />
          <div className="p-3 space-y-2">
            <div className="grid grid-cols-2 gap-x-4">
              <FormLine label="Doctor Name:" value={data.doctor} />
              <FormLine label="Practice No:" value={data.practiceNo} />
            </div>
            <div className="grid grid-cols-2 gap-x-4">
              <FormLine label="NPI Number:" value={data.npi} />
              <FormLine label="Telephone:" value={data.practicePhone} />
            </div>
            <FormLine label="Clinic / Hospital:" value={data.clinic} />
            <FormLine label="Practice Address:" value={data.practiceAddress} />
            <div className="grid grid-cols-3 gap-x-4">
              <FormLine label="Fax:" value={data.practiceFax} />
              <FormLine label="Email:" value={data.doctorEmail} />
              <div />
            </div>
          </div>
        </div>

        {/* SECTION C */}
        <div className="mb-3 border border-gray-300 rounded-sm overflow-hidden">
          <SectionHeader label="SECTION C \u2014 ORDER INFORMATION" />
          <div className="p-3 space-y-2">
            <div className="grid grid-cols-2 gap-x-4">
              <FormLine label="Diagnosis Code:" value={data.diagnosisCode} />
              <FormLine label="Requested Date:" value={data.collectionDate} />
            </div>
            <FormLine label="Diagnosis Description:" value={data.diagnosisDesc} />
            {data.secondaryDx && <FormLine label="Secondary Diagnosis:" value={data.secondaryDx} />}

            <div className="mt-2">
              <span className="text-xs text-gray-600 font-medium block mb-1">Requested Laboratory Investigations:</span>
              <div className="border border-gray-300 rounded-sm">
                <div className="grid grid-cols-[1fr_60px_80px] gap-0 border-b border-gray-300 bg-gray-50 px-2 py-1 text-[9px] font-bold text-gray-600 uppercase">
                  <span>Test Name</span>
                  <span>Code</span>
                  <span className="text-center">Urgency</span>
                </div>
                {data.tests.map((test, i) => (
                  <div key={i} className="grid grid-cols-[1fr_60px_80px] gap-0 border-b border-gray-100 px-2 py-1.5 text-xs text-gray-800">
                    <span>
                      <span className="inline-block w-3 h-3 border border-gray-400 rounded-sm mr-2 align-middle" />
                      {test}
                    </span>
                    <span className="text-gray-500">{testCodes[i]}</span>
                    <span className="text-center text-[10px]">{data.urgency}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-x-4 mt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-600 font-medium">Urgency:</span>
                <div className="flex gap-1.5">
                  {URGENCY.map((u) => (
                    <label key={u} className="flex items-center gap-1 cursor-pointer">
                      <div className={`w-3 h-3 rounded-full border flex items-center justify-center ${data.urgency === u ? 'border-gray-700' : 'border-gray-400'}`}>
                        {data.urgency === u && <div className="w-1.5 h-1.5 rounded-full bg-gray-700" />}
                      </div>
                      <span className="text-[10px] text-gray-600">{u}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-600 font-medium">Specimen:</span>
                <span className="text-xs text-gray-800 border-b border-gray-300 px-2">{data.specimen}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-600 font-medium">Collection:</span>
                <span className="text-xs text-gray-800 border-b border-gray-300 px-2">{data.collectionDate}</span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION D */}
        <div className="mb-3 border border-gray-300 rounded-sm overflow-hidden">
          <SectionHeader label="SECTION D \u2014 MEDICAL DETAILS" />
          <div className="p-3 space-y-3">
            <div>
              <span className="text-xs text-gray-600 font-medium block mb-1">Clinical Notes:</span>
              <div className="border border-gray-300 rounded-sm p-2 min-h-[48px]">
                <span className="text-xs text-gray-800">{data.notes}</span>
              </div>
            </div>
            <div>
              <span className="text-xs text-gray-600 font-medium block mb-1">Symptoms / Clinical Indicators:</span>
              <div className="border border-gray-300 rounded-sm p-2 min-h-[36px]">
                <span className="text-xs text-gray-800">Patient presents with {data.diagnosisDesc.toLowerCase()}. {data.notes.split('.')[0] || ''}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-gray-600 font-medium block mb-1">Current Medications:</span>
                <div className="border border-gray-300 rounded-sm p-2 min-h-[48px]">
                  {data.medications.map((m, i) => (
                    <div key={i} className="text-xs text-gray-800 flex items-center gap-1">
                      <span className="w-3 text-gray-400">{i + 1}.</span>
                      <span>{m}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-xs text-gray-600 font-medium block mb-1">Medical Motivation:</span>
                <div className="border border-gray-300 rounded-sm p-2 min-h-[48px]">
                  <span className="text-xs text-gray-800">The requested investigations are medically necessary for diagnosis and management of {data.diagnosisDesc.toLowerCase()}. Results will guide treatment decisions and monitor therapeutic response.</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION E */}
        <div className="border border-gray-300 rounded-sm overflow-hidden">
          <SectionHeader label="SECTION E \u2014 PHYSICIAN CERTIFICATION" />
          <div className="p-3 space-y-3">
            <div className="bg-gray-50 border border-gray-200 rounded-sm p-2.5">
              <p className="text-[10px] text-gray-600 italic leading-relaxed">{data.certificationText}</p>
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2">
              <FormLine label="Physician Signature:" value="______________________________" width="flex-1" />
              <FormLine label="Date:" value={data.collectionDate} width="flex-1" />
            </div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-2">
              <FormLine label="Printed Name:" value={data.doctor} width="flex-1" />
              <div className="flex items-center">
                <span className="text-xs text-gray-600 w-24 flex-shrink-0 font-medium">Practice Stamp:</span>
                <div className="flex-1 border border-gray-300 rounded-sm h-10 flex items-center justify-center">
                  <span className="text-[9px] text-gray-400 italic">(Stamp)</span>
                </div>
              </div>
            </div>
            <div className="border-t border-gray-200 pt-2 flex items-center justify-between text-[9px] text-gray-400">
              <span>Form Version: F-MN-2026-01</span>
              <span>AMPATH Medical Centre \u2022 Laboratory Services</span>
              <span>Page {page} of {totalPages}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
