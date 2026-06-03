'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { CreditCard, Check, Zap, Sparkles, Building2, ArrowUpRight, Download, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

const PLANS = [
  {
    name: 'Starter', price: 29, icon: Zap, color: 'default',
    features: ['10 min/mo', '1080p', 'Standard voices', 'All formats'],
    priceId: 'STRIPE_STARTER_PRICE_ID',
  },
  {
    name: 'Pro', price: 79, icon: Sparkles, color: 'popular',
    features: ['30 min/mo', '4K Ultra HD', 'Voice Cloning', 'Brand Kits', 'No Watermark'],
    priceId: 'STRIPE_PRO_PRICE_ID',
  },
  {
    name: 'Agency', price: 249, icon: Building2, color: 'violet',
    features: ['120 min/mo', 'API Access', 'Bulk CSV (50+ URLs)', 'White-label', 'Metered overages'],
    priceId: 'STRIPE_AGENCY_PRICE_ID',
  },
]

interface BillingInfo {
  plan: string | null
  creditsUsed: number | null
  creditsLimit: number | null
  stripeCustomerId: string | null
  subscriptionStatus: string | null
  subscriptionEndsAt: Date | null
}

interface Invoice {
  id: string
  date: string
  amount: string
  status: string
  description: string
  pdfUrl: string | null
}

interface Props { billing: BillingInfo | null; invoices: Invoice[] }

export default function BillingClient({ billing, invoices }: Props) {
  const [loading, setLoading] = useState<string | null>(null)

  const currentPlan = billing?.plan ?? 'trial'
  const creditsUsedMin = Math.floor((billing?.creditsUsed ?? 0) / 60)
  const creditsTotalMin = Math.floor((billing?.creditsLimit ?? 180) / 60)
  const creditPct = creditsTotalMin > 0 ? (creditsUsedMin / creditsTotalMin) * 100 : 0

  const handleCheckout = async (priceId: string, planName: string) => {
    setLoading(planName)
    try {
      const res = await fetch('/api/stripe?action=create-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId, plan: planName.toLowerCase() }),
      })
      const { url, error } = await res.json()
      if (error) throw new Error(error)
      window.location.href = url
    } catch (err: any) {
      toast.error(err.message ?? 'Failed to open checkout')
      setLoading(null)
    }
  }

  const handlePortal = async () => {
    setLoading('portal')
    try {
      const res = await fetch('/api/stripe?action=create-portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: billing?.stripeCustomerId }),
      })
      const { url, error } = await res.json()
      if (error) throw new Error(error)
      window.location.href = url
    } catch (err: any) {
      toast.error(err.message ?? 'Failed to open billing portal')
      setLoading(null)
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Billing & Subscription</h1>
        <p className="text-gray-500 text-sm">Manage your plan, payment method, and invoices.</p>
      </div>

      {/* Current plan card */}
      <div className="glass-cyan rounded-2xl p-6 border border-cyan-neon/20">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-neon to-violet-electric flex items-center justify-center">
              <Sparkles size={22} className="text-charcoal" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <h2 className="font-display text-xl font-bold text-white capitalize">
                  {currentPlan === 'trial' ? 'Free Trial' : `${currentPlan} Plan`}
                </h2>
                <span className={`text-xs font-mono rounded-full px-2 py-0.5 border ${
                  billing?.subscriptionStatus === 'active'
                    ? 'text-green-400 bg-green-400/10 border-green-400/20'
                    : 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20'
                }`}>
                  {billing?.subscriptionStatus ?? 'trial'}
                </span>
              </div>
              <p className="text-gray-400 text-sm">
                {billing?.subscriptionEndsAt
                  ? `Renews ${new Date(billing.subscriptionEndsAt).toLocaleDateString('en', { month: 'long', day: 'numeric', year: 'numeric' })}`
                  : 'No active subscription'}
              </p>
            </div>
          </div>
          {billing?.stripeCustomerId && (
            <button onClick={handlePortal} disabled={loading === 'portal'}
              className="glass border border-white/10 hover:border-white/20 text-gray-300 hover:text-white text-sm font-display font-semibold px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all disabled:opacity-50">
              {loading === 'portal'
                ? <div className="w-4 h-4 border border-white/30 border-t-white rounded-full animate-spin" />
                : <CreditCard size={14} />}
              Manage Billing
            </button>
          )}
        </div>

        {/* Credit bar */}
        <div className="mt-5 pt-5 border-t border-white/05">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-400">Monthly Video Credits</span>
            <span className="text-sm font-mono text-white">{creditsUsedMin} / {creditsTotalMin} minutes</span>
          </div>
          <div className="h-2 bg-white/05 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-cyan-neon to-violet-electric rounded-full progress-glow transition-all duration-700"
              style={{ width: `${Math.min(creditPct, 100)}%` }} />
          </div>
          <p className="text-xs text-gray-600 mt-1.5">
            {Math.max(creditsTotalMin - creditsUsedMin, 0)} minutes remaining this cycle
          </p>
        </div>
      </div>

      {/* Upgrade plans */}
      <div>
        <h2 className="font-display text-lg font-bold text-white mb-4">Change Plan</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {PLANS.map((plan, i) => {
            const isCurrent = currentPlan === plan.name.toLowerCase()
            return (
              <motion.div key={plan.name} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                className={`relative rounded-2xl p-5 border ${
                  isCurrent ? 'border-cyan-neon/30 glass-cyan' :
                  plan.color === 'violet' ? 'glass-violet border-violet-electric/15' :
                  'glass border-white/06'
                }`}>
                {isCurrent && (
                  <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-cyan-neon text-charcoal text-xs font-bold px-3 py-0.5 rounded-full whitespace-nowrap">
                    Current Plan
                  </div>
                )}
                <div className="flex items-center gap-2 mb-4">
                  <plan.icon size={18} className={isCurrent ? 'text-cyan-neon' : plan.color === 'violet' ? 'text-violet-electric' : 'text-gray-400'} />
                  <h3 className="font-display font-bold text-white">{plan.name}</h3>
                </div>
                <p className="font-display text-2xl font-bold text-white mb-3">
                  ${plan.price}<span className="text-sm text-gray-500 font-body">/mo</span>
                </p>
                <ul className="space-y-1.5 mb-4">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-center gap-2 text-xs text-gray-400">
                      <Check size={12} className={isCurrent ? 'text-cyan-neon' : 'text-gray-600'} />
                      {f}
                    </li>
                  ))}
                </ul>
                {!isCurrent && (
                  <button onClick={() => handleCheckout(plan.priceId, plan.name)} disabled={!!loading}
                    className={`w-full py-2.5 rounded-xl text-sm font-display font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50 ${
                      plan.color === 'popular' ? 'bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal hover:shadow-glow-cyan' :
                      plan.color === 'violet' ? 'glass-violet border border-violet-electric/30 text-violet-electric hover:bg-violet-electric/20' :
                      'glass border border-white/10 text-gray-300 hover:text-white hover:border-white/20'
                    }`}>
                    {loading === plan.name
                      ? <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                      : <>{plan.price > (PLANS.find(p => p.name.toLowerCase() === currentPlan)?.price ?? 0) ? 'Upgrade' : 'Downgrade'} <ArrowUpRight size={13} /></>}
                  </button>
                )}
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Invoices */}
      {invoices.length > 0 && (
        <div>
          <h2 className="font-display text-lg font-bold text-white mb-4">Invoice History</h2>
          <div className="glass rounded-2xl border border-white/06 overflow-hidden">
            <div className="divide-y divide-white/04">
              {invoices.map(inv => (
                <div key={inv.id} className="px-6 py-4 flex items-center justify-between hover:bg-white/02 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 glass rounded-lg flex items-center justify-center border border-white/05">
                      <CreditCard size={14} className="text-gray-500" />
                    </div>
                    <div>
                      <p className="text-sm text-white">{inv.description}</p>
                      <p className="text-xs text-gray-600 font-mono">{inv.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-mono text-white">{inv.amount}</span>
                    <span className={`text-xs rounded-full px-2 py-0.5 font-mono border ${
                      inv.status === 'paid'
                        ? 'text-green-400 bg-green-400/10 border-green-400/20'
                        : 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20'
                    }`}>{inv.status}</span>
                    {inv.pdfUrl && (
                      <a href={inv.pdfUrl} target="_blank" rel="noopener noreferrer"
                        className="text-gray-600 hover:text-gray-300 transition-colors">
                        <Download size={14} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cancel */}
      <div className="glass rounded-2xl border border-red-500/15 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-display font-semibold text-white mb-1">Cancel Subscription</h3>
            <p className="text-sm text-gray-500 mb-3">
              Access remains active until end of billing cycle. All your videos remain accessible.
            </p>
            <button onClick={handlePortal} disabled={!billing?.stripeCustomerId || !!loading}
              className="text-sm text-red-400 hover:text-red-300 border border-red-400/20 hover:border-red-400/40 rounded-xl px-4 py-2 transition-all glass disabled:opacity-40">
              Manage Cancellation
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}