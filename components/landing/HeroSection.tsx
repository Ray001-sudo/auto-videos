'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight, Play, Sparkles, Zap, Globe } from 'lucide-react'
import MagneticButton from '@/components/ui/MagneticButton'
import Link from 'next/link'

const TYPEWRITER_TEXTS = [
  'Marketing Videos',
  'Product Demos',
  'TikTok Ads',
  'Sales Funnels',
  'Brand Stories',
]

export default function HeroSection() {
  const [url, setUrl] = useState('')
  const [textIndex, setTextIndex] = useState(0)
  const [displayText, setDisplayText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const heroRef = useRef<HTMLDivElement>(null)
  const { scrollY } = useScroll()
  const y = useTransform(scrollY, [0, 600], [0, 120])

  // Typewriter effect
  useEffect(() => {
    const target = TYPEWRITER_TEXTS[textIndex]
    let timeout: ReturnType<typeof setTimeout>

    if (!isDeleting && displayText === target) {
      timeout = setTimeout(() => setIsDeleting(true), 2200)
    } else if (isDeleting && displayText === '') {
      setIsDeleting(false)
      setTextIndex(prev => (prev + 1) % TYPEWRITER_TEXTS.length)
    } else {
      const speed = isDeleting ? 40 : 80
      timeout = setTimeout(() => {
        setDisplayText(prev =>
          isDeleting ? prev.slice(0, -1) : target.slice(0, prev.length + 1)
        )
      }, speed)
    }

    return () => clearTimeout(timeout)
  }, [displayText, isDeleting, textIndex])

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!url) return
    window.location.href = `/auth?redirect=/dashboard&url=${encodeURIComponent(url)}`
  }

  return (
    <section ref={heroRef} className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-grid">
      {/* Aurora background */}
      <div className="absolute inset-0 bg-aurora opacity-60 animate-aurora" />

      {/* Radial fade overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,#0A0A0A_80%)]" />

      {/* Floating orbs */}
      <motion.div
        style={{ y }}
        className="absolute top-20 left-[10%] w-72 h-72 rounded-full blur-[80px] opacity-20"
        style={{ background: 'var(--cyan-neon)' }}
        animate={{ scale: [1, 1.2, 1] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-40 right-[10%] w-96 h-96 rounded-full blur-[100px] opacity-15"
        style={{ background: 'var(--violet-electric)' }}
        animate={{ scale: [1.2, 1, 1.2] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="relative z-10 container mx-auto px-4 text-center max-w-5xl pt-24">
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="inline-flex items-center gap-2 glass rounded-full px-4 py-2 mb-8 border border-cyan-neon/20"
        >
          <Sparkles size={14} className="text-cyan-neon" />
          <span className="text-xs font-mono text-cyan-neon tracking-widest uppercase">Powered by Google Veo 3.1 & Gemini Pro</span>
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-neon animate-pulse" />
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="font-display text-6xl md:text-7xl lg:text-8xl font-bold leading-[0.95] mb-6"
        >
          <span className="gradient-text-hero">Turn Any URL</span>
          <br />
          <span className="text-white">Into</span>{' '}
          <span className="relative">
            <span className="gradient-text-cyan">
              {displayText}
              <span className="inline-block w-[3px] h-[1em] bg-cyan-neon ml-1 animate-pulse align-middle" />
            </span>
          </span>
        </motion.h1>

        {/* Subheadline */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-12 font-body leading-relaxed"
        >
          Paste a product URL. Our AI extracts brand colors, copy, and images — then generates
          high-converting video ads in under 90 seconds.
        </motion.p>

        {/* Aurora URL Input */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="max-w-2xl mx-auto mb-6"
        >
          <form onSubmit={handleGenerate}>
            <div className="aurora-input-wrapper">
              <div className="glass rounded-2xl p-1.5 flex items-center gap-3 border border-white/10">
                <div className="flex items-center gap-2 pl-4">
                  <Globe size={18} className="text-gray-500 flex-shrink-0" />
                </div>
                <input
                  type="url"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  placeholder="https://your-product-url.com"
                  className="flex-1 bg-transparent text-white py-4 pr-2 text-base font-body focus:outline-none"
                />
                <MagneticButton
                  type="submit"
                  cursorType="plus"
                  className="flex-shrink-0 bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-display font-bold px-6 py-3.5 rounded-xl flex items-center gap-2 hover:shadow-glow-cyan transition-all duration-300 text-sm"
                >
                  Generate Free
                  <ArrowRight size={16} />
                </MagneticButton>
              </div>
            </div>
          </form>
          <p className="text-xs text-gray-600 mt-3 font-mono">
            No credit card required · 3 free videos · No watermark on Pro
          </p>
        </motion.div>

        {/* Social proof numbers */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.5 }}
          className="flex items-center justify-center gap-8 mb-16"
        >
          {[
            { num: '12,400+', label: 'Videos Generated' },
            { num: '98.2%', label: 'Satisfaction Rate' },
            { num: '< 90s', label: 'Generation Time' },
          ].map(stat => (
            <div key={stat.label} className="text-center">
              <p className="font-display text-2xl font-bold gradient-text-cyan">{stat.num}</p>
              <p className="text-xs text-gray-500 font-mono mt-0.5">{stat.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Hero Video Preview */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="relative max-w-4xl mx-auto"
        >
          <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-[0_40px_80px_rgba(0,0,0,0.6)]">
            {/* Mock video player */}
            <div className="aspect-video bg-charcoal-mid relative video-thumb flex items-center justify-center">
              {/* Grid overlay */}
              <div className="absolute inset-0 bg-grid opacity-30" />

              {/* Fake video content */}
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-glow via-transparent to-violet-glow" />

              {/* Demo content */}
              <div className="relative z-10 text-center">
                <div className="w-20 h-20 rounded-full glass border border-cyan-neon/30 flex items-center justify-center mx-auto mb-4 shadow-glow-cyan">
                  <Play size={32} className="text-cyan-neon ml-1" fill="currentColor" />
                </div>
                <p className="text-sm text-gray-400 font-mono">Sample: Nike Air Max Campaign</p>
                <p className="text-xs text-gray-600 font-mono mt-1">Generated in 67 seconds · 4K · 3 format variants</p>
              </div>

              {/* Bottom bar */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-charcoal-border">
                <div className="h-full w-1/3 bg-gradient-to-r from-cyan-neon to-violet-electric rounded-full" />
              </div>

              {/* Watermark example */}
              <div className="absolute top-3 right-3 glass rounded px-2 py-1 text-xs text-gray-500 font-mono border border-white/5">
                AutoVideo AI
              </div>
            </div>
          </div>

          {/* Glow under the card */}
          <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-3/4 h-16 bg-cyan-neon/10 blur-2xl rounded-full" />
        </motion.div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
      >
        <div className="w-px h-12 bg-gradient-to-b from-transparent to-cyan-neon/40" />
        <span className="text-xs text-gray-600 font-mono tracking-widest uppercase">Scroll</span>
      </motion.div>
    </section>
  )
}
