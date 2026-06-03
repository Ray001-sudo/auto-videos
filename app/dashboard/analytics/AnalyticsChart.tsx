'use client'

interface DataPoint { day: string; views: number; clicks: number }

export default function AnalyticsChart({ data }: { data: DataPoint[] }) {
  const maxVal = Math.max(...data.map((d) => d.views), 1)

  return (
    <div className="flex items-end gap-3 h-40">
      {data.map((d) => (
        <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
          <div className="w-full flex gap-0.5 items-end" style={{ height: '120px' }}>
            <div
              className="flex-1 bg-gradient-to-t from-cyan-neon/60 to-cyan-neon/20 rounded-t-sm transition-all duration-700"
              style={{ height: `${Math.max((d.views / maxVal) * 100, 2)}%` }}
              title={`${d.views} views`}
            />
            <div
              className="flex-1 bg-gradient-to-t from-violet-electric/60 to-violet-electric/20 rounded-t-sm transition-all duration-700"
              style={{ height: `${Math.max((d.clicks / maxVal) * 100, 2)}%` }}
              title={`${d.clicks} clicks`}
            />
          </div>
          <span className="text-xs text-gray-600 font-mono">{d.day}</span>
        </div>
      ))}
    </div>
  )
}