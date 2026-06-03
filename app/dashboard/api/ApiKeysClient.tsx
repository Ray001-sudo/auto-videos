'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Key, Plus, Copy, Trash2, ExternalLink, Code } from 'lucide-react'
import { createApiKey, revokeApiKey } from '@/lib/actions'
import toast from 'react-hot-toast'

interface ApiKeyRow {
  id: string
  name: string
  keyPreview: string
  lastUsedAt: Date | null
  requestCount: number | null
  isActive: boolean | null
  createdAt: Date
}

interface Props { keys: ApiKeyRow[] }

function timeAgo(date: Date | null) {
  if (!date) return 'Never'
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function ApiKeysClient({ keys: initialKeys }: Props) {
  const [keys, setKeys] = useState(initialKeys)
  const [creating, setCreating] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [generatedKey, setGeneratedKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleCreate = async () => {
    if (!newKeyName.trim()) return
    setLoading(true)
    try {
      const result = await createApiKey(newKeyName.trim())
      setGeneratedKey(result.rawKey)
      // Add preview to list
      setKeys(prev => [{
        id: result.id,
        name: result.name,
        keyPreview: result.rawKey.slice(0, 12) + '...' + result.rawKey.slice(-4),
        lastUsedAt: null,
        requestCount: 0,
        isActive: true,
        createdAt: result.createdAt,
      }, ...prev])
      setCreating(false)
      setNewKeyName('')
    } catch {
      toast.error('Failed to create API key')
    } finally {
      setLoading(false)
    }
  }

  const handleRevoke = async (id: string, name: string) => {
    if (!confirm(`Revoke key "${name}"? Any integrations using it will stop working.`)) return
    try {
      await revokeApiKey(id)
      setKeys(prev => prev.filter(k => k.id !== id))
      toast.success('API key revoked')
    } catch {
      toast.error('Failed to revoke key')
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard!')
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">API Keys</h1>
          <p className="text-gray-500 text-sm">Agency plan feature. Build integrations with our REST API.</p>
        </div>
        <button onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-display font-bold px-4 py-2.5 rounded-xl hover:shadow-glow-cyan transition-all text-sm cursor-plus-trigger">
          <Plus size={15} /> New Key
        </button>
      </div>

      {/* Security warning */}
      <div className="glass rounded-xl border border-yellow-500/20 p-4 flex items-start gap-3">
        <Key size={16} className="text-yellow-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-gray-400">
          Keep your API keys secure. Never expose them in client-side code.
          Rotate keys immediately if compromised.
        </p>
      </div>

      {/* One-time key reveal */}
      {generatedKey && (
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
          className="glass-cyan rounded-xl border border-cyan-neon/20 p-4">
          <p className="text-sm font-semibold text-white mb-2">⚠️ Save this key now — it will never be shown again!</p>
          <div className="flex items-center gap-3 glass rounded-lg border border-white/08 px-3 py-2 mb-3">
            <code className="text-xs font-mono text-cyan-neon flex-1 overflow-hidden text-ellipsis break-all">
              {generatedKey}
            </code>
            <button onClick={() => copyToClipboard(generatedKey)}
              className="text-gray-400 hover:text-white transition-colors flex-shrink-0">
              <Copy size={14} />
            </button>
          </div>
          <button onClick={() => setGeneratedKey(null)}
            className="text-xs text-gray-500 hover:text-gray-300 transition-colors">
            I've saved it — dismiss
          </button>
        </motion.div>
      )}

      {/* Create form */}
      {creating && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl border border-white/08 p-5">
          <h3 className="font-display font-semibold text-white mb-4">Create New API Key</h3>
          <div className="flex gap-3">
            <input type="text" value={newKeyName} onChange={e => setNewKeyName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
              placeholder="Key name (e.g., Production, Zapier)"
              className="flex-1 glass border border-white/08 focus:border-cyan-neon/30 rounded-xl px-4 py-2.5 text-sm text-white bg-transparent" />
            <button onClick={handleCreate} disabled={loading || !newKeyName.trim()}
              className="bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-bold px-4 py-2.5 rounded-xl text-sm disabled:opacity-50 flex items-center gap-2 cursor-plus-trigger">
              {loading ? <div className="w-4 h-4 border-2 border-charcoal/30 border-t-charcoal rounded-full animate-spin" /> : 'Create'}
            </button>
            <button onClick={() => setCreating(false)}
              className="glass border border-white/08 text-gray-400 px-4 py-2.5 rounded-xl text-sm">
              Cancel
            </button>
          </div>
        </motion.div>
      )}

      {/* Keys table */}
      {keys.length > 0 ? (
        <div className="glass rounded-2xl border border-white/06 overflow-hidden">
          <div className="px-6 py-3 border-b border-white/05 grid grid-cols-4 text-xs font-mono text-gray-600 uppercase tracking-wider">
            <span>Name</span>
            <span>Key</span>
            <span className="hidden md:block">Last Used</span>
            <span className="hidden md:block text-right">Requests</span>
          </div>
          <div className="divide-y divide-white/04">
            {keys.map(k => (
              <div key={k.id} className="px-6 py-4 grid grid-cols-4 items-center hover:bg-white/02 transition-colors group">
                <div>
                  <p className="text-sm font-semibold text-white">{k.name}</p>
                  <p className="text-xs text-gray-600 font-mono">
                    {new Date(k.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <code className="text-xs font-mono text-gray-400">{k.keyPreview}</code>
                  <button onClick={() => copyToClipboard(k.keyPreview)}
                    className="text-gray-600 hover:text-white transition-colors opacity-0 group-hover:opacity-100">
                    <Copy size={12} />
                  </button>
                </div>
                <span className="hidden md:block text-xs text-gray-500 font-mono">
                  {timeAgo(k.lastUsedAt)}
                </span>
                <div className="hidden md:flex items-center justify-end gap-3">
                  <span className="text-xs font-mono text-white">
                    {(k.requestCount ?? 0).toLocaleString()}
                  </span>
                  <button onClick={() => handleRevoke(k.id, k.name)}
                    className="text-gray-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-gray-600 text-sm">
          No API keys yet. Create one to start building integrations.
        </div>
      )}

      {/* Docs link */}
      <div className="glass rounded-2xl border border-white/05 p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Code size={20} className="text-violet-electric" />
          <div>
            <h3 className="font-display font-semibold text-white">API Documentation</h3>
            <p className="text-xs text-gray-500">Full REST API reference with code examples</p>
          </div>
        </div>
        <a href="/docs/api" className="flex items-center gap-2 glass border border-white/10 text-gray-300 hover:text-white text-sm px-4 py-2 rounded-xl transition-all">
          View Docs <ExternalLink size={13} />
        </a>
      </div>
    </div>
  )
}