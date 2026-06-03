'use client'

import { Zap, Twitter, Github, Linkedin, Youtube } from 'lucide-react'
import Link from 'next/link'

const FOOTER_LINKS = {
  Product: ['Features', 'Pricing', 'Changelog', 'Roadmap', 'API Docs'],
  Company: ['About', 'Blog', 'Careers', 'Press', 'Partners'],
  Legal: ['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'GDPR'],
  Support: ['Help Center', 'Status Page', 'Contact Us', 'Community'],
}

export default function Footer() {
  return (
    <footer className="border-t border-white/05 pt-20 pb-10 relative">
      <div className="absolute inset-0 bg-gradient-to-t from-charcoal-mid/40 to-transparent pointer-events-none" />
      <div className="container mx-auto px-4 max-w-6xl relative">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-10 mb-16">
          {/* Brand */}
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-neon to-violet-electric flex items-center justify-center">
                <Zap size={16} className="text-charcoal" fill="currentColor" />
              </div>
              <span className="font-display font-bold text-lg gradient-text-hero">AutoVideo AI</span>
            </Link>
            <p className="text-gray-500 text-sm leading-relaxed mb-6">
              Turn any URL into professional marketing videos in under 90 seconds. Powered by Google Veo 3.1 and Gemini Pro.
            </p>
            <div className="flex items-center gap-3">
              {[Twitter, Github, Linkedin, Youtube].map((Icon, i) => (
                <a key={i} href="#" className="w-9 h-9 glass rounded-lg flex items-center justify-center text-gray-500 hover:text-white hover:border-white/15 border border-white/05 transition-all duration-200">
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Links */}
          {Object.entries(FOOTER_LINKS).map(([category, links]) => (
            <div key={category}>
              <h4 className="font-display font-semibold text-white text-sm mb-4">{category}</h4>
              <ul className="space-y-3">
                {links.map(link => (
                  <li key={link}>
                    <a href="#" className="text-gray-500 hover:text-gray-300 text-sm transition-colors duration-200">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/05 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-gray-600 text-sm font-mono">
            © 2026 AutoVideo AI. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-gray-600 text-xs font-mono">All systems operational</span>
          </div>
          <p className="text-gray-700 text-xs font-mono">
            Built with Next.js 15 · PentaFlow Labs
          </p>
        </div>
      </div>
    </footer>
  )
}
