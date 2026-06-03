import '@/proxy';
import NextAuth from 'next-auth'
import type { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import GithubProvider from 'next-auth/providers/github'
import AppleProvider from 'next-auth/providers/apple'
import EmailProvider from 'next-auth/providers/email'

// --- SURGICAL ADDITION START ---
import { DrizzleAdapter } from "@auth/drizzle-adapter"
import { db } from "@/lib/db" 
// --- SURGICAL ADDITION END ---

export const authOptions: NextAuthOptions = {
  // --- SURGICAL ADDITION START ---
  adapter: DrizzleAdapter(db) as any, 
  // --- SURGICAL ADDITION END ---

  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    GithubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
    AppleProvider({
      clientId: process.env.APPLE_CLIENT_ID!,
      clientSecret: process.env.APPLE_CLIENT_SECRET!,
    }),
    EmailProvider({
      server: {
        host: process.env.EMAIL_SERVER_HOST,
        port: Number(process.env.EMAIL_SERVER_PORT),
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
      },
      from: process.env.EMAIL_FROM,
      async sendVerificationRequest({ identifier: email, url, provider }) {
        console.log(`Sending magic link to ${email}: ${url}`)
      },
    }),
  ],

  session: {
    strategy: 'jwt', // Keep as JWT to ensure your session logic doesn't break
    maxAge: 30 * 24 * 60 * 60,
  },

  pages: {
    signIn: '/auth',
    error: '/auth?error=true',
    verifyRequest: '/auth?verify=true',
  },

  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        token.userId = user.id
        token.plan = 'pro' 
        token.creditsUsed = 18
      }
      return token
    },

    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.userId as string
        session.user.plan = token.plan as string
        session.user.creditsUsed = token.creditsUsed as number
      }
      return session
    },

    async signIn({ user, account, profile }) {
      return true
    },

    async redirect({ url, baseUrl }) {
      if (url.startsWith('/')) return `${baseUrl}${url}`
      if (new URL(url).origin === baseUrl) return url
      return baseUrl + '/dashboard'
    },
  },

  events: {
    async createUser({ user }) {
      console.log(`New user created: ${user.email}`)
    },
  },

  debug: process.env.NODE_ENV === 'development',
}

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }