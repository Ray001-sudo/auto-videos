'use client'

import { motion } from 'framer-motion'
import { Star, Quote } from 'lucide-react'

const REVIEWS = [
  {
    name: 'Sarah K.',
    role: 'SaaS Founder, Acme Corp',
    avatar: 'SK',
    stars: 5,
    text: 'I generated 12 product demo videos in one afternoon. Our conversion rate jumped 34% the following week. AutoVideo AI is insane.',
    highlight: 'conversion rate jumped 34%',
  },
  {
    name: 'Marcus D.',
    role: 'Head of Growth, TechLaunch',
    avatar: 'MD',
    stars: 5,
    text: 'The voice cloning feature is unreal. I uploaded 10 seconds of my voice and now all our videos sound like me — without me lifting a finger.',
    highlight: 'voice cloning feature is unreal',
  },
  {
    name: 'Priya R.',
    role: 'Agency Owner, PixelForge',
    avatar: 'PR',
    stars: 5,
    text: 'We white-label AutoVideo AI for our clients. The bulk CSV processing lets us handle 50 URLs in a single batch. We 10x-ed our capacity.',
    highlight: '10x-ed our capacity',
  },
  {
    name: 'James L.',
    role: 'E-commerce, Glow Beauty',
    avatar: 'JL',
    stars: 5,
    text: 'Dropped our product URL and got a stunning 4K TikTok ad in 90 seconds. The AI literally matched our brand colors perfectly.',
    highlight: '4K TikTok ad in 90 seconds',
  },
  {
    name: 'Chen W.',
    role: 'Marketing Director, Veloxa',
    avatar: 'CW',
    stars: 5,
    text: "The 3 script variants are gold. The FOMO hook outperformed our human-written copy by 2x in every A/B test we've run.",
    highlight: 'outperformed by 2x',
  },
  {
    name: 'Amira T.',
    role: 'Content Creator, 2.1M followers',
    avatar: 'AT',
    stars: 5,
    text: 'I use this every week for brand partnerships. The AI spokesperson feature saves me hours of filming. Pure magic.',
    highlight: 'saves me hours',
  },
  {
    name: 'Roberto M.',
    role: 'CMO, FinTrack',
    avatar: 'RM',
    stars: 5,
    text: 'The interactive hotspot feature is brilliant. We embed "Start Free Trial" buttons directly in our video ads. CTR went up 41%.',
    highlight: 'CTR went up 41%',
  },
  {
    name: 'Lisa N.',
    role: 'Product Manager, CloudStack',
    avatar: 'LN',
    stars: 5,
    text: 'Setup took 3 minutes. First video was better than anything our $5k/month video agency produced. Cancelled that retainer immediately.',
    highlight: 'better than our $5k/month agency',
  },
  {
    name: 'Tom S.',
    role: 'Indie Developer, BuildFast',
    avatar: 'TS',
    stars: 5,
    text: "On the free trial and already addicted. The Emotional hook variant for my SaaS landing page gave me chills. Upgrading to Pro today.",
    highlight: 'gave me chills',
  },
]

function ReviewCard({ review }: { review: typeof REVIEWS[0] }) {
  return (
    <div className="glass rounded-2xl p-6 mb-4 border border-white/05 hover:border-white/10 transition-all duration-300 break-inside-avoid">
      <div className="flex items-center gap-1 mb-3">
        {Array.from({ length: review.stars }).map((_, i) => (
          <Star key={i} size={13} className="text-yellow-400" fill="currentColor" />
        ))}
      </div>
      <p className="text-gray-300 text-sm leading-relaxed mb-4">
        "{review.text.split(review.highlight).map((part, i, arr) => (
          <span key={i}>
            {part}
            {i < arr.length - 1 && (
              <span className="text-cyan-neon font-medium">{review.highlight}</span>
            )}
          </span>
        ))}"
      </p>
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-neon/20 to-violet-electric/20 border border-white/10 flex items-center justify-center text-xs font-display font-bold text-white flex-shrink-0">
          {review.avatar}
        </div>
        <div>
          <p className="text-sm font-display font-semibold text-white">{review.name}</p>
          <p className="text-xs text-gray-500">{review.role}</p>
        </div>
      </div>
    </div>
  )
}

// Auto-scrolling row
function ScrollRow({ reviews, reverse = false }: { reviews: typeof REVIEWS; reverse?: boolean }) {
  const doubled = [...reviews, ...reviews]
  return (
    <div className="overflow-hidden mb-4">
      <div
        className="flex gap-4"
        style={{
          animation: `scrollX ${reverse ? '35s' : '28s'} linear infinite ${reverse ? 'reverse' : 'normal'}`,
          width: 'max-content',
        }}
      >
        {doubled.map((r, i) => (
          <div key={i} className="w-72 flex-shrink-0">
            <div className="glass rounded-2xl p-5 border border-white/05">
              <div className="flex items-center gap-1 mb-2">
                {Array.from({ length: r.stars }).map((_, j) => (
                  <Star key={j} size={11} className="text-yellow-400" fill="currentColor" />
                ))}
              </div>
              <p className="text-gray-400 text-xs leading-relaxed mb-3 line-clamp-3">"{r.text}"</p>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cyan-neon/20 to-violet-electric/20 flex items-center justify-center text-xs font-bold text-white border border-white/10">
                  {r.avatar}
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{r.name}</p>
                  <p className="text-xs text-gray-600">{r.role.split(',')[0]}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ReviewsSection() {
  const half = Math.ceil(REVIEWS.length / 2)
  const row1 = REVIEWS.slice(0, half)
  const row2 = REVIEWS.slice(half)

  return (
    <section id="reviews" className="py-32 relative overflow-hidden">
      {/* Fade edges */}
      <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-charcoal to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-charcoal to-transparent z-10 pointer-events-none" />

      <div className="container mx-auto px-4 max-w-6xl relative z-5">
        <div className="text-center mb-16" data-aos="fade-up">
          <span className="text-xs font-mono text-cyan-neon tracking-widest uppercase border border-cyan-neon/30 rounded-full px-4 py-1.5 inline-block mb-4">
            Wall of Love
          </span>
          <h2 className="font-display text-5xl md:text-6xl font-bold text-white mb-4">
            Trusted by{' '}
            <span className="gradient-text-cyan">12,400+</span>
            <br />Creators & Brands
          </h2>
        </div>
      </div>

      {/* Scrolling rows */}
      <ScrollRow reviews={row1} />
      <ScrollRow reviews={row2} reverse />
    </section>
  )
}
