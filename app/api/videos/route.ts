import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { db } from '@/lib/db'
import { videos } from '@/lib/schema'
import { eq, and, sql, desc } from 'drizzle-orm'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json([], { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const search = searchParams.get('search')

  const conditions = [eq(videos.userId, session.user.id)]
  if (status && status !== 'all') conditions.push(eq(videos.status, status as any))
  if (search)
    conditions.push(
      sql`(${videos.title} ilike ${'%' + search + '%'} or ${videos.sourceUrl} ilike ${'%' + search + '%'})`
    )

  const rows = await db
    .select()
    .from(videos)
    .where(and(...conditions))
    .orderBy(desc(videos.createdAt))

  return NextResponse.json(rows)
}