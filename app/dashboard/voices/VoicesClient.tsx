'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Mic, Upload, Play, Trash2, ExternalLink } from 'lucide-react'
import { deleteVoiceClone } from '@/lib/actions'
import type { VoiceClone } from '@/lib/db'
import toast from 'react-hot-toast'

const PRESET_VOICES = [
  { name: 'Sarah', style: 'Conversational', gender: 'Female', lang: 'EN' },
  { name: 'Marcus', style: 'Authoritative', gender: 'Male', lang: 'EN' },
  { name: 'Yuki', style: 'Energetic', gender: 'Female', lang: 'EN/JP' },
  { name: 'Carlos', style: 'Warm', gender: 'Male', lang: 'EN/ES' },
  { name: 'Emma', style: 'Professional', gender: 'Female', lang: 'EN/FR' },
  { name: 'Kai', style: 'Dynamic', gender: 'Neutral', lang: 'EN' },
]

interface Props { clones: VoiceClone[] }

export default function VoicesClient({ clones: initialClones }: Props) {
  const [clones, setClones] = useState(initialClones)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [cloneName, setCloneName] = useState('')
  const [previewId, setPreviewId] = useState<string | null>(null)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !cloneName.trim()) {
      toast.error('Please enter a name for your voice clone first.')
      return
    }

    setUploading(true)
    setUploadProgress(10)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('name', cloneName)

      // Progress simulation while uploading
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 15, 85))
      }, 600)

      const res = await fetch('/api/voices/clone', { method: 'POST', body: formData })
      clearInterval(progressInterval)

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error ?? 'Upload failed')
      }

      setUploadProgress(100)
      const clone = await res.json()
      setClones(prev => [clone, ...prev])
      setCloneName('')
      toast.success('Voice cloned successfully!')
    } catch (err: any) {
      toast.error(err.message ?? 'Voice cloning failed')
    } finally {
      setTimeout(() => { setUploading(false); setUploadProgress(0) }, 800)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this voice clone?')) return
    try {
      await deleteVoiceClone(id)
      setClones(prev => prev.filter(c => c.id !== id))
      toast.success('Voice clone deleted')
    } catch {
      toast.error('Failed to delete')
    }
  }

  const handlePreview = async (voiceId: string) => {
    setPreviewId(voiceId)
    try {
      const res = await fetch(`/api/voices/preview?voiceId=${voiceId}`)
      if (!res.ok) throw new Error()
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)
      audio.play()
      audio.onended = () => setPreviewId(null)
    } catch {
      toast.error('Preview unavailable')
      setPreviewId(null)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Voice Library</h1>
        <p className="text-gray-500 text-sm">Clone your voice or choose from AI presets. Powered by ElevenLabs.</p>
      </div>

      {/* Upload card */}
      <div className="glass-violet rounded-2xl p-6 border border-violet-electric/20">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-violet-glow border border-violet-electric/20 flex items-center justify-center">
            <Mic size={20} className="text-violet-electric" />
          </div>
          <div>
            <h2 className="font-display font-bold text-white">Clone Your Voice</h2>
            <p className="text-xs text-gray-500">Upload 10–30 seconds of clear speech (WAV or MP3)</p>
          </div>
        </div>

        {/* Name input */}
        <div className="mb-4">
          <label className="text-xs font-mono text-gray-500 mb-1 block">Clone Name</label>
          <input value={cloneName} onChange={e => setCloneName(e.target.value)}
            placeholder="e.g. Alex Professional"
            className="w-full glass border border-white/08 focus:border-violet-electric/30 rounded-xl px-4 py-2.5 text-sm text-white bg-transparent transition-all" />
        </div>

        {/* Drop zone */}
        <label className={`block border-2 border-dashed rounded-xl p-8 text-center mb-4 transition-colors ${uploading ? 'border-violet-electric/40 cursor-not-allowed' : 'border-violet-electric/20 hover:border-violet-electric/40 cursor-pointer'}`}>
          <Upload size={28} className="text-gray-600 mx-auto mb-3" />
          <p className="text-sm text-gray-400 mb-1">
            {uploading ? 'Cloning in progress…' : 'Drag & drop your audio file, or click to upload'}
          </p>
          <p className="text-xs text-gray-600 font-mono">WAV, MP3 · 10–30 seconds · Pro plan</p>
          <input type="file" className="hidden" accept="audio/*" disabled={uploading || !cloneName.trim()} onChange={handleUpload} />
        </label>

        {uploading && (
          <div className="mb-4">
            <div className="flex justify-between mb-1">
              <span className="text-xs text-gray-500 font-mono">Cloning your voice…</span>
              <span className="text-xs text-violet-electric font-mono">{uploadProgress}%</span>
            </div>
            <div className="h-1.5 bg-white/05 rounded-full overflow-hidden">
              <div className="h-full bg-violet-electric rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        <a href="https://elevenlabs.io" target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-400 transition-colors">
          <ExternalLink size={11} /> Powered by ElevenLabs
        </a>
      </div>

      {/* My clones */}
      {clones.length > 0 && (
        <div>
          <h2 className="font-display font-bold text-white mb-4">My Voice Clones</h2>
          <div className="space-y-3">
            {clones.map(c => (
              <div key={c.id} className="glass rounded-xl border border-white/06 p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-violet-glow border border-violet-electric/20 flex items-center justify-center flex-shrink-0">
                  <Mic size={18} className="text-violet-electric" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">{c.name}</p>
                  <p className="text-xs text-gray-600 font-mono">
                    {c.language ?? 'EN'} · {new Date(c.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => handlePreview(c.elevenLabsVoiceId)}
                    disabled={previewId === c.elevenLabsVoiceId}
                    className="w-8 h-8 glass rounded-lg flex items-center justify-center text-gray-500 hover:text-white border border-white/05 transition-all disabled:opacity-50">
                    {previewId === c.elevenLabsVoiceId
                      ? <div className="w-3 h-3 border border-violet-electric/50 border-t-violet-electric rounded-full animate-spin" />
                      : <Play size={13} />}
                  </button>
                  <button onClick={() => handleDelete(c.id)}
                    className="w-8 h-8 glass rounded-lg flex items-center justify-center text-gray-500 hover:text-red-400 border border-white/05 transition-all">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Preset voices */}
      <div>
        <h2 className="font-display font-bold text-white mb-4">Standard AI Voices</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {PRESET_VOICES.map((v, i) => (
            <motion.div key={v.name} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="glass rounded-xl border border-white/06 p-4 hover:border-white/12 transition-all group">
              <div className="flex items-center justify-between mb-2">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-neon/20 to-violet-electric/20 border border-white/10 flex items-center justify-center text-sm font-bold text-white">
                  {v.name[0]}
                </div>
                <button onClick={() => handlePreview(`preset_${v.name.toLowerCase()}`)}
                  className="w-7 h-7 glass rounded-lg flex items-center justify-center text-gray-500 hover:text-white border border-white/05 opacity-0 group-hover:opacity-100 transition-all">
                  <Play size={11} />
                </button>
              </div>
              <p className="text-sm font-semibold text-white">{v.name}</p>
              <p className="text-xs text-gray-500">{v.style} · {v.gender}</p>
              <p className="text-xs text-gray-700 font-mono mt-0.5">{v.lang}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}