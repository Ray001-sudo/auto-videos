import { getBrandKits, getVoiceClones } from '@/lib/actions'
import GenerateClient from './GenerateClient'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{ url?: string }>
}

export default async function GeneratePage({ searchParams }: PageProps) {
  // Next.js 15: searchParams is a Promise and must be awaited
  const resolvedParams = await searchParams

  const [brandKits, voiceClones] = await Promise.all([
    getBrandKits(),
    getVoiceClones(),
  ])

  return (
    <GenerateClient
      initialUrl={resolvedParams.url ?? ''}
      brandKits={brandKits}
      voiceClones={voiceClones}
    />
  )
}