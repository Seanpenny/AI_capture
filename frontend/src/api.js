const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'

class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.status = status
    this.data = data
  }
}

function getToken() {
  return localStorage.getItem('emp_token') || ''
}

function getRefreshToken() {
  return localStorage.getItem('emp_refresh_token') || ''
}

function setTokens(access, refresh) {
  localStorage.setItem('emp_token', access)
  if (refresh) localStorage.setItem('emp_refresh_token', refresh)
}

function clearTokens() {
  localStorage.removeItem('emp_token')
  localStorage.removeItem('emp_refresh_token')
  localStorage.removeItem('emp_user')
}

async function request(path, options = {}) {
  const { method = 'GET', body, params, skipAuth = false, skipRefresh = false } = options

  const url = new URL(`${API_BASE}${path}`)
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value)
      }
    })
  }

  const headers = { 'Content-Type': 'application/json' }
  if (!skipAuth) {
    const token = getToken()
    if (token) headers['Authorization'] = `Bearer ${token}`
  }

  let resp = await fetch(url.toString(), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })

  if (resp.status === 401 && !skipAuth && !skipRefresh) {
    const token = getToken()
    if (token === 'demo_token') {
      throw new ApiError('Demo mode - backend not available', 401, null)
    }
    const refreshed = await attemptRefresh()
    if (refreshed) {
      headers['Authorization'] = `Bearer ${getToken()}`
      resp = await fetch(url.toString(), {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      })
    } else {
      clearTokens()
      window.location.reload()
      throw new ApiError('Session expired', 401, null)
    }
  }

  if (!resp.ok) {
    let data = null
    try { data = await resp.json() } catch {}
    throw new ApiError(data?.detail || `Request failed (${resp.status})`, resp.status, data)
  }

  return resp.json()
}

async function attemptRefresh() {
  const refresh = getRefreshToken()
  if (!refresh) return false
  try {
    const data = await request('/auth/refresh', {
      method: 'POST',
      body: { refresh_token: refresh },
      skipRefresh: true,
    })
    setTokens(data.access_token, data.refresh_token)
    return true
  } catch {
    return false
  }
}

export const api = {
  // Auth
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),

  refresh: (refresh_token) =>
    request('/auth/refresh', { method: 'POST', body: { refresh_token }, skipRefresh: true }),

  getMe: () => request('/auth/me'),

  // Batches
  getBatches: (page = 1, pageSize = 50) =>
    request('/batches', { params: { page, page_size: pageSize } }),

  generateDemoBatch: (count) =>
    request('/batches/generate-demo', { method: 'POST', body: { count } }),

  getBatch: (id) => request(`/batches/${id}`),

  // Documents
  getDocuments: (params = {}) =>
    request('/documents', { params }),

  getDocument: (id) => request(`/documents/${id}`),

  processDocument: (id) =>
    request(`/documents/${id}/process`, { method: 'POST' }),

  reprocessDocument: (id) =>
    request(`/documents/${id}/reprocess`, { method: 'POST' }),

  updateField: (documentId, fieldKey, value) =>
    request(`/documents/${documentId}/fields`, {
      method: 'PATCH',
      body: { field_key: fieldKey, value },
    }),

  approveDocument: (id) =>
    request(`/documents/${id}/approve`, { method: 'POST' }),

  deleteDocument: (id) =>
    request(`/documents/${id}`, { method: 'DELETE' }),

  // Queue
  getQueue: (page = 1, pageSize = 50) =>
    request('/queue', { params: { page, page_size: pageSize } }),

  // Reports
  getSummary: () => request('/reports/summary'),

  // Audit
  getAuditLogs: (params = {}) =>
    request('/audit', { params }),

  // Users (admin)
  getUsers: () => request('/users'),
  createUser: (data) => request('/users', { method: 'POST', body: data }),
  deactivateUser: (id) => request(`/users/${id}/deactivate`, { method: 'PATCH' }),

  // Settings
  getSettings: () => request('/settings'),
  updateSetting: (key, valueJson) =>
    request('/settings', { method: 'PUT', body: { key, value_json: valueJson } }),

  // Health
  getHealth: () => request('/health'),
  getMetrics: () => request('/metrics'),

  // Approved Records
  getApprovedRecords: (page = 1, pageSize = 50) =>
    request('/approved-records', { params: { page, page_size: pageSize } }),
}

export { setTokens, clearTokens, getToken, API_BASE }
