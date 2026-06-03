'use client'

import { motion } from 'framer-motion'
import { Globe, Wand2, Film, Download } from 'lucide-react'

const STEPS = [
  {
    num: '01',
    icon: Globe,
    title: 'Paste Any URL',
    description: 'Drop a product page, landing page, or e-commerce listing. Our Firecrawl engine extracts everything — colors, copy, images, brand identity.',
    color: 'cyan',
  },
  {
    num: '02',
    icon: Wand2,
    title: 'AI Writes Your Script',
    description: 'Gemini 1.5 Pro analyzes your brand and generates 3 A/B hook variations: Emotional, Logical, and FOMO. Choose or combine.',
    color: 'violet',
  },
  {
    num: '03',
    icon: Film,
    title: 'Video Is Synthesized',
    description: 'Google Veo 3.1 renders cinematic scenes. Shotstack assembles layers, adds your voice clone, and drops in an AI spokesperson.',
    color: 'cyan',
  },
  {
    num: '04',
    icon: Download,
    title: 'Export All Formats',
    description: 'Download TikTok, Instagram, and YouTube formats simultaneously. Add interactive hotspots and clickable CTAs before publishing.',
    color: 'violet',
  },
]

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-charcoal-mid/30 to-transparent" />

      <div className="container mx-auto px-4 max-w-6xl relative">
        <div className="text-center mb-20" data-aos="fade-up">
          <span className="text-xs font-mono text-violet-electric tracking-widest uppercase border border-violet-electric/30 rounded-full px-4 py-1.5 inline-block mb-4">
            The Process
          </span>
          <h2 className="font-display text-5xl md:text-6xl font-bold text-white mb-4">
            From URL to{' '}
            <span className="gradient-text-cyan">Viral Video</span>
            <br />in 4 Steps
          </h2>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
          {/* Connecting line (desktop) */}
          <div className="hidden md:block absolute top-1/2 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-y-1/2" />

          {STEPS.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.15 }}
              className={`glass rounded-2xl p-8 relative overflow-hidden group hover:-translate-y-1 transition-all duration-300 ${
                step.color === 'cyan' ? 'hover:border-cyan-neon/30' : 'hover:border-violet-electric/30'
              } border border-white/05`}
            >
              {/* Step number watermark */}
              <span className="absolute top-4 right-6 font-display text-7xl font-bold text-white/04 select-none">
                {step.num}
              </span>

              {/* Icon */}
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-all duration-300 group-hover:scale-110 ${
                step.color === 'cyan'
                  ? 'bg-cyan-glow border border-cyan-neon/20'
                  : 'bg-violet-glow border border-violet-electric/20'
              }`}>
                <step.icon size={24} className={step.color === 'cyan' ? 'text-cyan-neon' : 'text-violet-electric'} />
              </div>

              <h3 className="font-display text-2xl font-bold text-white mb-3">{step.title}</h3>
              <p className="text-gray-400 leading-relaxed">{step.description}</p>

              {/* Bottom accent */}
              <div className={`absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent ${
                step.color === 'cyan' ? 'via-cyan-neon/40' : 'via-violet-electric/40'
              } to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
            </motion.div>
          ))}
        </div>

        {/* Time badge */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="mt-12 text-center"
        >
          <div className="inline-flex items-center gap-3 glass-cyan rounded-full px-6 py-3 border border-cyan-neon/20">
            <div className="w-2 h-2 rounded-full bg-cyan-neon animate-pulse" />
            <span className="font-mono text-sm text-cyan-neon">Average generation time: <strong>67 seconds</strong></span>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
