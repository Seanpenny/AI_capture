import { useState, useEffect } from 'react'
import { api } from '../api'

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role_name: 'viewer' })
  const [message, setMessage] = useState('')

  useEffect(() => { fetchUsers() }, [])

  async function fetchUsers() {
    setLoading(true)
    try {
      const data = await api.getUsers()
      setUsers(data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  async function handleCreate(event) {
    event.preventDefault()
    setMessage('')
    try {
      await api.createUser(newUser)
      setMessage('User created successfully')
      setShowCreate(false)
      setNewUser({ name: '', email: '', password: '', role_name: 'viewer' })
      await fetchUsers()
    } catch (e) {
      setMessage(`Error: ${e.message}`)
    }
  }

  async function handleDeactivate(userId) {
    if (!confirm('Deactivate this user? They will lose access to the system.')) return
    try {
      await api.deactivateUser(userId)
      setMessage('User deactivated')
      await fetchUsers()
    } catch (e) {
      setMessage(`Error: ${e.message}`)
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="panel-card p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-xs uppercase tracking-[0.22em] text-sky-300/80">Administration</div>
            <div className="text-xl font-semibold text-white mt-0.5">User Management</div>
            <p className="mt-1 text-sm text-slate-400">Manage users, roles, and access permissions for the command center.</p>
          </div>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="rounded-xl bg-gradient-to-r from-sky-500 to-sky-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:from-sky-400 hover:to-sky-500 shadow-sm shadow-sky-500/15"
          >
            {showCreate ? 'Cancel' : 'Add User'}
          </button>
        </div>

        {message && (
          <div className={`mb-5 rounded-xl px-4 py-3 text-sm flex items-center gap-2 ${
            message.startsWith('Error') ? 'bg-rose-500/10 border border-rose-500/20 text-rose-200' : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-200'
          }`}>
            {message.startsWith('Error') ? (
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v4a1 1 0 002 0V5zm0 8a1 1 0 10-2 0v1a1 1 0 002 0v-1z" clipRule="evenodd" /></svg>
            ) : (
              <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            )}
            {message}
          </div>
        )}

        {showCreate && (
          <form onSubmit={handleCreate} className="mb-6 rounded-xl brand-border bg-slate-900/80 p-5 space-y-4">
            <div className="text-xs font-semibold text-slate-300 uppercase tracking-wide">New User</div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block text-xs text-slate-400">
                Name
                <input value={newUser.name} onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  className="mt-1 w-full rounded-lg brand-border bg-slate-950/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-500/40" required />
              </label>
              <label className="block text-xs text-slate-400">
                Email
                <input type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  className="mt-1 w-full rounded-lg brand-border bg-slate-950/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-500/40" required />
              </label>
              <label className="block text-xs text-slate-400">
                Password
                <input type="password" value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                  className="mt-1 w-full rounded-lg brand-border bg-slate-950/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-500/40" required />
              </label>
              <label className="block text-xs text-slate-400">
                Role
                <select value={newUser.role_name} onChange={(e) => setNewUser({ ...newUser, role_name: e.target.value })}
                  className="mt-1 w-full rounded-lg brand-border bg-slate-950/90 px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-500/40">
                  <option value="viewer">Viewer</option>
                  <option value="checker">Checker</option>
                  <option value="supervisor">Supervisor</option>
                  <option value="admin">Admin</option>
                </select>
              </label>
            </div>
            <button type="submit" className="rounded-lg bg-emerald-500 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-400 shadow-sm shadow-emerald-500/15">
              Create User
            </button>
          </form>
        )}

        {loading ? (
          <div className="text-sm text-slate-500 animate-pulse">Loading users...</div>
        ) : (
          <div className="space-y-2">
            {users.map((u) => {
              const roleColors = {
                admin: 'bg-purple-500/15 text-purple-200',
                supervisor: 'bg-sky-500/15 text-sky-200',
                checker: 'bg-amber-500/15 text-amber-200',
                viewer: 'bg-slate-500/15 text-slate-300',
              }
              return (
                <div key={u.id} className="rounded-xl brand-border bg-slate-900/80 p-4 transition hover:bg-white/[0.02]">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-gradient-to-br from-sky-500/10 to-sky-600/5 brand-border flex items-center justify-center">
                        <span className="text-xs font-semibold text-sky-300">{u.name.charAt(0).toUpperCase()}</span>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-white">{u.name}</div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold uppercase ${roleColors[u.role_name] || roleColors.viewer}`}>
                        {u.role_name}
                      </div>
                      <div className={`text-[10px] ${u.status === 'active' ? 'text-emerald-300' : 'text-rose-300'}`}>
                        {u.status}
                      </div>
                      {u.status === 'active' && u.role_name !== 'admin' && (
                        <button
                          onClick={() => handleDeactivate(u.id)}
                          className="rounded-lg bg-rose-500/15 px-2.5 py-1 text-[10px] font-medium text-rose-200 transition hover:bg-rose-500/25"
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
            {users.length === 0 && (
              <div className="text-center py-8 text-sm text-slate-500">No users found.</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
