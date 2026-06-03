'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Play, X, ChevronRight } from 'lucide-react'

const TESTIMONIALS = [
  { name: 'Sarah K.', role: 'SaaS Founder', duration: '0:42', avatar: 'SK', color: 'cyan' },
  { name: 'Marcus D.', role: 'Growth Lead', duration: '0:58', avatar: 'MD', color: 'violet' },
  { name: 'Priya R.', role: 'Agency Owner', duration: '1:12', avatar: 'PR', color: 'cyan' },
]

export default function VideoTestimonialBubble() {
  const [expanded, setExpanded] = useState(false)
  const [playing, setPlaying] = useState<number | null>(null)

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className="glass rounded-2xl border border-white/10 overflow-hidden w-72 shadow-card"
          >
            <div className="px-4 py-3 border-b border-white/05 flex items-center justify-between">
              <span className="text-sm font-display font-semibold text-white">Customer Stories</span>
              <button onClick={() => setExpanded(false)} className="text-gray-500 hover:text-white transition-colors">
                <X size={16} />
              </button>
            </div>
            <div className="p-3 space-y-2">
              {TESTIMONIALS.map((t, i) => (
                <div
                  key={i}
                  onClick={() => setPlaying(playing === i ? null : i)}
                  className={`flex items-center gap-3 rounded-xl p-3 cursor-pointer transition-all duration-200 video-thumb ${
                    playing === i ? 'bg-white/08' : 'hover:bg-white/05'
                  }`}
                >
                  <div className={`relative w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center border ${
                    t.color === 'cyan' ? 'bg-cyan-glow border-cyan-neon/20' : 'bg-violet-glow border-violet-electric/20'
                  }`}>
                    <span className="text-xs font-bold text-white">{t.avatar}</span>
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br from-cyan-neon to-violet-electric flex items-center justify-center">
                      {playing === i ? (
                        <div className="flex gap-0.5">
                          <div className="w-0.5 h-2.5 bg-white rounded animate-pulse" />
                          <div className="w-0.5 h-2.5 bg-white rounded animate-pulse" style={{ animationDelay: '0.15s' }} />
                        </div>
                      ) : (
                        <Play size={8} fill="white" className="text-white ml-0.5" />
                      )}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{t.name}</p>
                    <p className="text-xs text-gray-500 truncate">{t.role}</p>
                  </div>
                  <span className="text-xs text-gray-600 font-mono flex-shrink-0">{t.duration}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main bubble trigger */}
      <motion.button
        onClick={() => setExpanded(!expanded)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="relative w-14 h-14 rounded-full bg-gradient-to-br from-cyan-neon to-violet-electric flex items-center justify-center shadow-glow-cyan video-thumb"
      >
        <Play size={20} fill="currentColor" className="text-charcoal ml-0.5" />
        {/* Ripple */}
        <span className="absolute inset-0 rounded-full bg-cyan-neon/20 animate-ping" />
        {/* Badge */}
        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-charcoal border-2 border-charcoal flex items-center justify-center">
          <span className="text-xs font-bold text-cyan-neon" style={{ fontSize: '9px' }}>3</span>
        </span>
      </motion.button>
    </div>
  )
}
