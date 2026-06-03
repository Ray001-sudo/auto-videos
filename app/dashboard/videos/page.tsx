import { Suspense } from 'react'
import { getVideos } from '@/lib/actions'
import VideosClient from './VideosClient'

export const dynamic = 'force-dynamic'

interface PageProps {
  // Next.js 15: searchParams is a Promise
  searchParams: Promise<{ status?: string; search?: string }>
}

export default async function VideosPage({ searchParams }: PageProps) {
  const resolvedParams = await searchParams

  const videos = await getVideos({
    status: resolvedParams.status,
    search: resolvedParams.search,
  })

  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="glass rounded-2xl border border-white/06 overflow-hidden animate-pulse"
            >
              <div className="aspect-video bg-charcoal-mid" />
              <div className="p-4 space-y-2">
                <div className="h-4 bg-white/05 rounded w-3/4" />
                <div className="h-3 bg-white/03 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      }
    >
      <VideosClient
        initialVideos={videos}
        initialStatus={resolvedParams.status ?? 'all'}
        initialSearch={resolvedParams.search ?? ''}
      />
    </Suspense>
  )
}