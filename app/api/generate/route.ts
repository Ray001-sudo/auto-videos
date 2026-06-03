import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { db } from '@/lib/db'
import { users, videos } from '@/lib/schema'
import { eq, sql } from 'drizzle-orm'
import { randomUUID } from 'crypto'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms: number) {
  return new Promise<void>(r => setTimeout(r, ms))
}

async function updateVideoProgress(videoId: string, progress: number, detail?: string) {
  await db
    .update(videos)
    .set({ progress, updatedAt: new Date() })
    .where(eq(videos.id, videoId))
  console.log(`📊 Progress: ${progress}%${detail ? ` - ${detail}` : ''}`)
}

async function markVideoFailed(videoId: string, reason: string) {
  await db
    .update(videos)
    .set({ status: 'failed', errorMessage: reason, updatedAt: new Date() })
    .where(eq(videos.id, videoId))
}

// ─── GET — poll video status ──────────────────────────────────────────────────

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id)
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const videoId = new URL(req.url).searchParams.get('videoId')
  if (!videoId)
    return NextResponse.json({ error: 'videoId required' }, { status: 400 })

  const [video] = await db
    .select({
      status: videos.status,
      progress: videos.progress,
      videoUrl: videos.videoUrl,
      formats: videos.formats,
      errorMessage: videos.errorMessage,
    })
    .from(videos)
    .where(eq(videos.id, videoId))
    .limit(1)

  if (!video) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({
    status: video.status,
    progress: video.progress ?? 0,
    videoUrl: video.videoUrl,
    formats: video.formats,
    error: video.errorMessage,
  })
}

// ─── POST ─────────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id)
    return NextResponse.json({ error: 'Unauthenticated' }, { status: 401 })

  const body = await req.json()
  if (body.action === 'extract') return handleExtract(session.user.id, body)
  if (body.action === 'generate') return handleGenerate(session.user.id, body)
  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 1 — Scrape URL then generate scripts with Gemini
// ═══════════════════════════════════════════════════════════════════════════════

async function handleExtract(userId: string, body: any) {
  const { url } = body

  console.log('\n🔍 === FIRECRAWL EXTRACTION START ===')
  console.log(`📌 URL: ${url}`)

  // ── Credit check ──────────────────────────────────────────────────────────
  const [user] = await db
    .select({ creditsUsed: users.creditsUsed, creditsLimit: users.creditsLimit, plan: users.plan })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  if (user.plan === 'trial' && (user.creditsUsed ?? 0) >= (user.creditsLimit ?? 180)) {
    return NextResponse.json(
      { error: 'Trial credits exhausted. Please upgrade to continue.' },
      { status: 403 }
    )
  }

  // ── Firecrawl scrape (plain scrape, no LLM extraction) ────────────────────
  let pageMarkdown = ''
  let pageMetadata: Record<string, any> = {}

  try {
    const fcRes = await fetch('https://api.firecrawl.dev/v0/scrape', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.FIRECRAWL_API_KEY}`,
      },
      body: JSON.stringify({ url }),
    })

    if (fcRes.ok) {
      const fcData = await fcRes.json()
      pageMarkdown = fcData?.data?.markdown ?? fcData?.data?.content ?? ''
      pageMetadata = fcData?.data?.metadata ?? {}
      console.log(`✅ Firecrawl scraped ${pageMarkdown.length} chars`)
    } else {
      console.warn(`⚠️ Firecrawl ${fcRes.status} — continuing without page content`)
    }
  } catch (e) {
    console.warn('⚠️ Firecrawl failed — continuing without page content:', e)
  }

  // Build structured brandData from metadata + scraped content
  const brandData: Record<string, any> = {
    hero_images: (() => {
      const imgs: string[] = []
      if (pageMetadata.ogImage) imgs.push(pageMetadata.ogImage)
      if (Array.isArray(pageMetadata.image)) imgs.push(...pageMetadata.image.slice(0, 2))
      else if (pageMetadata.image) imgs.push(pageMetadata.image)
      return [...new Set(imgs)].slice(0, 3)
    })(),
    logo_url: pageMetadata.favicon ?? null,
    brand_colors: [],
    semantic_copy: {
      headline: pageMetadata.ogTitle ?? pageMetadata.title ?? new URL(url).hostname,
      subheadline: pageMetadata.ogDescription ?? pageMetadata.description ?? '',
      features: [],
      testimonials: [],
    },
    primary_cta: '',
  }

  console.log(`📦 brandData built — headline: "${brandData.semantic_copy.headline}"`)
  console.log('🔍 === FIRECRAWL EXTRACTION END ===\n')

  // ── Gemini script generation ───────────────────────────────────────────────
  console.log('🤖 === GEMINI SCRIPT GENERATION START ===')

  const geminiPrompt = `You are an elite video ad copywriter. Analyze this website and generate 3 short-form marketing video scripts.

WEBSITE URL: ${url}
PAGE TITLE: ${brandData.semantic_copy.headline}
DESCRIPTION: ${brandData.semantic_copy.subheadline}
PAGE CONTENT (excerpt):
${pageMarkdown.slice(0, 6000)}

Generate 3 video script variants (30–60 seconds each):
1. EMOTIONAL — transformation, aspiration, feeling. Hook creates emotional resonance.
2. LOGICAL — data, ROI, rational benefits. Hook states a compelling fact or number.
3. FOMO — urgency, social proof, fear of missing out. Hook references competition or time pressure.

For EACH variant provide:
- hook: opening line, max 12 words, punchy and attention-grabbing
- script: full narration, 80–120 words, spoken naturally
- scenes: array of exactly 5 detailed visual descriptions, each 15–25 words describing what the camera sees
- cta: closing call to action, max 8 words

CRITICAL: Respond with ONLY a valid JSON object. No markdown, no code fences, no preamble.
Required shape: { "emotional": { "hook": "", "script": "", "scenes": [], "cta": "" }, "logical": { ... }, "fomo": { ... } }`

  let scripts: Record<string, any> | null = null

  // Correct model list for v1beta — ordered fastest/cheapest first
  // gemini-2.0-flash-lite is the best free-tier option with highest RPM
  const GEMINI_MODELS = [
    'gemini-2.0-flash-lite',   // Free tier, 30 RPM
    'gemini-2.0-flash',        // Free tier, 15 RPM
    'gemini-1.5-flash-latest', // Paid tier fallback
    'gemini-1.5-pro-latest',   // Paid tier fallback
  ]

  outer: for (const model of GEMINI_MODELS) {
    if (scripts) break

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        console.log(`🔄 Trying Gemini model: ${model} (attempt ${attempt + 1})`)

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: geminiPrompt }] }],
              generationConfig: {
                temperature: 0.85,
                maxOutputTokens: 3000,
              },
            }),
          }
        )

        if (geminiRes.status === 429) {
          // Parse retry delay from response body
          let retryDelay = 20
          try {
            const errData = await geminiRes.json()
            const retryInfo = errData?.error?.details?.find(
              (d: any) => d['@type']?.includes('RetryInfo')
            )
            if (retryInfo?.retryDelay) {
              retryDelay = parseInt(retryInfo.retryDelay.replace('s', ''), 10) + 2
            }
          } catch { /* use default */ }

          console.warn(`⏳ Rate limited on ${model}, waiting ${retryDelay}s before retry…`)
          await sleep(retryDelay * 1000)
          continue // retry same model
        }

        if (geminiRes.status === 404) {
          console.warn(`⚠️ Model ${model} not found on this API key — skipping`)
          break // try next model immediately, don't retry
        }

        if (!geminiRes.ok) {
          const errText = await geminiRes.text()
          console.warn(`⚠️ Gemini ${model} returned ${geminiRes.status}: ${errText.slice(0, 150)}`)
          break // try next model
        }

        const gData = await geminiRes.json()
        let rawText: string = gData?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''

        // Strip accidental markdown fences
        rawText = rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim()

        // Find JSON object boundaries in case of extra text
        const jsonStart = rawText.indexOf('{')
        const jsonEnd = rawText.lastIndexOf('}')
        if (jsonStart !== -1 && jsonEnd !== -1) {
          rawText = rawText.slice(jsonStart, jsonEnd + 1)
        }

        const parsed = JSON.parse(rawText)

        // Validate structure
        if (
          parsed?.emotional?.hook &&
          parsed?.logical?.hook &&
          parsed?.fomo?.hook
        ) {
          scripts = parsed
          console.log(`✅ Scripts generated with model: ${model}`)
          break outer
        } else {
          console.warn(`⚠️ Gemini response missing required keys, retrying…`)
          if (attempt === 2) break // exhausted retries for this model
        }
      } catch (e: any) {
        console.warn(`⚠️ Gemini ${model} attempt ${attempt + 1} threw: ${e.message}`)
        if (attempt === 2) break
      }
    }
  }

  // ── Content-aware fallback scripts ────────────────────────────────────────
  if (!scripts) {
    console.warn('⚠️ All Gemini models failed — using content-aware fallback scripts')
    const siteName =
      pageMetadata.ogSiteName ??
      (() => { try { return new URL(url).hostname.replace('www.', '') } catch { return url } })()
    const headline = brandData.semantic_copy.headline || siteName
    const desc = brandData.semantic_copy.subheadline || `Discover ${siteName}`

    scripts = {
      emotional: {
        hook: `There is a better way. And you deserve to find it.`,
        script: `${headline}. ${desc}. This is the tool you have been searching for without knowing its name. Simple. Powerful. Free to start. Join thousands who already made the switch and never looked back.`,
        scenes: [
          `Person sitting at messy desk looking frustrated with their current workflow`,
          `Discovery moment as they find ${siteName}, face lights up with excitement and relief`,
          `Close-up of hands typing effortlessly, product interface glowing beautifully on screen`,
          `Split screen showing old chaotic method versus the clean new way using ${siteName}`,
          `Person smiling confidently at completed work, achievement unlocked, success feeling radiating`,
        ],
        cta: `Start for free today`,
      },
      logical: {
        hook: `Thousands of teams switched. The results speak for themselves.`,
        script: `${headline}. ${desc}. Teams using ${siteName} consistently report better results in less time. No hidden limits. No expensive tiers for basic features. The ROI is immediate and setup takes minutes, not hours.`,
        scenes: [
          `Animated counter showing number of users growing rapidly on clean dashboard screen`,
          `Productivity metrics chart showing steady upward trend over 30 day period`,
          `Side by side cost comparison between expensive competitors and ${siteName} free plan`,
          `Timer showing entire setup process completed in under three minutes on screen`,
          `Clean analytics dashboard displaying improved performance numbers across all metrics`,
        ],
        cta: `See results in minutes`,
      },
      fomo: {
        hook: `Your competitors already switched. You are still waiting.`,
        script: `While you hesitate, thousands of teams are using ${siteName} to pull ahead. ${desc}. Every day without it is a day they gain ground. There is no paywall, no credit card required. The only barrier is the decision itself.`,
        scenes: [
          `Competitors thriving on screen, camera pulls back to reveal ${siteName} powering them`,
          `Real-time notification feed showing new users joining ${siteName} every few seconds`,
          `Clock ticking rapidly, calendar pages flipping, time slipping away while others advance`,
          `Crowd of successful teams celebrating results while one person rushes to join them`,
          `Bold high-contrast call to action screen with urgency — join free before it is too late`,
        ],
        cta: `Join free — start now`,
      },
    }
  }

  console.log('🤖 === GEMINI SCRIPT GENERATION END ===\n')

  return NextResponse.json({ brandData, scripts })
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE 2 — Insert DB row, kick off async pipeline
// ═══════════════════════════════════════════════════════════════════════════════

async function handleGenerate(userId: string, body: any) {
  const {
    url, scriptVariant, script, brandData,
    useAvatar, useVoiceClone, voiceId, formats,
  } = body

  console.log('\n🎬 === VIDEO GENERATION START ===')
  console.log(`📌 URL: ${url}`)
  console.log(`🎭 Variant: ${scriptVariant}`)
  console.log(`📐 Formats: ${(formats ?? ['16:9']).join(', ')}`)

  const videoId = randomUUID()
  const hostname = (() => { try { return new URL(url).hostname.replace('www.', '') } catch { return url } })()
  const title = (brandData?.semantic_copy?.headline || hostname).slice(0, 80)

  await db.insert(videos).values({
    id: videoId,
    userId,
    sourceUrl: url,
    title,
    brandData,
    selectedVariant: scriptVariant,
    hook: script?.hook ?? '',
    script: script?.script ?? '',
    scenes: script?.scenes ?? [],
    status: 'rendering',
    progress: 5,
    useAvatar: useAvatar ?? false,
    useVoiceClone: useVoiceClone ?? false,
    voiceId: voiceId ?? null,
    hasWatermark: true,
    quality: '4K',
    formats: {},
  })

  console.log(`✅ Video record created with ID: ${videoId}`)

  // Fire-and-forget
  runGenerationPipeline(videoId, userId, {
    url,
    scriptVariant,
    script,
    brandData,
    useAvatar: useAvatar ?? false,
    useVoiceClone: useVoiceClone ?? false,
    voiceId: voiceId ?? null,
    formats: formats ?? ['16:9'],
  }).catch(async (err) => {
    console.error('💥 Pipeline uncaught error:', err)
    await markVideoFailed(videoId, err.message ?? 'Unknown error')
  })

  return NextResponse.json({ videoId }, { status: 202 })
}

// ═══════════════════════════════════════════════════════════════════════════════
// ASYNC PIPELINE
// ═══════════════════════════════════════════════════════════════════════════════

async function runGenerationPipeline(
  videoId: string,
  userId: string,
  opts: {
    url: string
    scriptVariant: string
    script: { hook?: string; script?: string; scenes?: string[]; cta?: string }
    brandData: any
    useAvatar: boolean
    useVoiceClone: boolean
    voiceId: string | null
    formats: string[]
  }
) {
  console.log(`\n🏭 === PIPELINE START for video ${videoId} ===`)

  // ── Step 1: ElevenLabs voice ──────────────────────────────────────────────
  let audioUrl: string | null = null

  if (opts.useVoiceClone && opts.voiceId && opts.script?.script) {
    console.log('🎤 Generating voice clone audio...')
    try {
      const elRes = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${opts.voiceId}`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': process.env.ELEVENLABS_API_KEY!,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: opts.script.script.slice(0, 2500),
            model_id: 'eleven_multilingual_v2',
            voice_settings: { stability: 0.5, similarity_boost: 0.75 },
          }),
        }
      )
      if (elRes.ok) {
        // Store audio URL — in production upload buffer to S3/R2
        audioUrl = `https://api.elevenlabs.io/v1/text-to-speech/${opts.voiceId}/stream`
        console.log('✅ Voice clone audio generated')
      } else {
        console.warn(`⚠️ ElevenLabs returned ${elRes.status}`)
      }
    } catch (e: any) {
      console.warn('⚠️ ElevenLabs failed (non-fatal):', e.message)
    }
  } else {
    console.log('🎤 Skipping voice clone (disabled or missing configuration)')
  }

  await updateVideoProgress(videoId, 25, 'Voice generation complete')

  // ── Step 2: Video synthesis ───────────────────────────────────────────────
  console.log('🎬 Starting video synthesis...')

  const scenes = opts.script?.scenes ?? []
  const primaryFormat = opts.formats[0] ?? '16:9'
  const veoAspect = primaryFormat === '9:16' ? '9:16' : primaryFormat === '1:1' ? '1:1' : '16:9'
  let generatedClipUrl: string | null = null

  // ── Try Google Veo ────────────────────────────────────────────────────────
  if (process.env.GOOGLE_VEO_API_KEY) {
    console.log('🎬 Trying Google Veo...')
    try {
      const veoPrompt = scenes.length > 0
        ? scenes.join(' Then, ').slice(0, 800)
        : `Professional marketing video for ${opts.url}. Cinematic 4K, clean modern aesthetic.`

      // Try the v1 endpoint first (GA), fall back to v1beta preview
      const veoEndpoints = [
        'https://generativelanguage.googleapis.com/v1/models/veo-2.0-generate-001:predictLongRunning',
        'https://generativelanguage.googleapis.com/v1beta/models/veo-3.0-generate-preview:predictLongRunning',
      ]

      for (const veoEndpoint of veoEndpoints) {
        if (generatedClipUrl) break

        const veoRes = await fetch(veoEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': process.env.GOOGLE_VEO_API_KEY,
          },
          body: JSON.stringify({
            instances: [{ prompt: veoPrompt }],
            parameters: {
              aspectRatio: veoAspect,
              durationSeconds: 8,
              sampleCount: 1,
            },
          }),
        })

        if (!veoRes.ok) {
          const errText = await veoRes.text()
          console.warn(`❌ Veo endpoint ${veoEndpoint} returned ${veoRes.status}: ${errText.slice(0, 150)}`)
          continue
        }

        const veoData = await veoRes.json()
        const operationName = veoData?.name

        if (operationName) {
          console.log(`⏳ Veo operation: ${operationName}`)
          for (let i = 0; i < 24; i++) {
            await sleep(5000)
            const opRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/${operationName}`,
              { headers: { 'x-goog-api-key': process.env.GOOGLE_VEO_API_KEY! } }
            )
            if (opRes.ok) {
              const opData = await opRes.json()
              if (opData?.done) {
                const videoUri =
                  opData?.response?.predictions?.[0]?.videoUri ??
                  opData?.response?.predictions?.[0]?.video?.uri
                if (videoUri) {
                  generatedClipUrl = videoUri
                  console.log('✅ Veo video generated')
                  break
                }
              }
            }
          }
        }
      }
    } catch (e: any) {
      console.warn(`⚠️ Veo error: ${e.message}`)
    }
  }

  // ── Try Runway Gen-3 (correct hostname: api.dev.runwayml.com) ─────────────
  if (!generatedClipUrl && process.env.RUNWAY_API_KEY) {
    console.log('🔄 Trying Runway Gen-3...')
    try {
      const runwayPrompt = (scenes[0] ?? `Professional marketing video for ${opts.url}. Cinematic, modern, clean.`).slice(0, 512)

      // Runway only accepts "16:9" or "9:16" as ratio values
      const runwayRatio = primaryFormat === '9:16' ? '9:16' : '16:9'

      // Use OG image if available; otherwise a minimal 1x1 white PNG (base64)
      const promptImage =
        opts.brandData?.hero_images?.[0] ??
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVQI12NgAAIABQAABjE+ibYAAAAASUVORK5CYII='

      const runwayRes = await fetch('https://api.dev.runwayml.com/v1/image_to_video', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RUNWAY_API_KEY}`,
          'Content-Type': 'application/json',
          'X-Runway-Version': '2024-11-06',
        },
        body: JSON.stringify({
          model: 'gen3a_turbo',
          promptImage,
          promptText: runwayPrompt,
          ratio: runwayRatio,
          duration: 10,
        }),
      })

      if (runwayRes.ok) {
        const runwayData = await runwayRes.json()
        const taskId = runwayData?.id

        if (taskId) {
          console.log(`⏳ Runway task: ${taskId}`)
          for (let i = 0; i < 30; i++) {
            await sleep(5000)
            const pollRes = await fetch(`https://api.dev.runwayml.com/v1/tasks/${taskId}`, {
              headers: {
                Authorization: `Bearer ${process.env.RUNWAY_API_KEY}`,
                'X-Runway-Version': '2024-11-06',
              },
            })
            if (pollRes.ok) {
              const pollData = await pollRes.json()
              if (pollData?.status === 'SUCCEEDED') {
                generatedClipUrl = pollData?.output?.[0] ?? null
                if (generatedClipUrl) {
                  console.log('✅ Runway video generated')
                  break
                }
              }
              if (pollData?.status === 'FAILED') {
                console.warn('❌ Runway task failed:', pollData?.failure)
                break
              }
            }
          }
        }
      } else {
        const errText = await runwayRes.text()
        console.warn(`❌ Runway returned ${runwayRes.status}: ${errText.slice(0, 300)}`)
      }
    } catch (e: any) {
      console.warn(`⚠️ Runway error: ${e.message}`)
    }
  }

  if (!generatedClipUrl) {
    console.log('⚠️ Both Veo and Runway unavailable — using image/HTML fallback in Shotstack')
  }

  await updateVideoProgress(videoId, 55, 'Video synthesis complete')

  // ── Step 3: Shotstack assembly ────────────────────────────────────────────
  console.log('🎬 Assembling final video with Shotstack...')
  console.log(`   Formats to generate: ${opts.formats.join(', ')}`)

  const exportedFormats: Record<string, string> = {}

  if (!process.env.SHOTSTACK_API_KEY) {
    console.warn('⚠️ SHOTSTACK_API_KEY not configured — skipping assembly step')
  } else {
    for (const format of opts.formats) {
      console.log(`   Processing format: ${format}`)

      try {
        const shotstackAspect =
          format === '9:16' ? '9:16' : format === '1:1' ? '1:1' : '16:9'

        // ── Build main video/image track ─────────────────────────────────
        let mainClip: any

        if (generatedClipUrl) {
          mainClip = {
            asset: { type: 'video', src: generatedClipUrl, trim: 0 },
            start: 0,
            length: 20,
            transition: { in: 'fade', out: 'fade' },
          }
        } else if (opts.brandData?.hero_images?.[0]) {
          mainClip = {
            asset: { type: 'image', src: opts.brandData.hero_images[0] },
            start: 0,
            length: 20,
            effect: 'zoomIn',
            transition: { in: 'fade', out: 'fade' },
          }
        } else {
          // Solid color HTML clip — always valid, never empty
          const w = shotstackAspect === '9:16' ? 720 : shotstackAspect === '1:1' ? 1080 : 1280
          const h = shotstackAspect === '9:16' ? 1280 : shotstackAspect === '1:1' ? 1080 : 720
          mainClip = {
            asset: {
              type: 'html',
              html: `<html><body style="margin:0;width:${w}px;height:${h}px;background:linear-gradient(135deg,#0A0A0A 0%,#1a1a2e 100%);display:flex;align-items:center;justify-content:center;"><p style="color:#00F3FF;font-family:Arial,sans-serif;font-size:42px;text-align:center;padding:40px;line-height:1.3;">${(opts.brandData?.semantic_copy?.headline ?? opts.url).replace(/</g, '&lt;')}</p></body></html>`,
              width: w,
              height: h,
            },
            start: 0,
            length: 20,
          }
        }

        // ── Build text overlay track ──────────────────────────────────────
        // Shotstack text asset spec:
        // font.size must be a NUMBER (points), not a string
        // width/height use percentage strings WITHOUT template syntax
        const textClips: any[] = []

        if (opts.script?.hook) {
          textClips.push({
            asset: {
              type: 'text',
              text: opts.script.hook.slice(0, 100),
              font: {
                family: 'Open Sans',
                size: 36,           // number, NOT "36px"
                color: '#ffffff',
                weight: '600',
              },
              alignment: { horizontal: 'center', vertical: 'center' },
              // width is a plain percentage string, no {{ }} template syntax
              width: 800,
              height: 200,
            },
            start: 1,
            length: 5,
            position: 'center',
            transition: { in: 'fade', out: 'fade' },
          })
        }

        if (opts.script?.cta) {
          textClips.push({
            asset: {
              type: 'text',
              text: opts.script.cta.slice(0, 60),
              font: {
                family: 'Open Sans',
                size: 30,
                color: '#00F3FF',
                weight: '700',
              },
              alignment: { horizontal: 'center', vertical: 'center' },
              width: 700,
              height: 150,
            },
            start: 15,
            length: 5,
            position: 'bottom',
            transition: { in: 'fade', out: 'fade' },
          })
        }

        // ── Assemble tracks ───────────────────────────────────────────────
        const tracks: any[] = [{ clips: [mainClip] }]
        if (textClips.length > 0) tracks.push({ clips: textClips })

        const ssBody: any = {
          timeline: { tracks },
          output: {
            format: 'mp4',
            resolution: 'hd',
            aspectRatio: shotstackAspect,
            fps: 25,
          },
        }

        // Only add soundtrack if we have a real hosted URL (not a streaming URL)
        if (audioUrl && audioUrl.startsWith('https://') && !audioUrl.includes('/stream')) {
          ssBody.timeline.soundtrack = {
            src: audioUrl,
            effect: 'fadeOut',
            volume: 1,
          }
        }

        const ssRes = await fetch('https://api.shotstack.io/v1/render', {
          method: 'POST',
          headers: {
            'x-api-key': process.env.SHOTSTACK_API_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(ssBody),
        })

        if (!ssRes.ok) {
          const errText = await ssRes.text()
          console.warn(`   ❌ Shotstack ${format}: ${ssRes.status} - ${errText.slice(0, 400)}`)
          continue
        }

        const ssData = await ssRes.json()
        const renderId = ssData?.response?.id

        if (!renderId) {
          console.warn(`   ❌ No render ID for ${format}`)
          continue
        }

        console.log(`   ⏳ Shotstack render started: ${renderId}`)

        // Poll for completion (Shotstack typically takes 30–120s)
        let renderUrl: string | null = null
        for (let attempt = 0; attempt < 48; attempt++) {
          await sleep(5000)
          const pollRes = await fetch(`https://api.shotstack.io/v1/render/${renderId}`, {
            headers: { 'x-api-key': process.env.SHOTSTACK_API_KEY },
          })

          if (pollRes.ok) {
            const pollData = await pollRes.json()
            const renderStatus = pollData?.response?.status

            if (renderStatus === 'done') {
              renderUrl = pollData?.response?.url ?? null
              break
            }
            if (renderStatus === 'failed') {
              console.warn(`   ❌ Shotstack render failed: ${pollData?.response?.error}`)
              break
            }
          }
        }

        if (renderUrl) {
          exportedFormats[format] = renderUrl
          console.log(`   ✅ ${format} ready: ${renderUrl}`)
        } else {
          console.warn(`   ⚠️ No URL for ${format} after polling timeout`)
        }
      } catch (e: any) {
        console.warn(`   ❌ Shotstack exception for ${format}: ${e.message}`)
      }
    }
  }

  await updateVideoProgress(videoId, 90, 'Assembly complete')

  // ── Step 4: HeyGen avatar ─────────────────────────────────────────────────
  if (opts.useAvatar && process.env.HEYGEN_API_KEY) {
    console.log('🤖 Generating HeyGen avatar...')
    try {
      const heygenRes = await fetch('https://api.heygen.com/v2/video/generate', {
        method: 'POST',
        headers: {
          'X-Api-Key': process.env.HEYGEN_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          video_inputs: [
            {
              character: { type: 'avatar', avatar_id: 'default', avatar_style: 'normal' },
              voice: {
                type: 'text',
                input_text: (opts.script?.script ?? '').slice(0, 1500),
                speed: 1.0,
              },
            },
          ],
          aspect_ratio: '16:9',
          test: false,
        }),
      })
      if (heygenRes.ok) {
        const heygenData = await heygenRes.json()
        if (heygenData?.data?.video_id) {
          await db.update(videos)
            .set({ avatarVideoUrl: heygenData.data.video_id, updatedAt: new Date() })
            .where(eq(videos.id, videoId))
          console.log(`✅ HeyGen queued: ${heygenData.data.video_id}`)
        }
      } else {
        console.warn(`⚠️ HeyGen returned ${heygenRes.status}`)
      }
    } catch (e: any) {
      console.warn('⚠️ HeyGen failed (non-fatal):', e.message)
    }
  }

  // ── Step 5: Deduct credits — safe SQL increment, no drizzle .set({}) bug ──
  const durationSeconds = 30
  console.log(`💰 Deducting ${durationSeconds} credits from user ${userId}`)

  try {
    await db.execute(
      sql`UPDATE users SET credits_used = credits_used + ${durationSeconds}, updated_at = now() WHERE id = ${userId}`
    )
  } catch (e: any) {
    // Non-fatal — don't fail the whole pipeline over credits
    console.warn('⚠️ Credits update failed (non-fatal):', e.message)
  }

  // ── Step 6: Mark video ready ──────────────────────────────────────────────
  const firstUrl = Object.values(exportedFormats)[0] ?? null

  await db.update(videos)
    .set({
      status: 'ready',
      progress: 100,
      formats: exportedFormats,
      videoUrl: firstUrl,
      durationSeconds,
      creditsConsumed: durationSeconds,
      updatedAt: new Date(),
    })
    .where(eq(videos.id, videoId))

  console.log(`✅ Video ${videoId} marked as READY`)
  console.log(`📊 Final formats: ${JSON.stringify(exportedFormats)}`)
  console.log(`🏭 === PIPELINE COMPLETE for video ${videoId} ===\n`)
}