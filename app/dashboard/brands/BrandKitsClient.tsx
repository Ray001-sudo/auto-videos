'use client'

import { useState, useTransition } from 'react'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, Check, Package } from 'lucide-react'
import { createBrandKit, deleteBrandKit, setDefaultBrandKit } from '@/lib/actions'
import type { BrandKit } from '@/lib/db'
import toast from 'react-hot-toast'

interface Props { kits: BrandKit[] }

function initials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

export default function BrandKitsClient({ kits: initialKits }: Props) {
  const [kits, setKits] = useState(initialKits)
  const [creating, setCreating] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [form, setForm] = useState({
    name: '', primaryColor: '#00F3FF', secondaryColor: '#8B5CF6',
    accentColor: '#FFFFFF', fontHeading: 'Syne', fontBody: 'DM Sans',
  })

  const handleCreate = async () => {
    if (!form.name.trim()) return
    try {
      const kit = await createBrandKit(form)
      setKits(prev => [kit, ...prev])
      setCreating(false)
      setForm({ name: '', primaryColor: '#00F3FF', secondaryColor: '#8B5CF6', accentColor: '#FFFFFF', fontHeading: 'Syne', fontBody: 'DM Sans' })
      toast.success('Brand kit created!')
    } catch {
      toast.error('Failed to create brand kit')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this brand kit?')) return
    try {
      await deleteBrandKit(id)
      setKits(prev => prev.filter(k => k.id !== id))
      toast.success('Brand kit deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const handleSetDefault = async (id: string) => {
    startTransition(async () => {
      try {
        await setDefaultBrandKit(id)
        setKits(prev => prev.map(k => ({ ...k, isDefault: k.id === id })))
        toast.success('Default brand kit updated')
      } catch {
        toast.error('Failed to update default')
      }
    })
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">Brand Kits</h1>
          <p className="text-gray-500 text-sm">Save colors and fonts. Apply to any video in one click.</p>
        </div>
        <button
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-display font-bold px-4 py-2.5 rounded-xl hover:shadow-glow-cyan transition-all text-sm cursor-plus-trigger"
        >
          <Plus size={15} /> New Kit
        </button>
      </div>

      {/* Create form */}
      {creating && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl border border-white/08 p-6 space-y-4">
          <h3 className="font-display font-semibold text-white">New Brand Kit</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-mono text-gray-500 mb-1 block">Kit Name *</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Acme Corp" className="w-full glass border border-white/08 focus:border-cyan-neon/30 rounded-xl px-4 py-2.5 text-sm text-white bg-transparent" />
            </div>
            <div>
              <label className="text-xs font-mono text-gray-500 mb-1 block">Heading Font</label>
              <input value={form.fontHeading} onChange={e => setForm(p => ({ ...p, fontHeading: e.target.value }))}
                placeholder="Syne" className="w-full glass border border-white/08 focus:border-cyan-neon/30 rounded-xl px-4 py-2.5 text-sm text-white bg-transparent" />
            </div>
            {[
              { key: 'primaryColor', label: 'Primary Color' },
              { key: 'secondaryColor', label: 'Secondary Color' },
              { key: 'accentColor', label: 'Accent Color' },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="text-xs font-mono text-gray-500 mb-1 block">{label}</label>
                <div className="flex gap-2 items-center">
                  <input type="color" value={(form as any)[key]}
                    onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                    className="w-10 h-10 rounded-lg border border-white/10 cursor-pointer bg-transparent" />
                  <input value={(form as any)[key]} onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                    className="flex-1 glass border border-white/08 rounded-xl px-3 py-2 text-sm text-white font-mono bg-transparent" />
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={handleCreate}
              className="bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-bold px-5 py-2.5 rounded-xl text-sm cursor-plus-trigger">
              Create Kit
            </button>
            <button onClick={() => setCreating(false)}
              className="glass border border-white/08 text-gray-400 px-5 py-2.5 rounded-xl text-sm">
              Cancel
            </button>
          </div>
        </motion.div>
      )}

      {/* Kit cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {kits.map((kit, i) => (
          <motion.div key={kit.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className="glass rounded-2xl border border-white/06 overflow-hidden group hover:border-white/12 transition-all">
            {/* Color bar */}
            <div className="h-12 flex">
              <div className="flex-1" style={{ background: kit.primaryColor ?? '#00F3FF' }} />
              <div className="flex-1" style={{ background: kit.secondaryColor ?? '#8B5CF6' }} />
              <div className="w-12" style={{ background: kit.accentColor ?? '#FFFFFF', border: '1px solid rgba(255,255,255,0.1)' }} />
            </div>
            <div className="p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold"
                  style={{ background: kit.primaryColor ?? '#00F3FF', color: '#0A0A0A' }}>
                  {initials(kit.name)}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-white">{kit.name}</h3>
                    {kit.isDefault && (
                      <span className="text-xs font-mono text-cyan-neon bg-cyan-glow border border-cyan-neon/20 rounded-full px-2 py-0.5">Default</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500">{kit.fontHeading ?? 'Syne'}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {[{ label: 'Primary', color: kit.primaryColor }, { label: 'Secondary', color: kit.secondaryColor }, { label: 'Accent', color: kit.accentColor }].map(c => (
                  <div key={c.label} className="text-center">
                    <div className="w-full h-6 rounded-lg mb-1 border border-white/10" style={{ background: c.color ?? '#000' }} />
                    <p className="text-xs text-gray-600 font-mono">{c.color}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                {!kit.isDefault && (
                  <button onClick={() => handleSetDefault(kit.id)} disabled={isPending}
                    className="flex-1 glass border border-white/08 hover:border-cyan-neon/20 text-xs text-gray-400 hover:text-cyan-neon py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all disabled:opacity-50">
                    <Check size={11} /> Set Default
                  </button>
                )}
                <button onClick={() => handleDelete(kit.id)}
                  className="w-9 glass border border-white/08 hover:border-red-500/30 text-gray-500 hover:text-red-400 py-2 rounded-xl flex items-center justify-center transition-all">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          </motion.div>
        ))}

        {/* Empty create card */}
        <motion.button initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: kits.length * 0.06 }}
          onClick={() => setCreating(true)}
          className="glass rounded-2xl border border-dashed border-white/10 hover:border-cyan-neon/30 p-8 flex flex-col items-center justify-center gap-3 transition-all group cursor-plus-trigger min-h-[200px]">
          <div className="w-12 h-12 rounded-2xl glass border border-white/08 group-hover:border-cyan-neon/20 flex items-center justify-center transition-all">
            <Plus size={22} className="text-gray-600 group-hover:text-cyan-neon transition-colors" />
          </div>
          <div className="text-center">
            <p className="text-sm font-display font-semibold text-gray-400 group-hover:text-white transition-colors">Create Brand Kit</p>
            <p className="text-xs text-gray-600 mt-0.5">Colors, fonts, and logo</p>
          </div>
        </motion.button>
      </div>

      {kits.length === 0 && !creating && (
        <div className="glass rounded-2xl border border-white/05 p-5">
          <div className="flex items-center gap-2 mb-2">
            <Package size={16} className="text-violet-electric" />
            <h3 className="font-display font-semibold text-white text-sm">How Brand Kits work</h3>
          </div>
          <p className="text-xs text-gray-500 leading-relaxed">
            When generating a video, select a Brand Kit to automatically apply your colors and fonts. The AI also uses your kit to match your visual identity in generated scenes.
          </p>
        </div>
      )}
    </div>
  )
}