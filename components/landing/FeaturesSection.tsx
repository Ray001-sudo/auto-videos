'use client'

import { useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Cpu, Palette, Globe, Users, Layers, Zap, Mic, Shield, BarChart2, Wand2, Video, Download
} from 'lucide-react'

const BENTO_ITEMS = [
  {
    icon: Globe,
    title: 'URL Intelligence Engine',
    description: 'Powered by Firecrawl — extracts brand colors, logo, hero images, headlines, and testimonials automatically.',
    colSpan: 'col-span-12 md:col-span-5',
    rowSpan: 'row-span-2',
    variant: 'cyan',
    size: 'large',
  },
  {
    icon: Cpu,
    title: 'Gemini AI Director',
    description: '3 hook variants: Emotional, Logical & FOMO.',
    colSpan: 'col-span-12 md:col-span-4',
    variant: 'violet',
    size: 'small',
  },
  {
    icon: Video,
    title: 'Google Veo 3.1',
    description: 'State-of-the-art video synthesis engine.',
    colSpan: 'col-span-12 md:col-span-3',
    variant: 'default',
    size: 'small',
  },
  {
    icon: Layers,
    title: 'Social Pack',
    description: 'Auto-renders TikTok 9:16, Instagram 1:1, and YouTube 16:9 with safe-zone text checking.',
    colSpan: 'col-span-12 md:col-span-4',
    variant: 'default',
    size: 'medium',
  },
  {
    icon: Users,
    title: 'AI Digital Spokesperson',
    description: 'HeyGen-powered avatar that narrates your script in 40+ languages.',
    colSpan: 'col-span-12 md:col-span-4',
    variant: 'violet',
    size: 'medium',
  },
  {
    icon: Mic,
    title: 'Voice Cloning',
    description: 'Upload 10 seconds of your voice. ElevenLabs clones it for every video.',
    colSpan: 'col-span-12 md:col-span-4',
    variant: 'cyan',
    size: 'medium',
  },
  {
    icon: Palette,
    title: 'Brand Kits',
    description: 'Save colors, fonts, and logos. Apply to any video in one click.',
    colSpan: 'col-span-12 md:col-span-3',
    variant: 'default',
    size: 'small',
  },
  {
    icon: Zap,
    title: 'Hotspot Overlays',
    description: 'Interactive "Buy Now" buttons embedded in HTML5 video player.',
    colSpan: 'col-span-12 md:col-span-4',
    variant: 'cyan',
    size: 'small',
  },
  {
    icon: BarChart2,
    title: 'Bulk Processing',
    description: 'Upload a CSV of URLs and process 50+ videos simultaneously.',
    colSpan: 'col-span-12 md:col-span-5',
    variant: 'violet',
    size: 'small',
  },
]

const VARIANT_STYLES: Record<string, string> = {
  default: 'glass border border-white/08',
  cyan: 'glass-cyan',
  violet: 'glass-violet',
}

const ICON_STYLES: Record<string, string> = {
  default: 'text-gray-300 bg-white/05',
  cyan: 'text-cyan-neon bg-cyan-glow',
  violet: 'text-violet-electric bg-violet-glow',
}

export default function FeaturesSection() {
  return (
    <section id="features" className="py-32 relative">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Section header */}
        <div className="text-center mb-16" data-aos="fade-up">
          <span className="text-xs font-mono text-cyan-neon tracking-widest uppercase border border-cyan-neon/30 rounded-full px-4 py-1.5 inline-block mb-4">
            The Full Stack
          </span>
          <h2 className="font-display text-5xl md:text-6xl font-bold text-white mb-4">
            Every Tool a{' '}
            <span className="gradient-text-violet">Market Leader</span> Needs
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            From URL to viral video — the entire production pipeline in one platform.
          </p>
        </div>

        {/* Bento grid */}
        <div className="grid grid-cols-12 gap-4">
          {BENTO_ITEMS.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.06 }}
              className={`${item.colSpan} ${item.rowSpan || ''} ${VARIANT_STYLES[item.variant]} rounded-2xl p-6 transition-all duration-300 hover:shadow-card-hover hover:-translate-y-1 group`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${ICON_STYLES[item.variant]} transition-transform group-hover:scale-110 duration-300`}>
                <item.icon size={20} />
              </div>

              <h3 className={`font-display font-bold mb-2 ${item.size === 'large' ? 'text-2xl' : 'text-lg'}`}>
                {item.title}
              </h3>
              <p className={`text-gray-400 leading-relaxed ${item.size === 'large' ? 'text-base' : 'text-sm'}`}>
                {item.description}
              </p>

              {item.size === 'large' && (
                <div className="mt-6 space-y-2">
                  {['brand_colors: ["#0A0A0A", "#00F3FF"]', 'logo_url: "https://..."', 'semantic_copy: {...}', 'hero_images: [...]'].map(line => (
                    <div key={line} className="glass rounded-lg px-3 py-2">
                      <code className="text-xs font-mono text-cyan-neon">{line}</code>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
