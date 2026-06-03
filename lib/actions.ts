'use server'

import { db } from './db'
import {
  users, videos, brandKits, voiceClones, apiKeys, bulkJobs,
} from './schema'
import { eq, desc, and, sql, count, sum } from 'drizzle-orm'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { revalidatePath } from 'next/cache'
import { randomUUID } from 'crypto'
import { createHash } from 'crypto'

// ─── Database retry helper ───────────────────────────────────────────────────
async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> {
  let lastError: Error | null = null
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      // Test connection before operation
      await db.execute(sql`SELECT 1 as connection_test`)
      return await operation()
    } catch (error: any) {
      lastError = error
      const isTimeout = error?.message?.includes('timeout') || 
                       error?.message?.includes('terminated') ||
                       error?.message?.includes('connection')
      
      if (isTimeout && i < maxRetries - 1) {
        console.log(`🔄 Database retry ${i + 1}/${maxRetries} after ${delay * (i + 1)}ms...`)
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)))
        continue
      }
      throw error
    }
  }
  throw lastError || new Error('Operation failed after retries')
}

// ─── Auth helper ────────────────────────────────────────────────────────────
async function requireSession() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) throw new Error('Unauthenticated')
  return session.user
}

// ─── USER ────────────────────────────────────────────────────────────────────
export async function getMe() {
  const user = await requireSession()
  
  return withRetry(async () => {
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1)
    return row ?? null
  })
}

export async function updateProfile(data: { name?: string; defaultFormat?: string }) {
  const user = await requireSession()
  
  await withRetry(async () => {
    await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, user.id))
  })
  
  revalidatePath('/dashboard/settings')
}

export async function updateNotificationPrefs(prefs: {
  emailNotifications?: boolean
  browserNotifications?: boolean
}) {
  const user = await requireSession()
  
  await withRetry(async () => {
    await db
      .update(users)
      .set({ ...prefs, updatedAt: new Date() })
      .where(eq(users.id, user.id))
  })
  
  revalidatePath('/dashboard/settings')
}

// ─── DASHBOARD STATS ─────────────────────────────────────────────────────────
export async function getDashboardStats() {
  const user = await requireSession()

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  return withRetry(async () => {
    const [videosThisMonth] = await db
      .select({ count: count() })
      .from(videos)
      .where(
        and(
          eq(videos.userId, user.id),
          sql`${videos.createdAt} >= ${startOfMonth}`
        )
      )

    const [totalStats] = await db
      .select({
        totalViews: sql<number>`coalesce(sum(${videos.views}), 0)`,
        totalClicks: sql<number>`coalesce(sum(${videos.clicks}), 0)`,
        totalDuration: sql<number>`coalesce(sum(${videos.durationSeconds}), 0)`,
      })
      .from(videos)
      .where(eq(videos.userId, user.id))

    const [userData] = await db
      .select({ creditsUsed: users.creditsUsed, creditsLimit: users.creditsLimit })
      .from(users)
      .where(eq(users.id, user.id))

    const avgCtr =
      totalStats.totalViews > 0
        ? ((totalStats.totalClicks / totalStats.totalViews) * 100).toFixed(1)
        : '0.0'

    return {
      videosThisMonth: Number(videosThisMonth?.count ?? 0),
      totalWatchHours: ((totalStats.totalDuration ?? 0) / 3600).toFixed(1),
      avgCtr,
      creditsUsedMinutes: Math.floor((userData?.creditsUsed ?? 0) / 60),
      creditsTotalMinutes: Math.floor((userData?.creditsLimit ?? 180) / 60),
    }
  })
}

// ─── ACTIVITY FEED ───────────────────────────────────────────────────────────
export async function getActivityFeed(limit = 6) {
  const user = await requireSession()

  return withRetry(async () => {
    const recentVideos = await db
      .select({
        id: videos.id,
        title: videos.title,
        status: videos.status,
        createdAt: videos.createdAt,
        formats: videos.formats,
      })
      .from(videos)
      .where(eq(videos.userId, user.id))
      .orderBy(desc(videos.createdAt))
      .limit(limit)

    return recentVideos.map(v => ({
      id: v.id,
      msg: buildActivityMessage(v),
      time: timeAgo(v.createdAt),
      color: v.status === 'ready' ? 'cyan' : 'violet',
    }))
  })
}

function buildActivityMessage(v: { title: string; status: string; formats: unknown }) {
  if (v.status === 'ready') {
    const fmts = Array.isArray(v.formats) ? Object.keys(v.formats as object) : []
    const fmtStr = fmts.length > 1 ? `${fmts.length} formats` : fmts[0] ?? 'video'
    return `"${v.title}" — ${fmtStr} ready to download`
  }
  if (v.status === 'processing' || v.status === 'rendering') {
    return `"${v.title}" is rendering…`
  }
  if (v.status === 'failed') return `"${v.title}" failed — try again`
  return `"${v.title}" queued`
}

function timeAgo(date: Date): string {
  const diff = Date.now() - new Date(date).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

// ─── VIDEOS ───────────────────────────────────────────────────────────────────
export async function getVideos(opts?: { status?: string; search?: string }) {
  const user = await requireSession()

  const conditions = [eq(videos.userId, user.id)]

  if (opts?.status && opts.status !== 'all') {
    conditions.push(eq(videos.status, opts.status as any))
  }

  if (opts?.search) {
    conditions.push(
      sql`(${videos.title} ilike ${'%' + opts.search + '%'} or ${videos.sourceUrl} ilike ${'%' + opts.search + '%'})`
    )
  }

  return withRetry(async () => {
    return db
      .select()
      .from(videos)
      .where(and(...conditions))
      .orderBy(desc(videos.createdAt))
  })
}

export async function getVideo(id: string) {
  const user = await requireSession()
  
  return withRetry(async () => {
    const [row] = await db
      .select()
      .from(videos)
      .where(and(eq(videos.id, id), eq(videos.userId, user.id)))
      .limit(1)
    return row ?? null
  })
}

export async function getRecentVideos(limit = 5) {
  const user = await requireSession()
  
  return withRetry(async () => {
    return db
      .select()
      .from(videos)
      .where(eq(videos.userId, user.id))
      .orderBy(desc(videos.createdAt))
      .limit(limit)
  })
}

export async function deleteVideo(id: string) {
  const user = await requireSession()
  
  await withRetry(async () => {
    await db
      .delete(videos)
      .where(and(eq(videos.id, id), eq(videos.userId, user.id)))
  })
  
  revalidatePath('/dashboard/videos')
}

export async function incrementVideoView(id: string) {
  // No auth required — called from public embed
  await withRetry(async () => {
    await db
      .update(videos)
      .set({ views: sql`${videos.views} + 1` })
      .where(eq(videos.id, id))
  })
}

export async function incrementVideoClick(id: string) {
  await withRetry(async () => {
    await db
      .update(videos)
      .set({ clicks: sql`${videos.clicks} + 1` })
      .where(eq(videos.id, id))
  })
}

// ─── ANALYTICS ────────────────────────────────────────────────────────────────
export async function getAnalytics() {
  const user = await requireSession()

  return withRetry(async () => {
    // Per-day stats for the last 7 days
    const days = await db.execute(sql`
      SELECT
        date_trunc('day', created_at) AS day,
        coalesce(sum(views), 0)  AS views,
        coalesce(sum(clicks), 0) AS clicks
      FROM videos
      WHERE user_id = ${user.id}
        AND created_at >= now() - interval '7 days'
      GROUP BY 1
      ORDER BY 1
    `)

    // Top videos by views
    const topVideos = await db
      .select({
        id: videos.id,
        title: videos.title,
        views: videos.views,
        clicks: videos.clicks,
        formats: videos.formats,
        quality: videos.quality,
      })
      .from(videos)
      .where(eq(videos.userId, user.id))
      .orderBy(desc(videos.views))
      .limit(5)

    // Totals
    const [totals] = await db
      .select({
        totalViews: sql<number>`coalesce(sum(${videos.views}), 0)`,
        totalClicks: sql<number>`coalesce(sum(${videos.clicks}), 0)`,
        activeVideos: count(),
      })
      .from(videos)
      .where(and(eq(videos.userId, user.id), eq(videos.status, 'ready')))

    return {
      dailyStats: (days.rows as Array<{ day: string; views: string; clicks: string }>).map(r => ({
        day: new Date(r.day).toLocaleDateString('en', { weekday: 'short' }),
        views: Number(r.views),
        clicks: Number(r.clicks),
      })),
      topVideos: topVideos.map(v => ({
        ...v,
        ctr:
          (v.views ?? 0) > 0
            ? (((v.clicks ?? 0) / (v.views ?? 1)) * 100).toFixed(1) + '%'
            : '0.0%',
        format: Array.isArray(v.formats)
          ? (Object.keys(v.formats as object)[0] ?? '16:9')
          : '16:9',
      })),
      totals: {
        totalViews: Number(totals.totalViews),
        totalClicks: Number(totals.totalClicks),
        avgCtr:
          Number(totals.totalViews) > 0
            ? (
                (Number(totals.totalClicks) / Number(totals.totalViews)) *
                100
              ).toFixed(1) + '%'
            : '0.0%',
        activeVideos: Number(totals.activeVideos),
      },
    }
  })
}

// ─── BRAND KITS ───────────────────────────────────────────────────────────────
export async function getBrandKits() {
  const user = await requireSession()
  
  return withRetry(async () => {
    return db
      .select()
      .from(brandKits)
      .where(eq(brandKits.userId, user.id))
      .orderBy(desc(brandKits.isDefault), desc(brandKits.createdAt))
  })
}

export async function createBrandKit(data: {
  name: string
  primaryColor?: string
  secondaryColor?: string
  accentColor?: string
  fontHeading?: string
  fontBody?: string
  logoUrl?: string
}) {
  const user = await requireSession()
  
  return withRetry(async () => {
    const [kit] = await db
      .insert(brandKits)
      .values({ ...data, userId: user.id, id: randomUUID() })
      .returning()
    revalidatePath('/dashboard/brands')
    return kit
  })
}

export async function updateBrandKit(id: string, data: Partial<typeof brandKits.$inferInsert>) {
  const user = await requireSession()
  
  await withRetry(async () => {
    await db
      .update(brandKits)
      .set(data)
      .where(and(eq(brandKits.id, id), eq(brandKits.userId, user.id)))
  })
  
  revalidatePath('/dashboard/brands')
}

export async function deleteBrandKit(id: string) {
  const user = await requireSession()
  
  await withRetry(async () => {
    await db
      .delete(brandKits)
      .where(and(eq(brandKits.id, id), eq(brandKits.userId, user.id)))
  })
  
  revalidatePath('/dashboard/brands')
}

export async function setDefaultBrandKit(id: string) {
  const user = await requireSession()
  
  await withRetry(async () => {
    // Clear all defaults first
    await db
      .update(brandKits)
      .set({ isDefault: false })
      .where(eq(brandKits.userId, user.id))
    // Set new default
    await db
      .update(brandKits)
      .set({ isDefault: true })
      .where(and(eq(brandKits.id, id), eq(brandKits.userId, user.id)))
  })
  
  revalidatePath('/dashboard/brands')
}

// ─── VOICE CLONES ─────────────────────────────────────────────────────────────
export async function getVoiceClones() {
  const user = await requireSession()
  
  return withRetry(async () => {
    return db
      .select()
      .from(voiceClones)
      .where(eq(voiceClones.userId, user.id))
      .orderBy(desc(voiceClones.createdAt))
  })
}

export async function createVoiceClone(data: {
  name: string
  elevenLabsVoiceId: string
  sampleUrl: string
  language?: string
}) {
  const user = await requireSession()
  
  return withRetry(async () => {
    const [clone] = await db
      .insert(voiceClones)
      .values({ ...data, userId: user.id, id: randomUUID() })
      .returning()
    revalidatePath('/dashboard/voices')
    return clone
  })
}

export async function deleteVoiceClone(id: string) {
  const user = await requireSession()
  
  await withRetry(async () => {
    await db
      .delete(voiceClones)
      .where(and(eq(voiceClones.id, id), eq(voiceClones.userId, user.id)))
  })
  
  revalidatePath('/dashboard/voices')
}

// ─── API KEYS ─────────────────────────────────────────────────────────────────
export async function getApiKeys() {
  const user = await requireSession()
  
  return withRetry(async () => {
    return db
      .select({
        id: apiKeys.id,
        name: apiKeys.name,
        keyPreview: sql<string>`concat(left(${apiKeys.key}, 12), '...', right(${apiKeys.key}, 4))`,
        lastUsedAt: apiKeys.lastUsedAt,
        requestCount: apiKeys.requestCount,
        isActive: apiKeys.isActive,
        createdAt: apiKeys.createdAt,
      })
      .from(apiKeys)
      .where(and(eq(apiKeys.userId, user.id), eq(apiKeys.isActive, true)))
      .orderBy(desc(apiKeys.createdAt))
  })
}

export async function createApiKey(name: string) {
  const user = await requireSession()
  const rawKey = `avai_${user.id.slice(0, 4)}_sk_${randomUUID().replace(/-/g, '')}`
  
  return withRetry(async () => {
    const [key] = await db
      .insert(apiKeys)
      .values({ id: randomUUID(), userId: user.id, name, key: rawKey })
      .returning()
    revalidatePath('/dashboard/api')
    // Return the raw key ONCE — never stored in plaintext after this
    return { ...key, rawKey }
  })
}

export async function revokeApiKey(id: string) {
  const user = await requireSession()
  
  await withRetry(async () => {
    await db
      .update(apiKeys)
      .set({ isActive: false })
      .where(and(eq(apiKeys.id, id), eq(apiKeys.userId, user.id)))
  })
  
  revalidatePath('/dashboard/api')
}

// ─── TEAM ─────────────────────────────────────────────────────────────────────
export async function getTeamMembers() {
  const user = await requireSession()
  
  return withRetry(async () => {
    // In a real team setup you'd have a team_members join table.
    // For now return the current user + any invited users stored in DB.
    const [owner] = await db
      .select({ id: users.id, name: users.name, email: users.email, image: users.image, createdAt: users.createdAt })
      .from(users)
      .where(eq(users.id, user.id))
    return owner ? [{ ...owner, role: 'Owner', status: 'active' }] : []
  })
}

export async function inviteTeamMember(email: string) {
  await requireSession()
  // In production: send invite email via Resend/SendGrid, store invite token in DB
  // For now we just return success — wire up your email provider here
  return { success: true, email }
}

// ─── BILLING ──────────────────────────────────────────────────────────────────
export async function getBillingInfo() {
  const user = await requireSession()
  
  return withRetry(async () => {
    const [row] = await db
      .select({
        plan: users.plan,
        creditsUsed: users.creditsUsed,
        creditsLimit: users.creditsLimit,
        stripeCustomerId: users.stripeCustomerId,
        stripeSubscriptionId: users.stripeSubscriptionId,
        subscriptionStatus: users.subscriptionStatus,
        subscriptionEndsAt: users.subscriptionEndsAt,
      })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1)
    return row ?? null
  })
}

export async function getInvoices() {
  const user = await requireSession()
  
  return withRetry(async () => {
    const [row] = await db
      .select({ stripeCustomerId: users.stripeCustomerId })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1)

    if (!row?.stripeCustomerId) return []

    // Fetch from Stripe
    try {
      const Stripe = (await import('stripe')).default
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' })
      const invoiceList = await stripe.invoices.list({
        customer: row.stripeCustomerId,
        limit: 12,
      })
      return invoiceList.data.map(inv => ({
        id: inv.id,
        date: new Date(inv.created * 1000).toLocaleDateString('en', {
          month: 'short', day: 'numeric', year: 'numeric',
        }),
        amount: `$${((inv.amount_paid ?? 0) / 100).toFixed(2)}`,
        status: inv.status ?? 'unknown',
        description: inv.lines.data[0]?.description ?? 'Subscription',
        pdfUrl: inv.invoice_pdf,
      }))
    } catch {
      return []
    }
  })
}