'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import { Search, Download, Play, ArrowUpRight, Trash2 } from 'lucide-react'
import { deleteVideo } from '@/lib/actions'
import Link from 'next/link'
import type { Video } from '@/lib/db'
import toast from 'react-hot-toast'

const HOOK_COLORS: Record<string, string> = {
  emotional: 'text-pink-400 bg-pink-400/10 border-pink-400/20',
  logical: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
  fomo: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
}

interface Props {
  initialVideos: Video[]
  initialStatus: string
  initialSearch: string
}

export default function VideosClient({ initialVideos, initialStatus, initialSearch }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()
  const [videos, setVideos] = useState(initialVideos)
  const [search, setSearch] = useState(initialSearch)
  const [filter, setFilter] = useState(initialStatus)

  // Sync URL search params on filter/search change
  useEffect(() => {
    const params = new URLSearchParams()
    if (filter !== 'all') params.set('status', filter)
    if (search) params.set('search', search)
    const query = params.toString()
    startTransition(() => {
      router.replace(`${pathname}${query ? `?${query}` : ''}`)
    })
  }, [filter, search])

  // Poll every 5s for any processing videos
  useEffect(() => {
    const hasProcessing = videos.some(
      (v) => v.status === 'rendering' || v.status === 'assembling' || v.status === 'pending'
    )
    if (!hasProcessing) return

    const interval = setInterval(async () => {
      const res = await fetch(`/api/videos?status=${filter}&search=${search}`)
      if (res.ok) {
        const fresh = await res.json()
        setVideos(fresh)
      }
    }, 5000)
    return () => clearInterval(interval)
  }, [videos, filter, search])

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return
    try {
      await deleteVideo(id)
      setVideos((prev) => prev.filter((v) => v.id !== id))
      toast.success('Video deleted')
    } catch {
      toast.error('Failed to delete video')
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">My Videos</h1>
          <p className="text-gray-500 text-sm">
            {videos.length} video{videos.length !== 1 ? 's' : ''} ·{' '}
            {videos.filter((v) => v.status === 'ready').length} ready
          </p>
        </div>
        <Link
          href="/dashboard/generate"
          className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-display font-bold px-5 py-2.5 rounded-xl hover:shadow-glow-cyan transition-all duration-300 text-sm cursor-plus-trigger"
        >
          + New Video
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-600" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or URL…"
            className="w-full glass border border-white/08 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white bg-transparent focus:border-cyan-neon/30 transition-all"
          />
        </div>
        <div className="flex gap-2">
          {(['all', 'ready', 'rendering', 'failed'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2.5 rounded-xl text-sm font-body capitalize transition-all ${
                filter === f
                  ? 'bg-white/10 text-white border border-white/15'
                  : 'glass border border-white/06 text-gray-500 hover:text-gray-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {videos.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-600 text-sm">
            {search || filter !== 'all'
              ? 'No videos match your filter.'
              : 'No videos yet.'}{' '}
            <Link href="/dashboard/generate" className="text-cyan-neon hover:underline">
              Generate your first →
            </Link>
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {videos.map((video, i) => {
            const fmts = video.formats
              ? Object.keys(video.formats as Record<string, string>)
              : []
            const exportUrls = video.formats as Record<string, string> | null

            return (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="glass rounded-2xl border border-white/06 overflow-hidden group video-card transition-all duration-300"
              >
                {/* Thumbnail */}
                <div className="aspect-video bg-charcoal-mid relative video-thumb overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-cyan-neon/10 to-violet-electric/10" />
                  <div className="absolute inset-0 bg-grid opacity-20" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full glass border border-white/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 scale-75 group-hover:scale-100">
                      <Play size={18} className="text-white ml-0.5" fill="currentColor" />
                    </div>
                  </div>

                  {/* Status */}
                  <div className="absolute top-2.5 left-2.5">
                    <span
                      className={`text-xs font-mono px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                        video.status === 'ready'
                          ? 'text-green-400 bg-green-400/10 border-green-400/20'
                          : video.status === 'failed'
                          ? 'text-red-400 bg-red-400/10 border-red-400/20'
                          : 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20'
                      }`}
                    >
                      {video.status === 'rendering' || video.status === 'assembling' ? (
                        <div className="w-1 h-1 bg-yellow-400 rounded-full animate-pulse" />
                      ) : null}
                      {video.status}
                    </span>
                  </div>

                  {/* Duration */}
                  {video.durationSeconds ? (
                    <div className="absolute bottom-2.5 right-2.5 glass rounded px-1.5 py-0.5 text-xs font-mono text-gray-300 border border-white/05">
                      {Math.floor(video.durationSeconds / 60)}:
                      {String(video.durationSeconds % 60).padStart(2, '0')}
                    </div>
                  ) : null}

                  {/* Formats */}
                  <div className="absolute bottom-2.5 left-2.5 flex gap-1">
                    {fmts.map((f) => (
                      <span
                        key={f}
                        className="text-xs font-mono bg-black/40 border border-white/10 rounded px-1.5 py-0.5 text-gray-400"
                      >
                        {f}
                      </span>
                    ))}
                  </div>

                  {/* Processing progress bar */}
                  {video.status !== 'ready' && video.status !== 'failed' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-charcoal-border">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-neon to-violet-electric transition-all duration-500"
                        style={{ width: `${video.progress ?? 0}%` }}
                      />
                    </div>
                  )}
                </div>

                {/* Body */}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="text-sm font-display font-semibold text-white truncate flex-1">
                      {video.title}
                    </h3>
                    {video.selectedVariant && (
                      <span
                        className={`text-xs font-mono px-1.5 py-0.5 rounded border flex-shrink-0 capitalize ${
                          HOOK_COLORS[video.selectedVariant] ?? ''
                        }`}
                      >
                        {video.selectedVariant}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 font-mono mb-3 truncate">
                    {video.sourceUrl}
                  </p>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-gray-600 font-mono">
                      <span>{video.quality ?? '1080p'}</span>
                      {video.views != null && video.views > 0 && (
                        <>
                          <span>·</span>
                          <span>{video.views.toLocaleString()} views</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {/* Download first format */}
                      {exportUrls && Object.values(exportUrls)[0] && (
                        <a
                          href={Object.values(exportUrls)[0]}
                          download
                          className="w-7 h-7 glass rounded-lg flex items-center justify-center text-gray-500 hover:text-white border border-white/05 transition-all"
                        >
                          <Download size={12} />
                        </a>
                      )}
                      <Link
                        href={`/dashboard/videos/${video.id}`}
                        className="w-7 h-7 glass rounded-lg flex items-center justify-center text-gray-500 hover:text-white border border-white/05 transition-all"
                      >
                        <ArrowUpRight size={12} />
                      </Link>
                      <button
                        onClick={() => handleDelete(video.id, video.title)}
                        className="w-7 h-7 glass rounded-lg flex items-center justify-center text-gray-500 hover:text-red-400 border border-white/05 transition-all"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}