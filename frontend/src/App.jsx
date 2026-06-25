import { useEffect, useState, useCallback } from 'react'
import ErrorBoundary from './components/ErrorBoundary'
import Sidebar from './components/Sidebar'
import Splash from './screens/Splash'
import Onboarding from './screens/Onboarding'
import Dashboard from './screens/Dashboard'

import BatchProcessing from './screens/BatchProcessing'
import DocumentHistory from './screens/DocumentHistory'
import ValidationQueue from './screens/ValidationQueue'
import Reports from './screens/Reports'
import Analytics from './screens/Analytics'
import AuditView from './screens/AuditView'
import SystemSettings from './screens/SystemSettings'
import UserManagement from './screens/UserManagement'
import Login from './screens/Login'
import { api, setTokens, getToken, clearTokens } from './api'

const ONSOARDING_KEY = 'emp_onboarding_complete'

function App() {
  const [page, setPage] = useState('splash')
  const [token, setToken] = useState(getToken() || '')
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('emp_user') || 'null'))
  const [metrics, setMetrics] = useState(null)
  const [currentDocument, setCurrentDocument] = useState(null)
  const [queue, setQueue] = useState([])
  const [lastUpdate, setLastUpdate] = useState(Date.now())
  const [mobileSidebar, setMobileSidebar] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (token) {
      fetchSummary()
      fetchQueue()
      if (!user) fetchUser()
    }
  }, [token, lastUpdate])

  const fetchSummary = useCallback(async () => {
    if (token === 'demo_token') return
    try {
      const data = await api.getSummary()
      setMetrics(data)
    } catch (e) {
      console.error('summary error:', e)
    }
  }, [token])

  const fetchQueue = useCallback(async () => {
    if (!token || token === 'demo_token') return
    try {
      const data = await api.getQueue()
      setQueue(data.items || [])
    } catch (e) {
      console.error('queue error:', e)
    }
  }, [token])

  const fetchUser = useCallback(async () => {
    if (token === 'demo_token') return
    try {
      const me = await api.getMe()
      setUser(me)
      localStorage.setItem('emp_user', JSON.stringify(me))
    } catch (e) {
      console.error('fetch user error:', e)
    }
  }, [token])

  async function handleLogin({ token: accessToken, refreshToken, user: userData }) {
    setTokens(accessToken, refreshToken)
    setToken(accessToken)
    if (userData) {
      setUser(userData)
      localStorage.setItem('emp_user', JSON.stringify(userData))
    } else {
      await fetchUser()
    }
    setPage('dashboard')
  }

  function handleLogout() {
    clearTokens()
    setToken('')
    setUser(null)
    setPage('login')
  }

  function onSplashDone() {
    setPage('onboarding')
  }

  function onCompleteOnboarding() {
    localStorage.setItem(ONSOARDING_KEY, 'true')
    setPage('login')
  }

  function refreshData() {
    setLastUpdate(Date.now())
  }

  const userRole = user?.role_name || 'viewer'
  const isAdmin = userRole === 'admin'

  if (page === 'splash') {
    return <Splash onFinish={onSplashDone} />
  }

  if (page === 'onboarding') {
    return <Onboarding onComplete={onCompleteOnboarding} onBackToSplash={() => setPage('splash')} />
  }

  if (!token) {
    return <Login onLogin={handleLogin} />
  }

  const onNav = (p) => { setPage(p); setMobileSidebar(false) }

  const content = (
    <ErrorBoundary>
      <div className="flex h-screen bg-slate-50">
        <Sidebar active={page} onNavigate={onNav} userRole={userRole} isAdmin={isAdmin} user={user} onLogout={handleLogout} metrics={metrics} queue={queue} mobileOpen={mobileSidebar} onToggleMobile={() => setMobileSidebar((v) => !v)} />
        <main className="flex-1 flex flex-col overflow-hidden bg-slate-50">
          {token && (
            <button onClick={() => setMobileSidebar((v) => !v)} className="md:hidden fixed top-3 left-3 z-50 h-9 w-9 rounded-lg bg-white/90 shadow-md border border-gray-200 flex items-center justify-center backdrop-blur-sm">
              <svg className="w-5 h-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d={mobileSidebar ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} /></svg>
            </button>
          )}
          {page === 'dashboard' && (
            <Dashboard
              metrics={metrics}
              queue={queue}
              token={token}
              onRefresh={refreshData}
              onOpenDocument={(doc) => {
                setCurrentDocument(doc)
                setPage('dashboard')
              }}
              userRole={userRole}
              currentDocument={currentDocument}
              onSaveNext={() => {
                refreshData()
                fetchQueue()
                setCurrentDocument(null)
              }}
              isAdmin={isAdmin}
            />
          )}
          {page === 'batch-processing' && <BatchProcessing />}
          {page === 'document-history' && <DocumentHistory />}
          {page === 'validation-queue' && (
            <ValidationQueue queue={queue} onRefresh={refreshData} onOpenDocument={(doc) => { setCurrentDocument(doc); setPage('dashboard') }} />
          )}
          {page === 'reports' && <Reports />}
          {page === 'analytics' && <Analytics />}
          {page === 'audit' && <AuditView />}
          {page === 'settings' && isAdmin && <SystemSettings />}
          {page === 'users' && isAdmin && <UserManagement />}
        </main>
      </div>
    </ErrorBoundary>
  )

  return content
}

export default App
