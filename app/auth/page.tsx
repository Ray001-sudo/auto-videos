'use client'

import { useState, Suspense } from 'react'
import { motion } from 'framer-motion'
import { useSearchParams } from 'next/navigation'
import { Zap, Mail, Github, Chrome, Apple, ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react'
import Link from 'next/link'
import MagneticButton from '@/components/ui/MagneticButton'
import { signIn } from "next-auth/react"

type AuthMode = 'signin' | 'signup'

function AuthPageContent() {
  const searchParams = useSearchParams()
  const redirectUrl = searchParams.get('redirect') || '/dashboard'
  const plan = searchParams.get('plan')
  const [mode, setMode] = useState<AuthMode>('signup')
  const [magicLinkSent, setMagicLinkSent] = useState(false)
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setLoading(true)
    // Simulate API call
    await new Promise(r => setTimeout(r, 1500))
    setMagicLinkSent(true)
    setLoading(false)
  }

const handleOAuth = (provider: string) => {
  signIn(provider, { callbackUrl: redirectUrl })
}

  return (
    <div className="min-h-screen bg-charcoal bg-grid flex items-center justify-center p-4 relative overflow-hidden">
      {/* Aurora bg */}
      <div className="absolute inset-0 bg-aurora opacity-40 animate-aurora" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#0A0A0A_80%)]" />

      {/* Orbs */}
      <div className="absolute top-10 left-10 w-64 h-64 rounded-full blur-[80px] opacity-20" style={{ background: 'var(--cyan-neon)' }} />
      <div className="absolute bottom-10 right-10 w-80 h-80 rounded-full blur-[100px] opacity-15" style={{ background: 'var(--violet-electric)' }} />

      <div className="relative z-10 w-full max-w-md">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-neon to-violet-electric flex items-center justify-center shadow-glow-cyan">
              <Zap size={20} className="text-charcoal" fill="currentColor" />
            </div>
            <span className="font-display font-bold text-xl gradient-text-hero">AutoVideo AI</span>
          </Link>
          {plan && (
            <div className="mt-3 inline-flex items-center gap-2 glass-cyan rounded-full px-4 py-1.5 border border-cyan-neon/20">
              <Sparkles size={12} className="text-cyan-neon" />
              <span className="text-xs font-mono text-cyan-neon capitalize">Starting {plan} plan</span>
            </div>
          )}
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="glass rounded-3xl border border-white/10 p-8 shadow-[0_32px_80px_rgba(0,0,0,0.5)]"
        >
          {/* Mode toggle */}
          <div className="flex rounded-2xl bg-white/04 border border-white/06 p-1 mb-8">
            {(['signup', 'signin'] as AuthMode[]).map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-display font-semibold transition-all duration-300 ${
                  mode === m
                    ? 'bg-white/10 text-white shadow-sm'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {m === 'signup' ? 'Create Account' : 'Sign In'}
              </button>
            ))}
          </div>

          {magicLinkSent ? (
            // Magic link sent state
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-6"
            >
              <div className="w-16 h-16 rounded-2xl glass-cyan border border-cyan-neon/30 flex items-center justify-center mx-auto mb-4">
                <Mail size={28} className="text-cyan-neon" />
              </div>
              <h3 className="font-display text-xl font-bold text-white mb-2">Check Your Email</h3>
              <p className="text-gray-400 text-sm mb-4">
                We sent a magic link to <span className="text-white font-medium">{email}</span>
              </p>
              <p className="text-gray-600 text-xs">The link expires in 15 minutes. Check your spam folder.</p>
              <button
                onClick={() => setMagicLinkSent(false)}
                className="mt-6 text-sm text-cyan-neon hover:underline"
              >
                Use a different email
              </button>
            </motion.div>
          ) : (
            <>
              {/* OAuth buttons */}
              <div className="space-y-3 mb-6">
                <button
                  onClick={() => handleOAuth('google')}
                  className="w-full glass border border-white/08 hover:border-white/15 rounded-xl py-3.5 flex items-center justify-center gap-3 text-sm text-gray-200 hover:text-white transition-all duration-200 font-body"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                  </svg>
                  Continue with Google
                </button>
                <button
                  onClick={() => handleOAuth('github')}
                  className="w-full glass border border-white/08 hover:border-white/15 rounded-xl py-3.5 flex items-center justify-center gap-3 text-sm text-gray-200 hover:text-white transition-all duration-200 font-body"
                >
                  <Github size={18} />
                  Continue with GitHub
                </button>
                <button
                  onClick={() => handleOAuth('apple')}
                  className="w-full glass border border-white/08 hover:border-white/15 rounded-xl py-3.5 flex items-center justify-center gap-3 text-sm text-gray-200 hover:text-white transition-all duration-200 font-body"
                >
                  <Apple size={18} />
                  Continue with Apple
                </button>
              </div>

              {/* Divider */}
              <div className="flex items-center gap-4 mb-6">
                <div className="flex-1 h-px bg-white/06" />
                <span className="text-gray-600 text-xs font-mono">or use magic link</span>
                <div className="flex-1 h-px bg-white/06" />
              </div>

              {/* Magic link form */}
              <form onSubmit={handleMagicLink} className="space-y-4">
                <div>
                  <label className="text-xs font-mono text-gray-500 mb-2 block">Email Address</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600" />
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full bg-white/04 border border-white/08 hover:border-white/15 focus:border-cyan-neon/40 rounded-xl pl-10 pr-4 py-3.5 text-sm text-white transition-all duration-200"
                    />
                  </div>
                </div>

                <MagneticButton
                  type="submit"
                  disabled={loading || !email}
                  cursorType="plus"
                  className="w-full bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-display font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:shadow-glow-cyan transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-charcoal/30 border-t-charcoal rounded-full animate-spin" />
                  ) : (
                    <>
                      {mode === 'signup' ? 'Create Free Account' : 'Send Magic Link'}
                      <ArrowRight size={16} />
                    </>
                  )}
                </MagneticButton>
              </form>

              <p className="text-center text-gray-600 text-xs mt-6 leading-relaxed">
                By continuing, you agree to our{' '}
                <a href="#" className="text-gray-400 hover:text-white underline">Terms</a>
                {' '}and{' '}
                <a href="#" className="text-gray-400 hover:text-white underline">Privacy Policy</a>.
                {mode === 'signup' && ' 7-day free trial, no credit card needed.'}
              </p>
            </>
          )}
        </motion.div>

        {/* Back link */}
        <div className="text-center mt-6">
          <Link href="/" className="text-gray-600 hover:text-gray-400 text-sm transition-colors">
            ← Back to homepage
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-charcoal flex items-center justify-center"><div className="w-8 h-8 border-2 border-cyan-neon/30 border-t-cyan-neon rounded-full animate-spin" /></div>}>
      <AuthPageContent />
    </Suspense>
  )
}
