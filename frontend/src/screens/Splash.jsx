import { useEffect, useState, useRef } from 'react'

const STATUS = [
  'Initializing System\u2026',
  'Loading AI Engine\u2026',
  'Starting Document Processing\u2026',
  'Preparing Workspace\u2026',
]

export default function Splash({ onFinish }) {
  const canvasRef = useRef(null)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState(STATUS[0])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let animId

    function resize() {
      const w = canvas.offsetWidth
      const h = canvas.offsetHeight
      canvas.width = w * devicePixelRatio
      canvas.height = h * devicePixelRatio
      ctx.scale(devicePixelRatio, devicePixelRatio)
    }
    resize()
    window.addEventListener('resize', resize)

    const particles = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.offsetWidth,
      y: Math.random() * canvas.offsetHeight,
      speed: 0.4 + Math.random() * 0.8,
      size: 1.5 + Math.random() * 2.5,
      opacity: 0.15 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
    }))

    let time = 0

    function animate() {
      time += 0.012
      const w = canvas.offsetWidth
      const h = canvas.offsetHeight
      ctx.clearRect(0, 0, w, h)

      particles.forEach((p) => {
        p.x += p.speed * 0.6
        p.y += Math.sin(time * 0.8 + p.x * 0.006 + p.phase) * 0.4

        if (p.x > w + 20) {
          p.x = -20
          p.y = Math.random() * h
        }

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 3)
        grad.addColorStop(0, `rgba(56,189,248,${p.opacity})`)
        grad.addColorStop(1, 'rgba(56,189,248,0)')
        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2)
        ctx.fill()
      })

      ctx.beginPath()
      ctx.strokeStyle = 'rgba(56,189,248,0.07)'
      ctx.lineWidth = 1
      for (let x = 0; x < w; x += 2) {
        const y = h * 0.4 + Math.sin(x * 0.007 + time * 2.5) * 25 + Math.sin(x * 0.013 + time * 1.8) * 12
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()

      ctx.beginPath()
      ctx.strokeStyle = 'rgba(56,189,248,0.04)'
      ctx.lineWidth = 1
      for (let x = 0; x < w; x += 2) {
        const y = h * 0.6 + Math.sin(x * 0.009 + time * 2 + 1) * 20 + Math.sin(x * 0.015 + time * 1.5) * 10
        if (x === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()

      animId = requestAnimationFrame(animate)
    }
    animate()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  useEffect(() => {
    const stages = [
      { at: 0, text: STATUS[0] },
      { at: 25, text: STATUS[1] },
      { at: 55, text: STATUS[2] },
      { at: 88, text: STATUS[3] },
    ]

    const start = Date.now()
    const duration = 3500
    const timer = setInterval(() => {
      const elapsed = Date.now() - start
      const pct = Math.min((elapsed / duration) * 100, 100)
      setProgress(pct)

      for (let i = stages.length - 1; i >= 0; i--) {
        if (pct >= stages[i].at) {
          setStatus(stages[i].text)
          break
        }
      }

      if (pct >= 100) {
        clearInterval(timer)
        setTimeout(onFinish, 500)
      }
    }, 40)
    return () => clearInterval(timer)
  }, [onFinish])

  return (
    <div className="relative grid min-h-screen place-items-center px-4 overflow-hidden"
      style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(15,92,255,0.12), transparent 50%), radial-gradient(ellipse at 80% 80%, rgba(15,92,255,0.05), transparent 30%), linear-gradient(180deg, #07112b 0%, #050917 100%)' }}
    >
      <style>{`
        @keyframes logoFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .logo-float {
          animation: logoFloat 4s ease-in-out infinite;
        }
      `}</style>

      <div className="absolute inset-0 bg-gradient-to-b from-sky-500/3 via-transparent to-sky-500/5 pointer-events-none" />

      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-sky-500/5 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-1/3 right-1/4 w-[500px] h-[500px] rounded-full bg-sky-500/3 blur-[120px] pointer-events-none" />

      <canvas
        ref={canvasRef}
        className="absolute bottom-0 left-0 w-full h-[50%] opacity-70 pointer-events-none"
      />

      <div className="relative z-10 w-full max-w-2xl mx-auto text-center">
        {/* Logo with glow, bloom, fade-in, and float */}
        <div className="mb-10 inline-flex items-center justify-center animate-fade-in logo-float">
          <img
            src="/splash-logo.png"
            alt="AMPATH"
            className="h-36 w-auto relative"
            style={{
              filter: 'drop-shadow(0 0 40px rgba(56,189,248,0.35)) drop-shadow(0 0 80px rgba(56,189,248,0.15)) brightness(1.05)',
            }}
          />
        </div>

        <h1 className="text-5xl font-bold tracking-tight text-white mb-2">EMP CAPTURING</h1>
        <p className="text-sm font-medium text-sky-300/80 tracking-[0.3em] uppercase">Artificial Intelligence System</p>

        <div className="mt-20 mx-auto max-w-sm">
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-800/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-sky-400 transition-all duration-200 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-4 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-mono">{status}</span>
            <span className="text-slate-500 font-mono">{Math.round(progress)}%</span>
          </div>
        </div>
      </div>
    </div>
  )
}
