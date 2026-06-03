import { create } from 'zustand'

// ─── Generation Store ─────────────────────────────────────────────────────────
export type GenerationStep =
  | 'idle'
  | 'extracting'
  | 'analyzing'
  | 'scripting'
  | 'rendering'
  | 'assembling'
  | 'exporting'
  | 'done'
  | 'error'

export interface ScriptVariant {
  hook: string
  script: string
  scenes: string[]
  cta: string
}

export interface BrandData {
  brand_colors: string[]
  logo_url: string | null
  hero_images: string[]
  semantic_copy: {
    headline: string
    subheadline: string
    features: string[]
    testimonials: string[]
  }
  primary_cta: string
}

interface GenerationState {
  url: string
  useAvatar: boolean
  useVoiceClone: boolean
  selectedVoiceId: string | null
  selectedBrandKitId: string | null
  selectedFormats: string[]
  selectedVariant: 'emotional' | 'logical' | 'fomo' | null

  step: GenerationStep
  progress: number
  stepDetail: string

  brandData: BrandData | null
  scripts: {
    emotional: ScriptVariant
    logical: ScriptVariant
    fomo: ScriptVariant
  } | null
  videoId: string | null      // DB video ID
  videoUrl: string | null
  exportedFormats: Record<string, string>
  jobId: string | null
  error: string | null

  setUrl: (url: string) => void
  setUseAvatar: (v: boolean) => void
  setUseVoiceClone: (v: boolean) => void
  setSelectedVoiceId: (id: string | null) => void
  setSelectedBrandKitId: (id: string | null) => void
  setSelectedFormats: (formats: string[]) => void
  setSelectedVariant: (variant: 'emotional' | 'logical' | 'fomo') => void
  setStep: (step: GenerationStep, detail?: string, progress?: number) => void
  setBrandData: (data: BrandData) => void
  setScripts: (scripts: GenerationState['scripts']) => void
  setVideoId: (id: string) => void
  setVideoUrl: (url: string) => void
  setExportedFormats: (formats: Record<string, string>) => void
  setJobId: (id: string) => void
  setError: (error: string) => void
  reset: () => void
}

const initialState: Omit<
  GenerationState,
  | 'setUrl' | 'setUseAvatar' | 'setUseVoiceClone' | 'setSelectedVoiceId'
  | 'setSelectedBrandKitId' | 'setSelectedFormats' | 'setSelectedVariant'
  | 'setStep' | 'setBrandData' | 'setScripts' | 'setVideoId' | 'setVideoUrl'
  | 'setExportedFormats' | 'setJobId' | 'setError' | 'reset'
> = {
  url: '',
  useAvatar: false,
  useVoiceClone: false,
  selectedVoiceId: null,
  selectedBrandKitId: null,
  selectedFormats: ['16:9', '9:16', '1:1'],
  selectedVariant: null,
  step: 'idle',
  progress: 0,
  stepDetail: '',
  brandData: null,
  scripts: null,
  videoId: null,
  videoUrl: null,
  exportedFormats: {},
  jobId: null,
  error: null,
}

export const useGenerationStore = create<GenerationState>((set) => ({
  ...initialState,
  setUrl: (url) => set({ url }),
  setUseAvatar: (useAvatar) => set({ useAvatar }),
  setUseVoiceClone: (useVoiceClone) => set({ useVoiceClone }),
  setSelectedVoiceId: (selectedVoiceId) => set({ selectedVoiceId }),
  setSelectedBrandKitId: (selectedBrandKitId) => set({ selectedBrandKitId }),
  setSelectedFormats: (selectedFormats) => set({ selectedFormats }),
  setSelectedVariant: (selectedVariant) => set({ selectedVariant }),
  setStep: (step, stepDetail = '', progress) =>
    set((s) => ({ step, stepDetail, progress: progress ?? s.progress })),
  setBrandData: (brandData) => set({ brandData }),
  setScripts: (scripts) => set({ scripts }),
  setVideoId: (videoId) => set({ videoId }),
  setVideoUrl: (videoUrl) => set({ videoUrl }),
  setExportedFormats: (exportedFormats) => set({ exportedFormats }),
  setJobId: (jobId) => set({ jobId }),
  setError: (error) => set({ error, step: 'error' }),
  reset: () => set(initialState),
}))

// ─── Real-time video job polling ──────────────────────────────────────────────
export function pollVideoJob(videoId: string, onUpdate: (data: {
  status: string
  progress: number
  videoUrl?: string
  formats?: Record<string, string>
  error?: string
}) => void): () => void {
  let stopped = false
  let delay = 3000

  const poll = async () => {
    if (stopped) return
    try {
      const res = await fetch(`/api/generate?videoId=${videoId}`)
      if (!res.ok) throw new Error('Poll failed')
      const data = await res.json()
      onUpdate(data)
      if (data.status !== 'ready' && data.status !== 'failed') {
        // Exponential back-off capped at 8s
        delay = Math.min(delay * 1.2, 8000)
        setTimeout(poll, delay)
      }
    } catch {
      if (!stopped) setTimeout(poll, 5000)
    }
  }

  poll()
  return () => { stopped = true }
}