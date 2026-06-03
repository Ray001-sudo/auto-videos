# AutoVideo AI 🎬

> Turn any URL into professional marketing videos in under 90 seconds. Powered by Google Veo 3.1, Gemini 1.5 Pro, and a full AI production pipeline.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, React 18, TypeScript |
| Styling | Tailwind CSS, Framer Motion, AOS |
| Database | PostgreSQL (Neon.tech), Drizzle ORM |
| Auth | NextAuth.js (Google, GitHub, Apple, Magic Links) |
| AI - Script | Google Gemini 1.5 Pro |
| AI - Video | Google Veo 3.1 (primary), Runway Gen-3 (fallback) |
| Scraping | Firecrawl API |
| Assembly | Shotstack API |
| Avatar | HeyGen API |
| Voice | ElevenLabs API |
| Payments | Stripe (metered billing for Agency overages) |
| State | Zustand |

---

## Features

### Landing Page
- ✅ Hyper-modern dark mode (Deep Charcoal `#0A0A0A`, Neon Cyan `#00F3FF`, Electric Violet `#8B5CF6`)
- ✅ Bento Box Grid features section
- ✅ Glassmorphism cards (backdrop-blur: 20px)
- ✅ Framer Motion transitions
- ✅ AOS scroll animations
- ✅ Magnetic buttons (cursor follows within 80px radius)
- ✅ Aurora URL input field (glowing animated border on hover/focus)
- ✅ Custom cursor (Play icon on video thumbnails, Plus icon on CTAs)
- ✅ Trust Ticker (live notification toasts)
- ✅ Video testimonial bubble (bottom-right floating player)
- ✅ Auto-scrolling Wall of Love (masonry review grid)
- ✅ Typewriter headline animation

### Authentication
- ✅ Glassmorphic auth page
- ✅ Google, GitHub, Apple OAuth
- ✅ Magic link (passwordless email)
- ✅ NextAuth with JWT sessions
- ✅ Protected dashboard routes

### Dashboard
- ✅ Sidebar navigation with credit usage bar
- ✅ Dashboard overview with stats, recent videos, activity feed
- ✅ Video generation wizard (5-step: URL → Extract → Script → Render → Export)
- ✅ 3 A/B script variants (Emotional, Logical, FOMO)
- ✅ Real-time progress UI with step-by-step status
- ✅ AI Spokesperson toggle (HeyGen)
- ✅ Voice Clone toggle (ElevenLabs)
- ✅ Social Pack format selector (16:9, 9:16, 1:1)
- ✅ Video library with search/filter
- ✅ Analytics with bar chart
- ✅ Brand Kits management
- ✅ Voice Library with clone upload
- ✅ Team management with invites
- ✅ Billing with Stripe integration
- ✅ API Key management
- ✅ Settings page

### Monetization
- ✅ 7-day free trial (3 videos max, watermark applied)
- ✅ Starter ($29/mo) — 10 min, 1080p, standard voices
- ✅ Pro ($79/mo) — 30 min, 4K, voice cloning, brand kits, no watermark
- ✅ Agency ($249/mo) — 120 min, API access, bulk CSV, white-label
- ✅ Stripe Checkout + Customer Portal
- ✅ Stripe webhooks for subscription lifecycle
- ✅ Metered billing for Agency overages

---

## Quick Start

### 1. Clone and Install

```bash
git clone https://github.com/your-org/autovideo-ai.git
cd autovideo-ai
npm install
```

### 2. Environment Variables

```bash
cp .env.example .env.local
```

Fill in all keys in `.env.local`. See [API Setup](#api-setup) below.

### 3. Database Setup (Neon.tech)

1. Create a free database at [neon.tech](https://neon.tech)
2. Copy the connection string to `DATABASE_URL`
3. Run migrations:

```bash
npx tsx node_modules/drizzle-kit/bin.cjs push
```

### 4. Stripe Setup

1. Create products in Stripe Dashboard:
   - Starter: $29/month recurring
   - Pro: $79/month recurring  
   - Agency: $249/month recurring + metered overage price
2. Copy price IDs to `.env.local`
3. Set up webhook endpoint: `https://yourdomain.com/api/stripe`
4. Events to listen to:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
   - `checkout.session.completed`

### 5. Run Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

---

## API Setup

### Firecrawl (URL Extraction)
1. Sign up at [firecrawl.dev](https://firecrawl.dev)
2. Get API key → `FIRECRAWL_API_KEY`

### Google Gemini (Script Generation)
1. Enable Gemini API in [Google AI Studio](https://aistudio.google.com)
2. Get API key → `GEMINI_API_KEY`

### Google Veo 3.1 (Video Synthesis)
1. Apply for access at [Google DeepMind](https://deepmind.google/technologies/veo/)
2. Get API key → `GOOGLE_VEO_API_KEY`
> Note: Veo is in limited preview. The API call structure in `/app/api/generate/route.ts` uses the preview endpoint. Runway Gen-3 can be used as fallback.

### Shotstack (Video Assembly)
1. Sign up at [shotstack.io](https://shotstack.io)
2. Get API key → `SHOTSTACK_API_KEY`

### HeyGen (AI Avatar)
1. Sign up at [heygen.com](https://heygen.com)
2. Get API key → `HEYGEN_API_KEY`

### ElevenLabs (Voice Cloning)
1. Sign up at [elevenlabs.io](https://elevenlabs.io)
2. Get API key → `ELEVENLABS_API_KEY`

### OAuth Providers

**Google:**
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create OAuth 2.0 credentials
3. Add redirect: `https://yourdomain.com/api/auth/callback/google`

**GitHub:**
1. Go to GitHub → Settings → Developer Settings → OAuth Apps
2. Add callback: `https://yourdomain.com/api/auth/callback/github`

**Apple:**
1. Apple Developer Account → Certificates, Identifiers & Profiles
2. Configure Sign In with Apple service

---

## Database Schema

The schema (`lib/schema.ts`) includes:

| Table | Description |
|-------|-------------|
| `users` | User profiles, plans, credit balances |
| `videos` | Generated video metadata, status, formats |
| `brand_kits` | Saved brand colors, fonts, logos |
| `voice_clones` | ElevenLabs voice clone references |
| `bulk_jobs` | Agency batch processing jobs |
| `api_keys` | User API key management |
| `accounts` | NextAuth OAuth accounts |
| `sessions` | NextAuth sessions |

Run `npm run db:studio` to open Drizzle Studio for a visual database browser.

---

## Project Structure

```
autovideo-ai/
├── app/
│   ├── page.tsx                    # Landing page
│   ├── layout.tsx                  # Root layout (cursor, toast, fonts)
│   ├── auth/
│   │   └── page.tsx               # Auth page (OAuth + Magic Link)
│   ├── dashboard/
│   │   ├── layout.tsx             # Dashboard shell (sidebar + header)
│   │   ├── page.tsx               # Dashboard overview
│   │   ├── generate/page.tsx      # Video generation wizard
│   │   ├── videos/page.tsx        # Video library
│   │   ├── analytics/page.tsx     # Analytics
│   │   ├── brands/page.tsx        # Brand Kits
│   │   ├── voices/page.tsx        # Voice Library
│   │   ├── team/page.tsx          # Team management
│   │   ├── billing/page.tsx       # Stripe billing
│   │   ├── api/page.tsx           # API Keys
│   │   └── settings/page.tsx      # User settings
│   └── api/
│       ├── generate/route.ts      # Video generation pipeline
│       ├── stripe/route.ts        # Stripe webhooks + checkout
│       └── auth/[...nextauth]/    # NextAuth handler
├── components/
│   ├── ui/
│   │   ├── CustomCursor.tsx       # Custom cursor with state detection
│   │   ├── MagneticButton.tsx     # Magnetic CTA buttons
│   │   └── GlassCard.tsx          # Glassmorphism card
│   └── landing/
│       ├── Navbar.tsx             # Sticky glassmorphic navbar
│       ├── HeroSection.tsx        # Hero with aurora URL input
│       ├── FeaturesSection.tsx    # Bento box grid
│       ├── HowItWorksSection.tsx  # 4-step process
│       ├── PricingSection.tsx     # 3-tier pricing
│       ├── ReviewsSection.tsx     # Auto-scrolling wall of love
│       ├── Footer.tsx             # Footer
│       ├── TrustTicker.tsx        # Live notification toasts
│       └── VideoTestimonialBubble.tsx  # Floating video testimonials
├── lib/
│   ├── schema.ts                  # Drizzle ORM schema
│   ├── db.ts                      # Neon database connection
│   └── store.ts                   # Zustand state management
├── styles/
│   └── globals.css                # Global styles, custom cursor, glassmorphism
├── .env.example                   # Environment variable template
└── README.md
```

---

## Deployment

### Vercel (Recommended)

```bash
npm install -g vercel
vercel --prod
```

Add all environment variables in Vercel Dashboard → Settings → Environment Variables.

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY . .
RUN npm ci --production
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## Roadmap

- [ ] Runway Gen-3 fallback integration
- [ ] Hotspot CTA editor (drag-and-drop)
- [ ] White-label domain setup (Agency)
- [ ] Bulk CSV processing UI
- [ ] A/B test tracking per video
- [ ] Video analytics embed code
- [ ] Zapier/Make.com integration
- [ ] Mobile app (React Native)

---

## License

MIT License — see LICENSE for details.

Built with ❤️ using Next.js 15, Google Veo 3.1, and Gemini Pro.
