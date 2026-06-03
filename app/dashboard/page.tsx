import { Suspense } from 'react'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { getDashboardStats, getRecentVideos, getActivityFeed } from '@/lib/actions'
import { Video, TrendingUp, Clock, Zap, Play, ArrowUpRight, Download, MoreHorizontal } from 'lucide-react'
import DashboardClient from './DashboardClient'

export const dynamic = 'force-dynamic'   // always fetch fresh data

// ─── Stats cards (server) ────────────────────────────────────────────────────
async function StatsCards() {
  const stats = await getDashboardStats()

  const items = [
    {
      label: 'Videos This Month',
      value: String(stats.videosThisMonth),
      sub: 'generated',
      icon: Video,
      color: 'cyan',
    },
    {
      label: 'Total Watch Time',
      value: `${stats.totalWatchHours}h`,
      sub: 'all time',
      icon: Clock,
      color: 'violet',
    },
    {
      label: 'Avg Click-Through',
      value: `${stats.avgCtr}%`,
      sub: 'across videos',
      icon: TrendingUp,
      color: 'cyan',
    },
    {
      label: 'Credits Remaining',
      value: `${stats.creditsTotalMinutes - stats.creditsUsedMinutes} min`,
      sub: `of ${stats.creditsTotalMinutes} min`,
      icon: Zap,
      color: 'violet',
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {items.map((s) => (
        <div
          key={s.label}
          className={`rounded-2xl p-5 border ${
            s.color === 'cyan'
              ? 'glass-cyan border-cyan-neon/15'
              : 'glass-violet border-violet-electric/15'
          }`}
        >
          <div className="flex items-start justify-between mb-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                s.color === 'cyan' ? 'bg-cyan-glow' : 'bg-violet-glow'
              }`}
            >
              <s.icon
                size={18}
                className={s.color === 'cyan' ? 'text-cyan-neon' : 'text-violet-electric'}
              />
            </div>
          </div>
          <p className="font-display text-2xl font-bold text-white">{s.value}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {s.label} · {s.sub}
          </p>
        </div>
      ))}
    </div>
  )
}

// ─── Recent videos table (server) ────────────────────────────────────────────
async function RecentVideos() {
  const rows = await getRecentVideos(5)

  if (rows.length === 0) {
    return (
      <div className="px-6 py-12 text-center">
        <p className="text-gray-600 text-sm">
          No videos yet.{' '}
          <Link href="/dashboard/generate" className="text-cyan-neon hover:underline">
            Generate your first video →
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-white/04">
      {rows.map((video) => {
        const fmts = video.formats
          ? Object.keys(video.formats as Record<string, string>)
          : []
        return (
          <div
            key={video.id}
            className="px-6 py-4 flex items-center gap-4 hover:bg-white/02 transition-colors group"
          >
            {/* Thumbnail */}
            <div className="w-16 h-10 rounded-lg bg-charcoal-mid border border-white/05 flex items-center justify-center flex-shrink-0 video-thumb relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-cyan-neon/10 to-violet-electric/10" />
              <Play size={14} className="text-gray-500 relative z-10" />
              {video.status === 'rendering' || video.status === 'processing' ? (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 shimmer" />
              ) : null}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">{video.title}</p>
              <p className="text-xs text-gray-600 truncate font-mono">{video.sourceUrl}</p>
            </div>

            {/* Meta */}
            <div className="hidden md:flex items-center gap-2 flex-shrink-0">
              {fmts.slice(0, 2).map((f) => (
                <span
                  key={f}
                  className="text-xs glass rounded px-1.5 py-0.5 border border-white/05 text-gray-500 font-mono"
                >
                  {f}
                </span>
              ))}
              <span
                className={`text-xs rounded px-1.5 py-0.5 font-mono border ${
                  video.status === 'ready'
                    ? 'text-green-400 bg-green-400/10 border-green-400/20'
                    : video.status === 'failed'
                    ? 'text-red-400 bg-red-400/10 border-red-400/20'
                    : 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20'
                }`}
              >
                {video.status}
              </span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              {video.videoUrl && (
                <a
                  href={video.videoUrl}
                  download
                  className="w-8 h-8 glass rounded-lg flex items-center justify-center text-gray-400 hover:text-white border border-white/05 transition-all"
                >
                  <Download size={13} />
                </a>
              )}
              <Link
                href={`/dashboard/videos/${video.id}`}
                className="w-8 h-8 glass rounded-lg flex items-center justify-center text-gray-400 hover:text-white border border-white/05 transition-all"
              >
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Activity feed (server) ──────────────────────────────────────────────────
async function ActivityFeed() {
  const feed = await getActivityFeed(6)

  if (feed.length === 0) {
    return (
      <p className="text-xs text-gray-600 px-5 py-3">No activity yet.</p>
    )
  }

  return (
    <div className="px-5 py-3 space-y-3">
      {feed.map((item) => (
        <div key={item.id} className="flex items-start gap-3">
          <div
            className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${
              item.color === 'cyan' ? 'bg-cyan-neon' : 'bg-violet-electric'
            }`}
          />
          <div className="flex-1">
            <p className="text-xs text-gray-300 leading-snug">{item.msg}</p>
            <p className="text-xs text-gray-600 font-mono mt-0.5">{item.time}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

// ─── Page ────────────────────────────────────────────────────────────────────
export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  const firstName = session?.user?.name?.split(' ')[0] ?? 'there'

  const hour = new Date().getHours()
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">
            {greeting}, {firstName} 👋
          </h1>
          <p className="text-gray-500 text-sm">
            Here's what's happening with your videos today.
          </p>
        </div>
        <Link
          href="/dashboard/generate"
          className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-display font-bold px-5 py-3 rounded-xl hover:shadow-glow-cyan transition-all duration-300 text-sm cursor-plus-trigger"
        >
          <Zap size={15} fill="currentColor" />
          Generate New Video
        </Link>
      </div>

      {/* Stats */}
      <Suspense
        fallback={
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="glass rounded-2xl p-5 border border-white/06 animate-pulse h-28" />
            ))}
          </div>
        }
      >
        <StatsCards />
      </Suspense>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent videos */}
        <div className="lg:col-span-2 glass rounded-2xl border border-white/06 overflow-hidden">
          <div className="px-6 py-4 border-b border-white/05 flex items-center justify-between">
            <h2 className="font-display font-bold text-white">Recent Videos</h2>
            <Link
              href="/dashboard/videos"
              className="text-xs text-cyan-neon hover:underline flex items-center gap-1"
            >
              View all <ArrowUpRight size={12} />
            </Link>
          </div>
          <Suspense
            fallback={
              <div className="p-6 space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-12 glass rounded-xl animate-pulse" />
                ))}
              </div>
            }
          >
            <RecentVideos />
          </Suspense>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Quick generate */}
          <div className="glass-cyan rounded-2xl p-5 border border-cyan-neon/15">
            <h3 className="font-display font-bold text-white mb-1">Quick Generate</h3>
            <p className="text-xs text-gray-500 mb-4">
              Drop a URL and get a video in 90 seconds
            </p>
            <Link
              href="/dashboard/generate"
              className="w-full bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal text-sm font-display font-bold py-3 rounded-xl flex items-center justify-center gap-2 hover:shadow-glow-cyan transition-all duration-300 cursor-plus-trigger"
            >
              <Zap size={14} fill="currentColor" />
              Start Generating
            </Link>
          </div>

          {/* Activity feed */}
          <div className="glass rounded-2xl border border-white/06 overflow-hidden">
            <div className="px-5 py-4 border-b border-white/05">
              <h3 className="font-display font-bold text-white text-sm">
                Recent Activity
              </h3>
            </div>
            <Suspense
              fallback={
                <div className="p-5 space-y-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="h-6 glass rounded animate-pulse" />
                  ))}
                </div>
              }
            >
              <ActivityFeed />
            </Suspense>
          </div>

          {/* Client component handles the interactive upgrade nudge */}
          <DashboardClient />
        </div>
      </div>
    </div>
  )
}