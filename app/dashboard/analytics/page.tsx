import { getAnalytics } from '@/lib/actions'
import { Eye, MousePointer, TrendingUp, Video, ArrowUpRight, Calendar } from 'lucide-react'
import AnalyticsChart from './AnalyticsChart'

export const dynamic = 'force-dynamic'

export default async function AnalyticsPage() {
  const { dailyStats, topVideos, totals } = await getAnalytics()

  const statCards = [
    { label: 'Total Views', value: totals.totalViews.toLocaleString(), icon: Eye, color: 'cyan' },
    { label: 'Total Clicks', value: totals.totalClicks.toLocaleString(), icon: MousePointer, color: 'violet' },
    { label: 'Avg CTR', value: totals.avgCtr, icon: TrendingUp, color: 'cyan' },
    { label: 'Active Videos', value: String(totals.activeVideos), icon: Video, color: 'violet' },
  ]

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">Analytics</h1>
          <p className="text-gray-500 text-sm">
            Performance across all your videos — last 7 days.
          </p>
        </div>
        <div className="flex items-center gap-2 glass border border-white/08 rounded-xl px-4 py-2.5">
          <Calendar size={14} className="text-gray-500" />
          <span className="text-sm text-gray-400">Last 7 days</span>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s, i) => (
          <div
            key={s.label}
            className={`rounded-2xl p-5 border ${
              s.color === 'cyan'
                ? 'glass-cyan border-cyan-neon/15'
                : 'glass-violet border-violet-electric/15'
            }`}
          >
            <div className="flex justify-between items-start mb-3">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  s.color === 'cyan' ? 'bg-cyan-glow' : 'bg-violet-glow'
                }`}
              >
                <s.icon
                  size={17}
                  className={s.color === 'cyan' ? 'text-cyan-neon' : 'text-violet-electric'}
                />
              </div>
            </div>
            <p className="font-display text-2xl font-bold text-white">{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Chart — client component */}
      <div className="glass rounded-2xl border border-white/06 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display font-bold text-white">Views & Clicks</h2>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-cyan-neon" />
              <span className="text-xs text-gray-500">Views</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-violet-electric" />
              <span className="text-xs text-gray-500">Clicks</span>
            </div>
          </div>
        </div>
        {dailyStats.length === 0 ? (
          <div className="h-40 flex items-center justify-center text-gray-600 text-sm">
            No data yet. Generate and share some videos first.
          </div>
        ) : (
          <AnalyticsChart data={dailyStats} />
        )}
      </div>

      {/* Top videos */}
      <div className="glass rounded-2xl border border-white/06 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/05">
          <h2 className="font-display font-bold text-white">Top Performing Videos</h2>
        </div>
        {topVideos.length === 0 ? (
          <div className="px-6 py-10 text-center text-gray-600 text-sm">
            No videos yet.
          </div>
        ) : (
          <div className="divide-y divide-white/04">
            {topVideos.map((v, i) => (
              <div key={v.id} className="px-6 py-4 flex items-center gap-4">
                <span className="text-lg font-display font-bold text-gray-700 w-6 flex-shrink-0">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{v.title}</p>
                  <p className="text-xs text-gray-600 font-mono">{v.format}</p>
                </div>
                <div className="hidden md:flex items-center gap-6 text-sm">
                  <div className="text-right">
                    <p className="text-white font-mono">{(v.views ?? 0).toLocaleString()}</p>
                    <p className="text-xs text-gray-600">views</p>
                  </div>
                  <div className="text-right">
                    <p className="text-white font-mono">{(v.clicks ?? 0).toLocaleString()}</p>
                    <p className="text-xs text-gray-600">clicks</p>
                  </div>
                  <div className="text-right">
                    <p className="text-cyan-neon font-mono font-bold">{v.ctr}</p>
                    <p className="text-xs text-gray-600">CTR</p>
                  </div>
                </div>
                <ArrowUpRight size={15} className="text-gray-600" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}