'use client'

import Link from 'next/link'
import { Zap, ArrowUpRight } from 'lucide-react'

export default function DashboardClient() {
  return (
    <div className="glass-violet rounded-2xl p-5 border border-violet-electric/15">
      <div className="flex items-center gap-2 mb-2">
        <Zap size={14} className="text-violet-electric" />
        <h3 className="font-display font-bold text-white text-sm">
          Unlock Agency Features
        </h3>
      </div>
      <p className="text-xs text-gray-500 mb-3">
        Process 50+ URLs at once with bulk CSV mode and full API access.
      </p>
      <Link
        href="/dashboard/billing"
        className="text-xs text-violet-electric hover:underline flex items-center gap-1"
      >
        View Agency Plan <ArrowUpRight size={11} />
      </Link>
    </div>
  )
}