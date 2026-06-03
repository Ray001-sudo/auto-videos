'use client'

import { useRef, ReactNode, MouseEvent } from 'react'

interface MagneticButtonProps {
  children: ReactNode
  className?: string
  onClick?: () => void
  radius?: number
  strength?: number
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  cursorType?: 'default' | 'plus'
}

export default function MagneticButton({
  children,
  className = '',
  onClick,
  radius = 80,
  strength = 0.35,
  type = 'button',
  disabled,
  cursorType = 'default',
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement>(null)

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    const btn = btnRef.current
    if (!btn) return
    const rect = btn.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    const dist = Math.sqrt(x * x + y * y)
    if (dist < radius) {
      btn.style.transform = `translate(${x * strength}px, ${y * strength}px)`
    }
  }

  const handleMouseLeave = () => {
    const btn = btnRef.current
    if (!btn) return
    btn.style.transform = 'translate(0, 0)'
    btn.style.transition = 'transform 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
  }

  const handleMouseEnter = () => {
    const btn = btnRef.current
    if (!btn) return
    btn.style.transition = 'transform 0.1s ease'
  }

  return (
    <button
      ref={btnRef}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onMouseEnter={handleMouseEnter}
      className={`magnetic-btn cursor-plus-trigger ${cursorType === 'plus' ? 'cursor-plus-trigger' : ''} ${className}`}
    >
      {children}
    </button>
  )
}
