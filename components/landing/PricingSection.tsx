'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Zap, Sparkles, Building2, ArrowRight } from 'lucide-react'
import MagneticButton from '@/components/ui/MagneticButton'
import Link from 'next/link'

const PLANS = [
  {
    name: 'Starter',
    price: { monthly: 29, annual: 23 },
    description: 'Perfect for solo founders and small teams.',
    icon: Zap,
    color: 'default',
    features: [
      '10 minutes of video / month',
      '1080p export quality',
      'Standard AI voices (40+)',
      'All 3 social formats (9:16, 1:1, 16:9)',
      'URL intelligence extraction',
      '3 A/B script variants',
      'Watermark-free',
      'Email support',
    ],
    cta: 'Start Starter',
    priceId: 'STRIPE_STARTER_PRICE_ID',
  },
  {
    name: 'Pro',
    price: { monthly: 79, annual: 63 },
    description: 'For growing brands and marketing teams.',
    icon: Sparkles,
    color: 'popular',
    badge: 'Most Popular',
    features: [
      '30 minutes of video / month',
      '4K Ultra HD export quality',
      'Voice Cloning (ElevenLabs)',
      'AI Digital Spokesperson (HeyGen)',
      'Brand Kit (colors, fonts, logo)',
      'Interactive Hotspot overlays',
      'Priority video processing',
      'White-label export option',
      'Priority Slack support',
    ],
    cta: 'Go Pro',
    priceId: 'STRIPE_PRO_PRICE_ID',
  },
  {
    name: 'Agency',
    price: { monthly: 249, annual: 199 },
    description: 'For agencies running campaigns at scale.',
    icon: Building2,
    color: 'violet',
    features: [
      '120 minutes of video / month',
      '4K + custom resolutions',
      'Bulk CSV processing (50+ URLs)',
      'Full API access',
      'White-labeling & custom domains',
      'Overage billing (Stripe metered)',
      'Dedicated account manager',
      'Custom AI model fine-tuning',
      'SLA guarantee (99.9% uptime)',
    ],
    cta: 'Scale with Agency',
    priceId: 'STRIPE_AGENCY_PRICE_ID',
  },
]

export default function PricingSection() {
  const [annual, setAnnual] = useState(false)

  return (
    <section id="pricing" className="py-32 relative">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12" data-aos="fade-up">
          <span className="text-xs font-mono text-cyan-neon tracking-widest uppercase border border-cyan-neon/30 rounded-full px-4 py-1.5 inline-block mb-4">
            Pricing
          </span>
          <h2 className="font-display text-5xl md:text-6xl font-bold text-white mb-4">
            Simple, Honest{' '}
            <span className="gradient-text-violet">Pricing</span>
          </h2>
          <p className="text-gray-400 text-lg mb-8">7-day free trial on all plans. No credit card required.</p>

          {/* Toggle */}
          <div className="inline-flex items-center gap-3 glass rounded-full px-2 py-1.5 border border-white/08">
            <button
              onClick={() => setAnnual(false)}
              className={`px-4 py-1.5 rounded-full text-sm font-body transition-all duration-300 ${
                !annual ? 'bg-white/10 text-white' : 'text-gray-500'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`px-4 py-1.5 rounded-full text-sm font-body transition-all duration-300 flex items-center gap-2 ${
                annual ? 'bg-gradient-to-r from-cyan-neon/20 to-violet-electric/20 text-white' : 'text-gray-500'
              }`}
            >
              Annual
              <span className="text-xs text-cyan-neon font-mono">Save 20%</span>
            </button>
          </div>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan, i) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className={`relative rounded-2xl p-8 flex flex-col ${
                plan.color === 'popular'
                  ? 'pricing-popular'
                  : plan.color === 'violet'
                  ? 'glass-violet'
                  : 'glass border border-white/08'
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal text-xs font-display font-bold px-4 py-1 rounded-full">
                  {plan.badge}
                </div>
              )}

              {/* Plan icon + name */}
              <div className="flex items-center gap-3 mb-6">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  plan.color === 'popular' ? 'bg-gradient-to-br from-cyan-neon to-violet-electric text-charcoal' :
                  plan.color === 'violet' ? 'bg-violet-glow text-violet-electric' :
                  'bg-white/05 text-gray-300'
                }`}>
                  <plan.icon size={20} />
                </div>
                <div>
                  <h3 className="font-display font-bold text-white text-lg">{plan.name}</h3>
                  <p className="text-gray-500 text-xs">{plan.description}</p>
                </div>
              </div>

              {/* Price */}
              <div className="mb-8">
                <div className="flex items-end gap-1">
                  <span className="font-display text-5xl font-bold text-white">
                    ${annual ? plan.price.annual : plan.price.monthly}
                  </span>
                  <span className="text-gray-500 mb-2">/mo</span>
                </div>
                {annual && (
                  <p className="text-xs text-cyan-neon font-mono mt-1">
                    Billed ${plan.price.annual * 12}/year
                  </p>
                )}
              </div>

              {/* Features */}
              <ul className="space-y-3 flex-1 mb-8">
                {plan.features.map(feat => (
                  <li key={feat} className="flex items-start gap-2.5 text-sm text-gray-300">
                    <Check
                      size={16}
                      className={`flex-shrink-0 mt-0.5 ${
                        plan.color === 'popular' ? 'text-cyan-neon' :
                        plan.color === 'violet' ? 'text-violet-electric' : 'text-gray-400'
                      }`}
                    />
                    {feat}
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <Link
                href={`/auth?plan=${plan.name.toLowerCase()}`}
                className={`w-full py-3.5 rounded-xl font-display font-bold text-sm flex items-center justify-center gap-2 transition-all duration-300 cursor-plus-trigger ${
                  plan.color === 'popular'
                    ? 'bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal hover:shadow-glow-cyan'
                    : plan.color === 'violet'
                    ? 'glass-violet border border-violet-electric/30 text-violet-electric hover:bg-violet-electric/20'
                    : 'glass border border-white/15 text-white hover:bg-white/08'
                }`}
              >
                {plan.cta}
                <ArrowRight size={15} />
              </Link>
            </motion.div>
          ))}
        </div>

        {/* Trial callout */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-12 glass rounded-2xl p-6 border border-cyan-neon/15 flex flex-col md:flex-row items-center justify-between gap-4"
        >
          <div>
            <h4 className="font-display font-bold text-white mb-1">Not ready to commit?</h4>
            <p className="text-gray-400 text-sm">Start with our free trial — 3 videos, no watermark, no card needed.</p>
          </div>
          <Link
            href="/auth"
            className="flex-shrink-0 bg-white/08 border border-white/15 text-white text-sm font-display font-bold px-6 py-3 rounded-xl hover:bg-white/12 transition-all duration-300 cursor-plus-trigger"
          >
            Start Free Trial →
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
