import { useState, useEffect } from 'react'
import { api } from '../api'

export default function SystemSettings() {
  const [settings, setSettings] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => { fetchSettings() }, [])

  async function fetchSettings() {
    setLoading(true)
    try {
      const data = await api.getSettings()
      setSettings(data)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  async function updateSetting(key, value) {
    setSaving(true)
    setMessage('')
    try {
      await api.updateSetting(key, { value })
      setMessage('Setting updated successfully')
      await fetchSettings()
    } catch (e) {
      setMessage(`Error: ${e.message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="panel-card p-8">
        <div className="mb-6">
          <div className="text-xs uppercase tracking-[0.22em] text-sky-300/80">Administration</div>
          <div className="text-xl font-semibold text-white mt-0.5">System Settings</div>
          <p className="mt-1 text-sm text-slate-400">Configure AI provider, OCR engine, validation thresholds, and system preferences.</p>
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

        {loading ? (
          <div className="text-sm text-slate-500 animate-pulse">Loading settings...</div>
        ) : (
          <div className="space-y-3">
            {settings.map((setting) => (
              <div key={setting.id} className="rounded-xl brand-border bg-slate-900/80 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-white">{setting.key}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Value: {typeof setting.value_json === 'object' ? JSON.stringify(setting.value_json) : String(setting.value_json || '\u2014')}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      const newVal = prompt(`Enter new value for ${setting.key}:`,
                        typeof setting.value_json === 'object' ? setting.value_json.value || '' : '')
                      if (newVal !== null) updateSetting(setting.key, newVal)
                    }}
                    disabled={saving}
                    className="rounded-lg bg-sky-500/15 px-3.5 py-2 text-xs font-medium text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-40"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
            {settings.length === 0 && (
              <div className="text-center py-8 text-sm text-slate-500">No settings configured.</div>
            )}
          </div>
        )}

        <div className="mt-8 rounded-xl bg-slate-900/60 p-5 border border-white/[0.04]">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">System Information</div>
          <div className="grid gap-1.5 text-xs text-slate-500">
            <div>EMP Capturing AI &mdash; Version 1.0.0</div>
            <div>Environment: {import.meta.env.MODE}</div>
            <div>API: {import.meta.env.VITE_API_BASE_URL || '/api'}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
