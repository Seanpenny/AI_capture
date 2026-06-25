const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { id: 'batch-processing', label: 'Batch Processing', icon: 'layers' },
  { id: 'document-history', label: 'Document History', icon: 'clock' },
  { id: 'validation-queue', label: 'Validation Queue', icon: 'checklist' },
  { id: 'reports', label: 'Reports', icon: 'chart' },
  { id: 'analytics', label: 'Analytics', icon: 'trending' },
]

const adminItems = [
  { id: 'audit', label: 'Audit Trail', icon: 'shield' },
  { id: 'settings', label: 'System Settings', icon: 'gear' },
  { id: 'users', label: 'User Management', icon: 'users' },
]

const icons = {
  grid: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" /></svg>,
  layers: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.429 9.75L2.25 12l4.179 2.25m0-4.5l5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0l4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m0 0L2.25 12l4.179-2.25" /></svg>,
  clock: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  checklist: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
  chart: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>,
  trending: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" /></svg>,
  shield: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" /></svg>,
  gear: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" /><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  users: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" /></svg>,
}

function NavItem({ item, isActive, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-150 ${
        isActive
          ? 'bg-blue-600/15 text-blue-300 font-medium'
          : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
      }`}
    >
      <span className={isActive ? 'text-blue-400' : 'text-slate-500'}>{icons[item.icon]}</span>
      {item.label}
    </button>
  )
}

function StatusRow({ label, value, color }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-[11px] text-slate-400">{label}</span>
      <div className="flex items-center gap-1.5">
        <span className={`h-1.5 w-1.5 rounded-full ${color}`} />
        <span className="text-xs font-medium text-white">{value}</span>
      </div>
    </div>
  )
}

export default function Sidebar({ active, onNavigate, userRole, isAdmin, user, onLogout, metrics, queue, mobileOpen, onToggleMobile }) {
  const processing = queue.filter((d) => d.status === 'processing').length
  const needsReview = queue.filter((d) => d.status === 'needs_review').length
  const pending = queue.filter((d) => d.status === 'queued').length
  const totalProcessed = metrics?.total_documents ?? 0

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={onToggleMobile} />
      )}
      <aside className={`w-[260px] flex-shrink-0 flex flex-col h-full bg-[#0a1628] border-r border-white/[0.04] transition-transform duration-200 max-md:fixed max-md:left-0 max-md:top-0 max-md:z-50 max-md:h-screen ${
        mobileOpen ? 'max-md:translate-x-0' : 'max-md:-translate-x-full'
      }`}>
      {/* Brand header */}
      <div className="px-5 pt-6 pb-4 border-b border-white/[0.04]">
        <div className="flex items-center gap-3">
          <img src="/ampath-logo.png" alt="AMPATH" className="h-8 w-auto" />
          <div className="leading-tight">
            <div className="text-sm font-semibold text-white">EMP Capturing</div>
            <div className="text-[9px] uppercase tracking-[0.2em] text-blue-400/70">AI System</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="mb-2 px-3 text-[9px] uppercase tracking-[0.2em] text-slate-500 font-medium">Main</div>
        {navItems.map((item) => (
          <NavItem key={item.id} item={item} isActive={active === item.id} onClick={() => onNavigate(item.id)} />
        ))}
        {isAdmin && (
          <>
            <div className="mt-4 mb-2 px-3 text-[9px] uppercase tracking-[0.2em] text-slate-500 font-medium">Administration</div>
            {adminItems.map((item) => (
              <NavItem key={item.id} item={item} isActive={active === item.id} onClick={() => onNavigate(item.id)} />
            ))}
          </>
        )}
      </div>

      {/* Processing Status */}
      <div className="px-4 py-3 border-t border-white/[0.04]">
        <div className="text-[9px] uppercase tracking-[0.2em] text-slate-500 font-medium mb-2">Processing Status</div>
        <StatusRow label="Total Documents" value={totalProcessed} color="bg-slate-400" />
        <StatusRow label="Processing" value={processing} color="bg-blue-400 animate-pulse" />
        <StatusRow label="Pending" value={pending} color="bg-amber-400" />
        <StatusRow label="Needs Review" value={needsReview} color="bg-rose-400" />
      </div>

      {/* User */}
      <div className="px-4 py-3 border-t border-white/[0.04]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-500/20 to-blue-600/10 border border-white/[0.06] flex items-center justify-center flex-shrink-0">
              <span className="text-[10px] font-semibold text-blue-300">{(user?.name || user?.email || 'U').charAt(0).toUpperCase()}</span>
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-white truncate">{user?.name || user?.email || 'User'}</div>
              <div className="text-[9px] uppercase tracking-wider text-blue-400/60">{user?.role_name || 'user'}</div>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="rounded-lg bg-white/[0.06] px-2 py-1.5 text-[10px] text-slate-400 hover:text-white hover:bg-white/[0.1] transition flex-shrink-0"
          >
            Logout
          </button>
        </div>
      </div>
    </aside>
    </>
  )
}
