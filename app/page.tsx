'use client'

import { useEffect } from 'react'
import Navbar from '@/components/landing/Navbar'
import HeroSection from '@/components/landing/HeroSection'
import FeaturesSection from '@/components/landing/FeaturesSection'
import HowItWorksSection from '@/components/landing/HowItWorksSection'
import PricingSection from '@/components/landing/PricingSection'
import ReviewsSection from '@/components/landing/ReviewsSection'
import Footer from '@/components/landing/Footer'
import VideoTestimonialBubble from '@/components/landing/VideoTestimonialBubble'

export default function HomePage() {
  useEffect(() => {
    // Initialize AOS
    const initAOS = async () => {
      const AOS = (await import('aos')).default
      await import('aos/dist/aos.css')
      AOS.init({
        duration: 700,
        easing: 'ease-out-cubic',
        once: true,
        offset: 60,
      })
    }
    initAOS()
  }, [])

  return (
    <main className="min-h-screen bg-charcoal">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <HowItWorksSection />
      <PricingSection />
      <ReviewsSection />
      <Footer />
      <VideoTestimonialBubble />
    </main>
  )
}
