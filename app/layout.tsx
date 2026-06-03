'use client'

import type { Metadata } from 'next'
import '../styles/globals.css'
import CustomCursor from '@/components/ui/CustomCursor'
import TrustTicker from '@/components/landing/TrustTicker'
import { Toaster } from 'react-hot-toast'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-charcoal text-white antialiased">
        <CustomCursor />
        {children}
        <TrustTicker />
        <Toaster
          position="bottom-right"
          toastOptions={{
            className: 'toast-glass',
            duration: 4000,
          }}
        />
      </body>
    </html>
  )
}
