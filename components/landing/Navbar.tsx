'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { Zap, Menu, X } from 'lucide-react'
import MagneticButton from '@/components/ui/MagneticButton'

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Reviews', href: '#reviews' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? 'py-3' : 'py-5'
      }`}
    >
      <div className={`mx-4 md:mx-8 rounded-2xl transition-all duration-500 ${
        scrolled ? 'glass border border-white/08 shadow-card' : ''
      }`}>
        <div className="container mx-auto px-6 flex items-center justify-between h-14">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-neon to-violet-electric flex items-center justify-center shadow-glow-cyan group-hover:shadow-glow-violet transition-all duration-300">
              <Zap size={16} className="text-charcoal" fill="currentColor" />
            </div>
            <span className="font-display font-bold text-lg gradient-text-hero">AutoVideo AI</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map(link => (
              <a
                key={link.label}
                href={link.href}
                className="text-sm text-gray-400 hover:text-white transition-colors duration-200 font-body"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* CTA */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/auth"
              className="text-sm text-gray-400 hover:text-white transition-colors px-4 py-2"
            >
              Sign In
            </Link>
            <MagneticButton
              cursorType="plus"
              className="bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal text-sm font-display font-bold px-5 py-2.5 rounded-xl hover:shadow-glow-cyan transition-all duration-300 cursor-plus-trigger"
              onClick={() => window.location.href = '/auth'}
            >
              Start Free Trial
            </MagneticButton>
          </div>

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden text-gray-400 hover:text-white transition-colors"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:hidden mx-4 mt-2 glass rounded-2xl border border-white/08 p-6"
        >
          <div className="flex flex-col gap-4">
            {NAV_LINKS.map(link => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="text-gray-300 hover:text-white text-sm font-body py-1"
              >
                {link.label}
              </a>
            ))}
            <div className="border-t border-white/05 pt-4 flex flex-col gap-3">
              <Link href="/auth" className="text-sm text-gray-400 text-center">Sign In</Link>
              <Link
                href="/auth"
                className="bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal text-sm font-display font-bold px-5 py-3 rounded-xl text-center"
              >
                Start Free Trial
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </motion.nav>
  )
}
