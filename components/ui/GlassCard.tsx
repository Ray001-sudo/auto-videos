import { ReactNode } from 'react'
import { clsx } from 'clsx'

interface GlassCardProps {
  children: ReactNode
  className?: string
  variant?: 'default' | 'cyan' | 'violet'
  hover?: boolean
  'data-aos'?: string
  'data-aos-delay'?: string
}

export default function GlassCard({
  children,
  className = '',
  variant = 'default',
  hover = true,
  ...props
}: GlassCardProps) {
  const base = 'rounded-2xl p-6 transition-all duration-300'
  const variants = {
    default: 'glass shadow-card',
    cyan: 'glass-cyan',
    violet: 'glass-violet',
  }
  const hoverClass = hover ? 'hover:shadow-card-hover hover:-translate-y-1' : ''

  return (
    <div className={clsx(base, variants[variant], hoverClass, className)} {...props}>
      {children}
    </div>
  )
}
