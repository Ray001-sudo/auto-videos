import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { db } from '@/lib/db'
import { voiceClones, users } from '@/lib/schema'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  // Check plan
  const [user] = await db.select({ plan: users.plan }).from(users).where(eq(users.id, session.user.id)).limit(1)
  if (user?.plan === 'trial' || user?.plan === 'starter') {
    return NextResponse.json({ error: 'Voice cloning requires Pro plan or above.' }, { status: 403 })
  }

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  const name = formData.get('name') as string | null

  if (!file || !name) {
    return NextResponse.json({ error: 'File and name are required' }, { status: 400 })
  }

  // Upload to ElevenLabs
  const elFormData = new FormData()
  elFormData.append('name', name)
  elFormData.append('files', file)

  const elRes = await fetch('https://api.elevenlabs.io/v1/voices/add', {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY! },
    body: elFormData,
  })

  if (!elRes.ok) {
    const err = await elRes.json().catch(() => ({}))
    return NextResponse.json(
      { error: err?.detail?.message ?? 'ElevenLabs voice cloning failed' },
      { status: elRes.status }
    )
  }

  const elData = await elRes.json()
  const elevenLabsVoiceId: string = elData.voice_id

  // Store in DB
  const [clone] = await db
    .insert(voiceClones)
    .values({
      id: randomUUID(),
      userId: session.user.id,
      name,
      elevenLabsVoiceId,
      sampleUrl: '',   // ElevenLabs hosts the sample
      language: 'en',
    })
    .returning()

  return NextResponse.json(clone, { status: 201 })
}