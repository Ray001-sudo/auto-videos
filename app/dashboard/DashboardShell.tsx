'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { signOut } from 'next-auth/react'
import {
  Zap, LayoutDashboard, Video, CreditCard, Settings, Users,
  BarChart2, ChevronRight, LogOut, Bell, Menu, X, Mic,
  Wand2, Package, Key,
} from 'lucide-react'

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
  { label: 'My Videos', icon: Video, href: '/dashboard/videos' },
  { label: 'Generate', icon: Wand2, href: '/dashboard/generate', badge: 'NEW' },
  { label: 'Brand Kits', icon: Package, href: '/dashboard/brands' },
  { label: 'Voice Library', icon: Mic, href: '/dashboard/voices' },
  { label: 'Analytics', icon: BarChart2, href: '/dashboard/analytics' },
  { label: 'Team', icon: Users, href: '/dashboard/team' },
  { label: 'Billing', icon: CreditCard, href: '/dashboard/billing' },
  { label: 'API Keys', icon: Key, href: '/dashboard/api' },
  { label: 'Settings', icon: Settings, href: '/dashboard/settings' },
]

const PLAN_LABELS: Record<string, string> = {
  trial: 'Free Trial',
  starter: 'Starter',
  pro: 'Pro',
  agency: 'Agency',
}

interface UserData {
  id: string
  name: string | null
  email: string | null
  image: string | null
  plan: string | null
  creditsUsed: number | null
  creditsLimit: number | null
}

export default function DashboardShell({
  children,
  user,
}: {
  children: React.ReactNode
  user: UserData
}) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const creditsUsedMin = Math.floor((user.creditsUsed ?? 0) / 60)
  const creditsTotalMin = Math.floor((user.creditsLimit ?? 180) / 60)
  const creditPct =
    creditsTotalMin > 0
      ? Math.min((creditsUsedMin / creditsTotalMin) * 100, 100)
      : 0

  const avatarInitials =
    user.name
      ?.split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) ??
    user.email?.[0]?.toUpperCase() ??
    '?'

  const planLabel = PLAN_LABELS[user.plan ?? 'trial'] ?? 'Free Trial'

  return (
    <div className="min-h-screen bg-charcoal flex">
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 z-30 md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`fixed md:relative top-0 left-0 h-full w-64 z-40 transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="h-full glass border-r border-white/05 flex flex-col">
          {/* Logo */}
          <div className="px-5 py-5 border-b border-white/05 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-neon to-violet-electric flex items-center justify-center">
                <Zap size={16} className="text-charcoal" fill="currentColor" />
              </div>
              <span className="font-display font-bold text-sm gradient-text-hero">
                AutoVideo AI
              </span>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-gray-500"
            >
              <X size={18} />
            </button>
          </div>

          {/* Plan badge */}
          <div className="px-4 py-3">
            <div className="glass-cyan rounded-xl px-3 py-2 flex items-center justify-between border border-cyan-neon/15">
              <div>
                <p className="text-xs text-gray-500 font-mono">Current Plan</p>
                <p className="text-sm font-display font-bold text-cyan-neon">{planLabel}</p>
              </div>
              <Link
                href="/dashboard/billing"
                className="text-xs text-gray-400 hover:text-white flex items-center gap-1 transition-colors"
              >
                Upgrade <ChevronRight size={12} />
              </Link>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 px-3 py-2 overflow-y-auto">
            {NAV_ITEMS.map(item => {
              const active = pathname === item.href
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl mb-0.5 text-sm transition-all duration-200 ${
                    active
                      ? 'nav-item-active text-white'
                      : 'text-gray-500 hover:text-gray-200 hover:bg-white/04'
                  }`}
                >
                  <item.icon
                    size={17}
                    className={active ? 'text-cyan-neon' : ''}
                  />
                  {item.label}
                  {item.badge && (
                    <span className="ml-auto text-xs bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-bold px-1.5 py-0.5 rounded-md">
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>

          {/* Credit bar */}
          <div className="px-4 py-3 border-t border-white/05">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs text-gray-500 font-mono">Credits</span>
              <span className="text-xs text-gray-400 font-mono">
                {creditsUsedMin}/{creditsTotalMin} min
              </span>
            </div>
            <div className="h-1.5 bg-white/05 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-neon to-violet-electric rounded-full transition-all duration-700 progress-glow"
                style={{ width: `${creditPct}%` }}
              />
            </div>
            {creditsTotalMin - creditsUsedMin <= 5 && (
              <p className="text-xs text-yellow-400 font-mono mt-1">
                Low credits —{' '}
                <Link href="/dashboard/billing" className="underline">
                  upgrade
                </Link>
              </p>
            )}
          </div>

          {/* User */}
          <div className="px-4 py-4 border-t border-white/05">
            <div className="flex items-center gap-3">
              {user.image ? (
                <img
                  src={user.image}
                  alt={user.name ?? ''}
                  className="w-9 h-9 rounded-xl object-cover border border-white/10 flex-shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-neon/20 to-violet-electric/20 border border-white/10 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                  {avatarInitials}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {user.name ?? user.email}
                </p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
              </div>
              <button
                onClick={() => signOut({ callbackUrl: '/' })}
                className="text-gray-600 hover:text-gray-300 transition-colors"
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="border-b border-white/05 px-6 py-4 flex items-center justify-between sticky top-0 z-20 glass backdrop-blur-glass">
          <button
            onClick={() => setSidebarOpen(true)}
            className="md:hidden text-gray-400 hover:text-white transition-colors"
          >
            <Menu size={22} />
          </button>
          <div className="hidden md:flex items-center gap-2 text-sm text-gray-500">
            <span>Dashboard</span>
            {pathname !== '/dashboard' && (
              <>
                <ChevronRight size={14} />
                <span className="text-white capitalize">
                  {pathname.split('/').pop()?.replace(/-/g, ' ')}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 ml-auto">
            <Link
              href="/dashboard/generate"
              className="bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal text-xs font-display font-bold px-4 py-2 rounded-xl hover:shadow-glow-cyan transition-all duration-300 flex items-center gap-1.5 cursor-plus-trigger"
            >
              <Zap size={13} fill="currentColor" />
              New Video
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  )
}