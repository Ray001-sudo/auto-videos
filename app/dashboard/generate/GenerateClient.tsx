'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Globe, Wand2, Film, Download, Check, Mic, Users,
  RefreshCw, ExternalLink, ToggleLeft, ToggleRight,
  Sparkles, AlertCircle,
} from 'lucide-react'
import MagneticButton from '@/components/ui/MagneticButton'
import { pollVideoJob } from '@/lib/store'
import type { BrandKit, VoiceClone } from '@/lib/db'
import Link from 'next/link'
import toast from 'react-hot-toast'

type Step = 'input' | 'extracting' | 'scripts' | 'rendering' | 'done' | 'error'

interface ScriptVariant {
  hook: string
  script: string
  scenes: string[]
  cta: string
}

interface Scripts {
  emotional: ScriptVariant
  logical: ScriptVariant
  fomo: ScriptVariant
}

// Ensure a variant always has all required fields
function normaliseVariant(raw: any): ScriptVariant {
  return {
    hook: raw?.hook ?? 'Discover something new',
    script: raw?.script ?? '',
    scenes: Array.isArray(raw?.scenes) ? raw.scenes : [],
    cta: raw?.cta ?? 'Try it now',
  }
}

function normaliseScripts(raw: any): Scripts | null {
  if (!raw || typeof raw !== 'object') return null
  // Handle case where Gemini wraps response in an extra key
  const data = raw.emotional || raw.logical || raw.fomo ? raw : Object.values(raw)[0] ?? raw
  if (!data?.emotional && !data?.logical && !data?.fomo) return null
  return {
    emotional: normaliseVariant(data.emotional),
    logical: normaliseVariant(data.logical),
    fomo: normaliseVariant(data.fomo),
  }
}

const STEP_LABELS = ['URL', 'Extract', 'Script', 'Render', 'Done']

const EXTRACT_STEPS = [
  { label: 'Scanning URL', detail: 'Firecrawl extracting brand data…' },
  { label: 'Analyzing Brand', detail: 'Detecting colors, logo, copy…' },
  { label: 'Writing Scripts', detail: 'Gemini generating 3 A/B variants…' },
]

const HOOK_COLORS: Record<string, string> = {
  emotional: 'text-pink-400 border-pink-400/30 bg-pink-400/10',
  logical: 'text-blue-400 border-blue-400/30 bg-blue-400/10',
  fomo: 'text-orange-400 border-orange-400/30 bg-orange-400/10',
}

interface Props {
  initialUrl: string
  brandKits: BrandKit[]
  voiceClones: VoiceClone[]
}

export default function GenerateClient({ initialUrl, brandKits, voiceClones }: Props) {
  const [step, setStep] = useState<Step>('input')
  const [url, setUrl] = useState(initialUrl)
  const [useAvatar, setUseAvatar] = useState(false)
  const [useVoiceClone, setUseVoiceClone] = useState(false)
  const [selectedVoiceId, setSelectedVoiceId] = useState<string | null>(null)
  const [selectedBrandKitId, setSelectedBrandKitId] = useState<string | null>(null)
  const [selectedFormats, setSelectedFormats] = useState(['16:9', '9:16', '1:1'])
  const [selectedVariant, setSelectedVariant] = useState<'emotional' | 'logical' | 'fomo' | null>(null)

  const [extractProgress, setExtractProgress] = useState(0)
  const [renderProgress, setRenderProgress] = useState(0)
  const [renderDetail, setRenderDetail] = useState('')

  const [brandData, setBrandData] = useState<Record<string, unknown> | null>(null)
  const [scripts, setScripts] = useState<Scripts | null>(null)
  const [videoId, setVideoId] = useState<string | null>(null)
  const [exportedFormats, setExportedFormats] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  // ── Animate extract progress bar while waiting ────────────────────────────
  const simulateExtractProgress = () => {
    let p = 0
    const iv = setInterval(() => {
      p += Math.random() * 12
      if (p >= 90) { clearInterval(iv); return }
      setExtractProgress(Math.min(p, 90))
    }, 700)
    return () => clearInterval(iv)
  }

  // ── Phase 1 ───────────────────────────────────────────────────────────────
  const startExtraction = async () => {
    if (!url.trim()) return
    setStep('extracting')
    setExtractProgress(0)
    setError(null)

    const stopSim = simulateExtractProgress()

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'extract', url, brandKitId: selectedBrandKitId }),
      })

      stopSim()

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `Server error ${res.status}`)
      }

      const data = await res.json()

      const normalisedScripts = normaliseScripts(data.scripts)
      if (!normalisedScripts) {
        throw new Error('AI could not generate scripts for this URL. Please try a different page.')
      }

      setExtractProgress(100)
      setBrandData(data.brandData ?? {})
      setScripts(normalisedScripts)
      setStep('scripts')
    } catch (err: any) {
      stopSim()
      setError(err.message ?? 'Extraction failed. Please check the URL and try again.')
      setStep('error')
    }
  }

  // ── Phase 2 ───────────────────────────────────────────────────────────────
  const startGeneration = async () => {
    if (!selectedVariant || !scripts) return
    setStep('rendering')
    setRenderProgress(5)
    setRenderDetail('Starting video synthesis…')

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          url,
          scriptVariant: selectedVariant,
          script: scripts[selectedVariant],
          brandData,
          useAvatar,
          useVoiceClone,
          voiceId: selectedVoiceId,
          brandKitId: selectedBrandKitId,
          formats: selectedFormats,
        }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `Server error ${res.status}`)
      }

      const { videoId: newVideoId } = await res.json()
      setVideoId(newVideoId)

      // Poll DB for progress updates
      const stopPolling = pollVideoJob(newVideoId, update => {
        setRenderProgress(update.progress)
        setRenderDetail(update.status ?? '')

        if (update.status === 'ready') {
          setExportedFormats((update.formats as Record<string, string>) ?? {})
          setStep('done')
          stopPolling()
        }
        if (update.status === 'failed') {
          setError(update.error ?? 'Video generation failed. Please try again.')
          setStep('error')
          stopPolling()
        }
      })
    } catch (err: any) {
      setError(err.message ?? 'Generation failed.')
      setStep('error')
    }
  }

  const reset = () => {
    setStep('input')
    setSelectedVariant(null)
    setBrandData(null)
    setScripts(null)
    setVideoId(null)
    setExportedFormats({})
    setExtractProgress(0)
    setRenderProgress(0)
    setRenderDetail('')
    setError(null)
  }

  const toggleFormat = (f: string) =>
    setSelectedFormats(prev =>
      prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f]
    )

  const stepIndex = (['input', 'extracting', 'scripts', 'rendering', 'done'] as Step[]).indexOf(step)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Generate Video</h1>
        <p className="text-gray-500 text-sm">
          Paste a URL and let AI create your marketing video.
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2 flex-wrap">
        {STEP_LABELS.map((label, i) => {
          const isDone = stepIndex > i
          const isCurrent = stepIndex === i
          return (
            <div key={label} className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                  isDone
                    ? 'bg-cyan-neon text-charcoal'
                    : isCurrent
                    ? 'border-2 border-cyan-neon text-cyan-neon'
                    : 'border border-white/15 text-gray-600'
                }`}
              >
                {isDone ? <Check size={13} /> : i + 1}
              </div>
              <span
                className={`text-xs font-mono hidden sm:block ${
                  isCurrent ? 'text-white' : 'text-gray-600'
                }`}
              >
                {label}
              </span>
              {i < STEP_LABELS.length - 1 && (
                <div className="w-6 h-px bg-white/10 hidden sm:block" />
              )}
            </div>
          )
        })}
      </div>

      <AnimatePresence mode="wait">

        {/* ── INPUT ──────────────────────────────────────────────────────── */}
        {step === 'input' && (
          <motion.div
            key="input"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-5"
          >
            <div className="glass rounded-2xl p-6 border border-white/06">
              <h2 className="font-display font-bold text-white mb-4">
                1. Enter Product URL
              </h2>

              {/* URL input */}
              <div className="aurora-input-wrapper mb-5">
                <div className="glass rounded-xl p-1 flex items-center gap-3 border border-white/08">
                  <Globe size={16} className="ml-3 text-gray-600 flex-shrink-0" />
                  <input
                    type="url"
                    value={url}
                    onChange={e => setUrl(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && url && startExtraction()}
                    placeholder="https://your-product-page.com"
                    className="flex-1 bg-transparent py-3 text-sm text-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                <div className="glass rounded-xl p-4 border border-white/05">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <Users size={15} className="text-violet-electric" />
                      <span className="text-sm font-semibold text-white">
                        AI Spokesperson
                      </span>
                    </div>
                    <button type="button" onClick={() => setUseAvatar(v => !v)}>
                      {useAvatar
                        ? <ToggleRight size={24} className="text-cyan-neon" />
                        : <ToggleLeft size={24} className="text-gray-600" />}
                    </button>
                  </div>
                  <p className="text-xs text-gray-500">
                    HeyGen avatar narrates your script (Pro)
                  </p>
                </div>

                <div className="glass rounded-xl p-4 border border-white/05">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <Mic size={15} className="text-violet-electric" />
                      <span className="text-sm font-semibold text-white">Voice Clone</span>
                    </div>
                    <button type="button" onClick={() => setUseVoiceClone(v => !v)}>
                      {useVoiceClone
                        ? <ToggleRight size={24} className="text-cyan-neon" />
                        : <ToggleLeft size={24} className="text-gray-600" />}
                    </button>
                  </div>
                  {useVoiceClone && voiceClones.length > 0 && (
                    <select
                      value={selectedVoiceId ?? ''}
                      onChange={e => setSelectedVoiceId(e.target.value || null)}
                      className="w-full mt-2 glass border border-white/08 rounded-lg px-2 py-1.5 text-xs text-white bg-transparent"
                    >
                      <option value="">Select voice…</option>
                      {voiceClones.map(v => (
                        <option key={v.id} value={v.elevenLabsVoiceId}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {useVoiceClone && voiceClones.length === 0 && (
                    <p className="text-xs text-yellow-400 mt-1">
                      No clones yet.{' '}
                      <Link href="/dashboard/voices" className="underline">
                        Add one →
                      </Link>
                    </p>
                  )}
                </div>
              </div>

              {/* Brand kit */}
              {brandKits.length > 0 && (
                <div className="mb-5">
                  <label className="text-xs font-mono text-gray-500 mb-2 block">
                    Brand Kit (optional)
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setSelectedBrandKitId(null)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-mono transition-all ${
                        !selectedBrandKitId
                          ? 'border-white/20 text-white bg-white/08'
                          : 'glass border-white/08 text-gray-500 hover:border-white/15'
                      }`}
                    >
                      None
                    </button>
                    {brandKits.map(kit => (
                      <button
                        key={kit.id}
                        type="button"
                        onClick={() => setSelectedBrandKitId(kit.id)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-mono transition-all flex items-center gap-1.5 ${
                          selectedBrandKitId === kit.id
                            ? 'border-cyan-neon/40 bg-cyan-glow text-cyan-neon'
                            : 'glass border-white/08 text-gray-500 hover:border-white/15'
                        }`}
                      >
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ background: kit.primaryColor ?? '#00F3FF' }}
                        />
                        {kit.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Format selector */}
              <div className="mb-6">
                <label className="text-xs font-mono text-gray-500 mb-2 block">
                  Export Formats
                </label>
                <div className="flex gap-3">
                  {[
                    { f: '16:9', label: 'YouTube' },
                    { f: '9:16', label: 'TikTok' },
                    { f: '1:1', label: 'Instagram' },
                  ].map(({ f, label }) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => toggleFormat(f)}
                      className={`flex-1 py-2.5 rounded-xl border text-xs font-mono transition-all ${
                        selectedFormats.includes(f)
                          ? 'border-cyan-neon/40 bg-cyan-glow text-cyan-neon'
                          : 'glass border-white/08 text-gray-500 hover:border-white/15'
                      }`}
                    >
                      {f}
                      <br />
                      <span className="text-gray-600">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <MagneticButton
                onClick={startExtraction}
                disabled={!url.trim()}
                cursorType="plus"
                className="w-full bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-display font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:shadow-glow-cyan transition-all disabled:opacity-40 text-sm"
              >
                <Wand2 size={16} /> Extract &amp; Analyze URL
              </MagneticButton>
            </div>
          </motion.div>
        )}

        {/* ── EXTRACTING + SCRIPTS ───────────────────────────────────────── */}
        {(step === 'extracting' || step === 'scripts') && (
          <motion.div
            key="extracting"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-5"
          >
            {/* Progress card */}
            <div className="glass rounded-2xl p-6 border border-cyan-neon/15">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-bold text-white">Analyzing Your URL</h2>
                <span className="font-mono text-sm text-cyan-neon">
                  {step === 'scripts' ? 100 : Math.round(extractProgress)}%
                </span>
              </div>
              <div className="h-2 bg-white/05 rounded-full mb-5 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-cyan-neon to-violet-electric rounded-full progress-glow"
                  animate={{ width: step === 'scripts' ? '100%' : `${extractProgress}%` }}
                  transition={{ duration: 0.6 }}
                />
              </div>
              <div className="space-y-2.5">
                {EXTRACT_STEPS.map((s, i) => {
                  const done =
                    step === 'scripts' || i < Math.floor((extractProgress / 100) * 3)
                  const current =
                    step === 'extracting' && i === Math.floor((extractProgress / 100) * 3)
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-3 text-sm transition-all duration-300 ${
                        done ? 'text-white' : current ? 'text-cyan-neon' : 'text-gray-600'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                          done
                            ? 'bg-cyan-neon/20'
                            : current
                            ? 'border border-cyan-neon'
                            : 'border border-white/10'
                        }`}
                      >
                        {done ? (
                          <Check size={10} className="text-cyan-neon" />
                        ) : current ? (
                          <div className="w-1.5 h-1.5 bg-cyan-neon rounded-full animate-pulse" />
                        ) : null}
                      </div>
                      <span>{s.label}</span>
                      {current && (
                        <span className="text-xs text-gray-500 font-mono">{s.detail}</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Extracted brand preview */}
            {brandData && step === 'scripts' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass rounded-2xl p-5 border border-white/06"
              >
                <h3 className="font-display font-semibold text-white mb-3 text-sm flex items-center gap-2">
                  <Sparkles size={14} className="text-cyan-neon" />
                  Extracted Brand Data
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                  {Array.isArray((brandData as any).brand_colors) &&
                    (brandData as any).brand_colors.length > 0 && (
                      <div className="glass rounded-lg px-3 py-2">
                        <span className="text-gray-500">brand_colors</span>
                        <div className="flex gap-1.5 mt-1">
                          {((brandData as any).brand_colors as string[])
                            .slice(0, 5)
                            .map((c: string) => (
                              <div
                                key={c}
                                className="w-5 h-5 rounded-full border border-white/10"
                                style={{ background: c }}
                                title={c}
                              />
                            ))}
                        </div>
                      </div>
                    )}
                  {(brandData as any).semantic_copy?.headline && (
                    <div className="glass rounded-lg px-3 py-2 col-span-2">
                      <span className="text-gray-500">headline</span>
                      <p className="text-white mt-1 line-clamp-2">
                        {(brandData as any).semantic_copy.headline}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Script selection */}
            {step === 'scripts' && scripts && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <h2 className="font-display font-bold text-white mb-4 flex items-center gap-2">
                  <Wand2 size={18} className="text-violet-electric" />
                  Choose Your Script Hook
                </h2>
                <div className="space-y-3">
                  {(['emotional', 'logical', 'fomo'] as const).map(variant => {
                    const s = scripts[variant]
                    return (
                      <div
                        key={variant}
                        onClick={() => setSelectedVariant(variant)}
                        className={`glass rounded-2xl p-5 border cursor-pointer transition-all duration-200 ${
                          selectedVariant === variant
                            ? 'border-cyan-neon/40 bg-cyan-glow'
                            : 'border-white/06 hover:border-white/15'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
                              selectedVariant === variant
                                ? 'border-cyan-neon bg-cyan-neon'
                                : 'border-white/20'
                            }`}
                          >
                            {selectedVariant === variant && (
                              <div className="w-2 h-2 rounded-full bg-charcoal" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <span
                                className={`text-xs font-mono px-2 py-0.5 rounded-full border capitalize ${HOOK_COLORS[variant]}`}
                              >
                                {variant}
                              </span>
                            </div>
                            {/* Guard: only render if hook exists */}
                            {s.hook && (
                              <p className="text-sm font-semibold text-white mb-1">
                                "{s.hook}"
                              </p>
                            )}
                            {s.script && (
                              <p className="text-xs text-gray-500 line-clamp-2">
                                {s.script}
                              </p>
                            )}
                            {s.scenes.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {s.scenes.slice(0, 3).map((scene, j) => (
                                  <span
                                    key={j}
                                    className="text-xs text-gray-600 bg-white/04 rounded px-2 py-0.5 border border-white/04"
                                  >
                                    Scene {j + 1}: {scene.substring(0, 38)}…
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <MagneticButton
                  onClick={startGeneration}
                  disabled={!selectedVariant}
                  cursorType="plus"
                  className="w-full mt-4 bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-display font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:shadow-glow-cyan transition-all disabled:opacity-40 text-sm"
                >
                  <Film size={16} />
                  Generate with{' '}
                  {selectedVariant
                    ? selectedVariant.charAt(0).toUpperCase() + selectedVariant.slice(1)
                    : '…'}{' '}
                  Hook
                </MagneticButton>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* ── RENDERING ─────────────────────────────────────────────────── */}
        {step === 'rendering' && (
          <motion.div
            key="rendering"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="glass rounded-2xl p-8 border border-violet-electric/20 text-center"
          >
            <div className="w-20 h-20 rounded-full glass-violet border border-violet-electric/30 flex items-center justify-center mx-auto mb-6">
              <Film size={32} className="text-violet-electric animate-pulse" />
            </div>
            <h2 className="font-display text-2xl font-bold text-white mb-2">
              Rendering Your Video
            </h2>
            <p className="text-gray-400 text-sm mb-8">
              Google Veo 3.1 is synthesizing your scenes. This typically takes 60–90 seconds.
            </p>
            <div className="max-w-sm mx-auto">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-500 font-mono">Progress</span>
                <span className="text-xs text-violet-electric font-mono">
                  {renderProgress}%
                </span>
              </div>
              <div className="h-2 bg-white/05 rounded-full overflow-hidden mb-3">
                <motion.div
                  className="h-full bg-gradient-to-r from-violet-electric to-cyan-neon rounded-full progress-glow"
                  animate={{ width: `${renderProgress}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              {renderDetail && (
                <p className="text-xs text-gray-500 font-mono capitalize">{renderDetail}</p>
              )}
            </div>
          </motion.div>
        )}

        {/* ── DONE ──────────────────────────────────────────────────────── */}
        {step === 'done' && (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-5"
          >
            <div className="glass-cyan rounded-2xl p-6 border border-cyan-neon/20 text-center">
              <div className="w-16 h-16 rounded-full bg-cyan-glow border border-cyan-neon/30 flex items-center justify-center mx-auto mb-4 shadow-glow-cyan">
                <Check size={28} className="text-cyan-neon" />
              </div>
              <h2 className="font-display text-2xl font-bold text-white mb-1">
                Your Video is Ready!
              </h2>
              <p className="text-gray-400 text-sm">
                {Object.keys(exportedFormats).length} format
                {Object.keys(exportedFormats).length !== 1 ? 's' : ''} ready to download
              </p>
            </div>

            {/* Format download cards */}
            <div
              className={`grid gap-4 ${
                Object.keys(exportedFormats).length > 1
                  ? 'grid-cols-3'
                  : 'grid-cols-1 max-w-xs mx-auto'
              }`}
            >
              {Object.entries(exportedFormats).map(([format, dlUrl]) => (
                <div
                  key={format}
                  className="glass rounded-2xl p-4 border border-white/06 text-center hover:border-cyan-neon/20 transition-all"
                >
                  <div className="aspect-video bg-charcoal-mid rounded-xl mb-3 flex items-center justify-center relative overflow-hidden video-thumb">
                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-neon/10 to-violet-electric/10" />
                    {dlUrl && (
                      <video
                        src={dlUrl}
                        className="absolute inset-0 w-full h-full object-cover"
                        muted
                        playsInline
                      />
                    )}
                  </div>
                  <p className="text-xs font-mono text-gray-400 mb-2">{format}</p>
                  {dlUrl && (
                    <a
                      href={dlUrl}
                      download
                      className="w-full glass border border-white/08 hover:border-cyan-neon/30 text-xs text-gray-300 hover:text-white py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Download size={11} /> Download
                    </a>
                  )}
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={reset}
                className="flex-1 glass border border-white/08 hover:border-white/15 text-gray-300 hover:text-white py-3 rounded-xl text-sm font-display font-semibold flex items-center justify-center gap-2 transition-all"
              >
                <RefreshCw size={15} /> Generate Another
              </button>
              {videoId && (
                <Link
                  href={`/dashboard/videos`}
                  className="flex-1 glass-violet border border-violet-electric/20 text-violet-electric py-3 rounded-xl text-sm font-display font-semibold flex items-center justify-center gap-2 transition-all hover:bg-violet-electric/10"
                >
                  <ExternalLink size={15} /> View in Library
                </Link>
              )}
            </div>
          </motion.div>
        )}

        {/* ── ERROR ─────────────────────────────────────────────────────── */}
        {step === 'error' && (
          <motion.div
            key="error"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass rounded-2xl p-8 border border-red-500/20 text-center"
          >
            <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={28} className="text-red-400" />
            </div>
            <h2 className="font-display text-xl font-bold text-white mb-2">
              Generation Failed
            </h2>
            <p className="text-gray-400 text-sm mb-6 max-w-sm mx-auto">
              {error ?? 'Something went wrong. Please try again.'}
            </p>
            <button
              onClick={reset}
              className="glass border border-white/10 hover:border-white/20 text-gray-300 hover:text-white py-2.5 px-6 rounded-xl text-sm font-display font-semibold flex items-center justify-center gap-2 transition-all mx-auto"
            >
              <RefreshCw size={15} /> Try Again
            </button>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  )
}