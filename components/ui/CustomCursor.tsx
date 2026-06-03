'use client'

import { useEffect, useRef } from 'react'
import { Play, Plus } from 'lucide-react'

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const playIconRef = useRef<HTMLDivElement>(null)
  const plusIconRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let mouseX = 0, mouseY = 0
    let ringX = 0, ringY = 0

    const moveCursor = (e: MouseEvent) => {
      mouseX = e.clientX
      mouseY = e.clientY

      if (dotRef.current) {
        dotRef.current.style.left = `${mouseX}px`
        dotRef.current.style.top = `${mouseY}px`
      }
      if (playIconRef.current) {
        playIconRef.current.style.left = `${mouseX}px`
        playIconRef.current.style.top = `${mouseY}px`
      }
      if (plusIconRef.current) {
        plusIconRef.current.style.left = `${mouseX}px`
        plusIconRef.current.style.top = `${mouseY}px`
      }

      // Detect what's under cursor
      const target = e.target as HTMLElement
      if (target.closest('.video-thumb')) {
        document.body.classList.add('cursor-play')
        document.body.classList.remove('cursor-plus')
      } else if (target.closest('.cursor-plus-trigger')) {
        document.body.classList.add('cursor-plus')
        document.body.classList.remove('cursor-play')
      } else {
        document.body.classList.remove('cursor-play', 'cursor-plus')
      }
    }

    const animateRing = () => {
      ringX += (mouseX - ringX) * 0.12
      ringY += (mouseY - ringY) * 0.12

      if (ringRef.current) {
        ringRef.current.style.left = `${ringX}px`
        ringRef.current.style.top = `${ringY}px`
      }

      requestAnimationFrame(animateRing)
    }

    document.addEventListener('mousemove', moveCursor)
    animateRing()

    return () => {
      document.removeEventListener('mousemove', moveCursor)
    }
  }, [])

  return (
    <>
      <div ref={dotRef} className="cursor-dot" />
      <div ref={ringRef} className="cursor-ring" />
      <div ref={playIconRef} className="cursor-icon play-icon">
        <Play size={16} fill="currentColor" />
      </div>
      <div ref={plusIconRef} className="cursor-icon plus-icon">
        <Plus size={18} strokeWidth={2.5} />
      </div>
    </>
  )
}
