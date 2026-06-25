import { useState } from 'react'

// ─── Scene 2: Fast & Intelligent Capture ───

const FEATURES_S2 = [
  {
    title: 'Rapid Data Extraction',
    desc: 'Extract structured data in seconds, not minutes.',
    icon: (
      <svg className="w-7 h-7 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    title: 'High Accuracy',
    desc: 'Advanced AI ensures high accuracy and reliability.',
    icon: (
      <svg className="w-7 h-7 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 12l2 2 4-4" />
        <circle cx="12" cy="12" r="9" />
      </svg>
    ),
  },
  {
    title: 'Seamless Integration',
    desc: 'Integrates effortlessly with existing workflows.',
    icon: (
      <svg className="w-7 h-7 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="8" height="8" rx="2" />
        <rect x="14" y="2" width="8" height="8" rx="2" />
        <rect x="2" y="14" width="8" height="8" rx="2" />
        <rect x="14" y="14" width="8" height="8" rx="2" />
        <path d="M10 6h4M6 10v4M18 10v4M10 18h4" />
      </svg>
    ),
  },
]

function AnimatedArrows() {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg
          key={i}
          className="absolute w-5 h-5 text-sky-400/60"
          style={{ animation: `arrowFloat 2.2s ${i * 0.35}s infinite ease-in-out`, left: 'calc(50% - 10px)' }}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
        </svg>
      ))}
      <style>{`@keyframes arrowFloat { 0% { opacity:0; transform: translateX(-80px); } 20% { opacity:1; } 80% { opacity:1; } 100% { opacity:0; transform: translateX(80px); } }`}</style>
    </div>
  )
}

function MedicalFormSVG() {
  return (
    <div className="relative w-full max-w-[200px]">
      <svg viewBox="0 0 180 240" fill="none" className="w-full drop-shadow-2xl">
        <rect x="2" y="2" width="176" height="236" rx="12" fill="url(#formGrad)" stroke="rgba(56,189,248,0.15)" strokeWidth="1.5" />
        <rect x="16" y="16" width="148" height="10" rx="3" fill="rgba(56,189,248,0.2)" />
        <rect x="16" y="36" width="100" height="6" rx="3" fill="rgba(148,163,184,0.15)" />
        <rect x="16" y="52" width="148" height="6" rx="3" fill="rgba(148,163,184,0.12)" />
        <rect x="16" y="68" width="80" height="6" rx="3" fill="rgba(148,163,184,0.12)" />
        <rect x="16" y="90" width="148" height="1" rx="0.5" fill="rgba(148,163,184,0.08)" />
        <rect x="16" y="104" width="120" height="6" rx="3" fill="rgba(56,189,248,0.12)" />
        <rect x="16" y="120" width="148" height="6" rx="3" fill="rgba(148,163,184,0.12)" />
        <rect x="16" y="136" width="60" height="6" rx="3" fill="rgba(148,163,184,0.12)" />
        <rect x="16" y="158" width="148" height="1" rx="0.5" fill="rgba(148,163,184,0.08)" />
        <rect x="16" y="172" width="100" height="6" rx="3" fill="rgba(56,189,248,0.15)" />
        <rect x="16" y="188" width="148" height="6" rx="3" fill="rgba(148,163,184,0.12)" />
        <rect x="16" y="204" width="80" height="6" rx="3" fill="rgba(148,163,184,0.12)" />
        <rect x="120" y="16" width="44" height="10" rx="3" fill="rgba(56,189,248,0.08)" />
        <defs><linearGradient id="formGrad" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#0f1a3e" /><stop offset="1" stopColor="#081028" /></linearGradient></defs>
      </svg>
    </div>
  )
}

function AIChipSVG() {
  return (
    <div className="relative flex items-center justify-center">
      <div className="absolute inset-0 rounded-full bg-sky-500/10 blur-3xl animate-pulse-slow" />
      <div className="relative w-28 h-28 rounded-2xl bg-gradient-to-br from-sky-500/20 to-sky-600/10 border border-sky-500/30 flex items-center justify-center shadow-2xl shadow-sky-500/20 animate-glow-pulse">
        <div className="absolute inset-2 rounded-xl border border-sky-400/20" />
        <div className="absolute inset-4 rounded-lg border border-sky-400/10" />
        <div className="absolute top-2 left-2 w-2 h-2 rounded-full bg-sky-400/40" />
        <div className="absolute bottom-2 right-2 w-2 h-2 rounded-full bg-sky-400/40" />
        <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-sky-400/40" />
        <div className="absolute bottom-2 left-2 w-2 h-2 rounded-full bg-sky-400/40" />
        <span className="text-lg font-bold text-white tracking-wider">AI</span>
      </div>
      <style>{`
        @keyframes pulse-slow { 0%,100% { opacity:0.3; transform:scale(0.8); } 50% { opacity:0.6; transform:scale(1.2); } }
        @keyframes glow-pulse { 0%,100% { box-shadow:0 0 20px rgba(56,189,248,0.15),0 0 40px rgba(56,189,248,0.05); } 50% { box-shadow:0 0 30px rgba(56,189,248,0.3),0 0 60px rgba(56,189,248,0.1); } }
        .animate-pulse-slow { animation: pulse-slow 3s ease-in-out infinite; }
        .animate-glow-pulse { animation: glow-pulse 2.5s ease-in-out infinite; }
      `}</style>
    </div>
  )
}

function Scene2() {
  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 md:space-y-10 px-4">
      <div className="text-center">
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
          <span className="text-sky-400">FAST</span>
          {' '}&amp;{' '}
          <span className="text-white">INTELLIGENT CAPTURE</span>
        </h2>
        <p className="mt-3 text-sm md:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
          EMP captures and extracts medical data from any form in seconds.
        </p>
      </div>

      <div className="relative flex items-center justify-center gap-8 md:gap-16 py-4 md:py-6">
        <MedicalFormSVG />
        <div className="relative flex items-center justify-center">
          <AnimatedArrows />
          <AIChipSVG />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 max-w-4xl mx-auto">
        {FEATURES_S2.map((f) => (
          <div key={f.title} className="group rounded-2xl bg-slate-950/70 backdrop-blur-sm border border-white/[0.06] p-5 transition-all duration-300 hover:border-sky-500/30 hover:bg-slate-950/90 hover:shadow-lg hover:shadow-sky-500/5 hover:-translate-y-0.5">
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-500/20 group-hover:bg-sky-500/20 transition-colors">
              {f.icon}
            </div>
            <h3 className="text-sm font-semibold text-white mb-1">{f.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Scene 3: Powered by Artificial Intelligence ───

const FEATURES_S3 = [
  {
    title: 'Data Recognition',
    desc: 'Advanced OCR and AI models identify and extract every field from medical documents with high precision.',
    icon: (
      <svg className="w-7 h-7 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2a10 10 0 015.66 1.66M12 2a10 10 0 00-5.66 1.66M2 12a10 10 0 011.66-5.66M2 12a10 10 0 011.66 5.66M12 22a10 10 0 01-5.66-1.66M12 22a10 10 0 005.66-1.66M22 12a10 10 0 01-1.66 5.66M22 12a10 10 0 01-1.66-5.66" />
      </svg>
    ),
  },
  {
    title: 'Field Mapping',
    desc: 'Automatically maps extracted data to the correct schema fields using intelligent pattern matching.',
    icon: (
      <svg className="w-7 h-7 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M8 12h8M12 8v8" />
      </svg>
    ),
  },
  {
    title: 'Confidence Scoring',
    desc: 'Every extraction is scored for reliability. Only low-confidence fields require human review.',
    icon: (
      <svg className="w-7 h-7 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 12l2 2 4-4" />
        <circle cx="12" cy="12" r="9" />
      </svg>
    ),
  },
]

function NeuralBrainSVG() {
  const nodes = [
    { cx: 60, cy: 30 }, { cx: 20, cy: 55 }, { cx: 50, cy: 65 },
    { cx: 30, cy: 90 }, { cx: 70, cy: 50 }, { cx: 80, cy: 85 },
    { cx: 45, cy: 40 }, { cx: 65, cy: 75 }, { cx: 20, cy: 30 },
  ]
  const connections = [
    [0, 1], [0, 4], [0, 6], [1, 2], [1, 8],
    [2, 3], [2, 4], [3, 5], [3, 7], [4, 5],
    [4, 6], [5, 7], [6, 7], [6, 8], [7, 8],
  ]

  return (
    <div className="relative w-40 h-40 md:w-48 md:h-48">
      <svg viewBox="0 0 100 110" className="w-full h-full">
        {connections.map(([a, b], i) => (
          <line
            key={i}
            x1={nodes[a].cx} y1={nodes[a].cy}
            x2={nodes[b].cx} y2={nodes[b].cy}
            stroke="rgba(56,189,248,0.2)"
            strokeWidth="0.8"
            className="neural-path"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
        {nodes.map((n, i) => (
          <g key={i}>
            <circle
              cx={n.cx} cy={n.cy} r="4"
              fill="rgba(56,189,248,0.15)"
              className="neural-node"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
            <circle
              cx={n.cx} cy={n.cy} r="2"
              fill="rgba(56,189,248,0.6)"
              className="neural-core"
              style={{ animationDelay: `${i * 0.2}s` }}
            />
          </g>
        ))}
        {/* Brain outline */}
        <path
          d="M50 5 C25 5 8 22 8 45 C8 65 18 78 30 85 C35 88 42 90 50 90 C58 90 65 88 70 85 C82 78 92 65 92 45 C92 22 75 5 50 5Z"
          fill="none"
          stroke="rgba(56,189,248,0.12)"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
      </svg>
      <style>{`
        .neural-path { animation: pulseLine 2.5s ease-in-out infinite; }
        .neural-node { animation: pulseNode 2.5s ease-in-out infinite; }
        .neural-core { animation: glowCore 2.5s ease-in-out infinite; }
        @keyframes pulseLine { 0%,100% { opacity:0.15; } 50% { opacity:0.5; } }
        @keyframes pulseNode { 0%,100% { r:4; } 50% { r:6; } }
        @keyframes glowCore { 0%,100% { r:2; opacity:0.6; } 50% { r:3; opacity:1; } }
      `}</style>
    </div>
  )
}

function NeuralParticles() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {Array.from({ length: 12 }, (_, i) => (
        <div
          key={i}
          className="absolute w-1 h-1 rounded-full bg-sky-400/30"
          style={{
            left: `${10 + Math.random() * 80}%`,
            top: `${10 + Math.random() * 80}%`,
            animation: `drift ${3 + Math.random() * 4}s ease-in-out ${i * 0.3}s infinite`,
          }}
        />
      ))}
      <style>{`
        @keyframes drift {
          0%, 100% { transform: translate(0, 0); opacity: 0; }
          20% { opacity: 0.6; }
          80% { opacity: 0.6; }
          100% { transform: translate(${20 - Math.random() * 40}px, ${-20 - Math.random() * 30}px); opacity: 0; }
        }
      `}</style>
    </div>
  )
}

function Scene3() {
  return (
    <div className="w-full max-w-5xl mx-auto space-y-8 md:space-y-10 px-4">
      <div className="text-center">
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-white">
          Powered by{' '}
          <span className="text-sky-400">ARTIFICIAL INTELLIGENCE</span>
        </h2>
        <p className="mt-3 text-sm md:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
          Data Recognition, Mapping &amp; Validation
        </p>
      </div>

      <div className="relative flex items-center justify-center py-4 md:py-6">
        <NeuralParticles />
        <NeuralBrainSVG />
      </div>

      <div className="grid gap-4 md:grid-cols-3 max-w-4xl mx-auto">
        {FEATURES_S3.map((f) => (
          <div key={f.title} className="group rounded-2xl bg-slate-950/70 backdrop-blur-sm border border-white/[0.06] p-5 transition-all duration-300 hover:border-sky-500/30 hover:bg-slate-950/90 hover:shadow-lg hover:shadow-sky-500/5 hover:-translate-y-0.5">
            <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-500/20 group-hover:bg-sky-500/20 transition-colors">
              {f.icon}
            </div>
            <h3 className="text-sm font-semibold text-white mb-1">{f.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Onboarding with native slides ───

export default function Onboarding({ onComplete, onBackToSplash }) {
  const [index, setIndex] = useState(0)

  return (
    <div className="relative flex flex-col h-full min-h-screen bg-[#07112b] overflow-hidden">
      {/* Glow orbs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-sky-500/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-sky-500/3 blur-[100px] pointer-events-none" />

      <div className="flex-1 flex items-center justify-center py-8">
        <div key={index} className="w-full animate-fade-in">
          {index === 0 ? <Scene2 /> : <Scene3 />}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-white/[0.06]">
        <button
          onClick={index === 0 ? onBackToSplash : () => setIndex(index - 1)}
          className="rounded-xl bg-white/5 px-5 py-2.5 text-sm text-slate-200 transition hover:bg-white/10"
        >
          {index === 0 ? 'Back to Splash' : 'Previous'}
        </button>

        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-white/10" />
          {[0, 1].map((i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all duration-300 ${i === index ? 'w-8 bg-sky-400' : 'w-2 bg-white/10 hover:bg-white/20'}`}
            />
          ))}
        </div>

        <button
          onClick={() => (index === 1 ? onComplete() : setIndex(index + 1))}
          className="rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-400 hover:shadow-lg hover:shadow-sky-500/20"
        >
          {index === 1 ? 'Get Started' : 'Next'}
        </button>
      </div>
    </div>
  )
}
