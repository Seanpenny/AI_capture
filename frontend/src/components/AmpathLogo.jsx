export default function AmpathLogo({ size = 'md' }) {
  const sizes = { sm: 'h-8 w-8', md: 'h-14 w-14', lg: 'h-20 w-20' }
  const cls = sizes[size] || sizes.md

  return (
    <svg className={cls} viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient id="ampathGrad" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#38bdf8" />
          <stop offset="1" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>
      <path d="M24 2L6 16v16l18 14 18-14V16L24 2z" fill="url(#ampathGrad)" opacity="0.95" />
      <path d="M24 12v24M12 24h24" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}
