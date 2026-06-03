import { pgTable, text, timestamp, integer, boolean, jsonb, primaryKey } from 'drizzle-orm/pg-core'
import type { AdapterAccount } from "next-auth/adapters";

const cuid = () => crypto.randomUUID()

// =================== USERS ===================
// Changed table name from 'users' to 'user' to match NextAuth expectations
export const users = pgTable('user', {
  id: text('id').primaryKey().$defaultFn(() => cuid()),
  email: text('email').notNull().unique(),
  name: text('name'),
  image: text('image'),
  // NextAuth expects 'emailVerified' (camelCase) to match the adapter's queries
  emailVerified: timestamp('emailVerified', { mode: "date" }),

  // Subscription
  plan: text('plan', { enum: ['trial', 'starter', 'pro', 'agency'] }).default('trial').notNull(),
  stripeCustomerId: text('stripe_customer_id').unique(),
  stripeSubscriptionId: text('stripe_subscription_id').unique(),
  subscriptionStatus: text('subscription_status').default('active'),
  subscriptionEndsAt: timestamp('subscription_ends_at'),

  // Credits
  creditsUsed: integer('credits_used').default(0).notNull(),
  creditsLimit: integer('credits_limit').default(180).notNull(),
  trialVideosUsed: integer('trial_videos_used').default(0).notNull(),

  // Settings
  watermarkEnabled: boolean('watermark_enabled').default(true).notNull(),
  defaultFormat: text('default_format').default('16:9'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// =================== NEXTAUTH INFRASTRUCTURE ===================

// Changed table name from 'accounts' to 'account'
export const accounts = pgTable('account', {
  userId: text('userId')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').$type<AdapterAccount["type"]>().notNull(),
  provider: text('provider').notNull(),
  providerAccountId: text('providerAccountId').notNull(),
  refresh_token: text('refresh_token'),
  access_token: text('access_token'),
  expires_at: integer('expires_at'),
  token_type: text('token_type'),
  scope: text('scope'),
  id_token: text('id_token'),
  session_state: text('session_state'),
}, (account) => ({
  compoundKey: primaryKey({ columns: [account.provider, account.providerAccountId] }),
}))

// Changed table name from 'sessions' to 'session'
export const sessions = pgTable('session', {
  sessionToken: text('sessionToken').notNull().primaryKey(),
  userId: text('userId')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires', { mode: "date" }).notNull(),
})

// Changed table name from 'verification_tokens' to 'verificationToken'
export const verificationTokens = pgTable('verificationToken', {
  identifier: text('identifier').notNull(),
  token: text('token').notNull(),
  expires: timestamp('expires', { mode: "date" }).notNull(),
}, (vt) => ({
  compoundKey: primaryKey({ columns: [vt.identifier, vt.token] }),
}))

// =================== APP SPECIFIC TABLES ===================

export const videos = pgTable('videos', {
  id: text('id').primaryKey().$defaultFn(() => cuid()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  sourceUrl: text('source_url').notNull(),
  title: text('title').notNull(),
  brandData: jsonb('brand_data'),
  selectedVariant: text('selected_variant', { enum: ['emotional', 'logical', 'fomo'] }),
  hook: text('hook'),
  script: text('script'),
  scenes: jsonb('scenes'),
  status: text('status', { enum: ['pending', 'extracting', 'scripting', 'rendering', 'assembling', 'ready', 'failed'] }).default('pending').notNull(),
  errorMessage: text('error_message'),
  progress: integer('progress').default(0),
  videoUrl: text('video_url'),
  formats: jsonb('formats'),
  quality: text('quality', { enum: ['1080p', '4K'] }).default('1080p'),
  durationSeconds: integer('duration_seconds'),
  useAvatar: boolean('use_avatar').default(false),
  avatarVideoUrl: text('avatar_video_url'),
  useVoiceClone: boolean('use_voice_clone').default(false),
  voiceId: text('voice_id'),
  hasWatermark: boolean('has_watermark').default(true),
  hasHotspot: boolean('has_hotspot').default(false),
  hotspotConfig: jsonb('hotspot_config'),
  creditsConsumed: integer('credits_consumed').default(0),
  views: integer('views').default(0),
  clicks: integer('clicks').default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const brandKits = pgTable('brand_kits', {
  id: text('id').primaryKey().$defaultFn(() => cuid()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  logoUrl: text('logo_url'),
  primaryColor: text('primary_color'),
  secondaryColor: text('secondary_color'),
  accentColor: text('accent_color'),
  fontHeading: text('font_heading'),
  fontBody: text('font_body'),
  voiceId: text('voice_id'),
  isDefault: boolean('is_default').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const voiceClones = pgTable('voice_clones', {
  id: text('id').primaryKey().$defaultFn(() => cuid()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  elevenLabsVoiceId: text('eleven_labs_voice_id').notNull(),
  sampleUrl: text('sample_url').notNull(),
  language: text('language').default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const bulkJobs = pgTable('bulk_jobs', {
  id: text('id').primaryKey().$defaultFn(() => cuid()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  csvUrl: text('csv_url'),
  urls: jsonb('urls'),
  status: text('status', { enum: ['pending', 'processing', 'completed', 'failed'] }).default('pending'),
  totalUrls: integer('total_urls').default(0),
  completedUrls: integer('completed_urls').default(0),
  failedUrls: integer('failed_urls').default(0),
  videoIds: jsonb('video_ids'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
})

export const apiKeys = pgTable('api_keys', {
  id: text('id').primaryKey().$defaultFn(() => cuid()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  key: text('key').notNull().unique(),
  lastUsedAt: timestamp('last_used_at'),
  requestCount: integer('request_count').default(0),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})