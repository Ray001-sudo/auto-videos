'use client'

import { useState, useEffect } from 'react'
import { Zap } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

const NOTIFICATIONS = [
  { city: 'London', country: '🇬🇧', action: 'generated a 4K product demo' },
  { city: 'New York', country: '🇺🇸', action: 'created a viral TikTok ad' },
  { city: 'Tokyo', country: '🇯🇵', action: 'exported a 3-format Social Pack' },
  { city: 'Berlin', country: '🇩🇪', action: 'cloned their brand voice' },
  { city: 'Toronto', country: '🇨🇦', action: 'generated 12 videos in bulk' },
  { city: 'Sydney', country: '🇦🇺', action: 'upgraded to Agency plan' },
  { city: 'Dubai', country: '🇦🇪', action: 'created an AI spokesperson video' },
  { city: 'São Paulo', country: '🇧🇷', action: 'processed 50 URLs via CSV' },
  { city: 'Singapore', country: '🇸🇬', action: 'added clickable hotspots to video' },
  { city: 'Paris', country: '🇫🇷', action: 'generated an emotional hook variant' },
]

const ROLES = ['SaaS founder', 'Marketing director', 'Agency owner', 'E-commerce brand', 'Startup CEO']

export default function TrustTicker() {
  const [visible, setVisible] = useState(false)
  const [current, setCurrent] = useState(0)
  const [show, setShow] = useState(false)

  useEffect(() => {
    // Start after 4 seconds
    const startTimer = setTimeout(() => {
      setVisible(true)
      setShow(true)
    }, 4000)

    return () => clearTimeout(startTimer)
  }, [])

  useEffect(() => {
    if (!visible) return

    const interval = setInterval(() => {
      setShow(false)
      setTimeout(() => {
        setCurrent(prev => (prev + 1) % NOTIFICATIONS.length)
        setShow(true)
      }, 600)
    }, 5000)

    return () => clearInterval(interval)
  }, [visible])

  if (!visible) return null

  const notif = NOTIFICATIONS[current]
  const role = ROLES[current % ROLES.length]

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 20, x: 0 }}
          animate={{ opacity: 1, y: 0, x: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="fixed bottom-6 left-6 z-50 max-w-[300px]"
        >
          <div className="glass rounded-xl px-4 py-3 flex items-center gap-3 border border-cyan-neon/20 shadow-glow-cyan">
            <div className="w-8 h-8 rounded-full bg-cyan-glow border border-cyan-neon/30 flex items-center justify-center flex-shrink-0">
              <Zap size={14} className="text-cyan-neon" />
            </div>
            <div>
              <p className="text-xs text-gray-400 font-mono">Just now</p>
              <p className="text-xs text-white leading-snug">
                A {role} in {notif.city} {notif.country}{' '}
                <span className="text-cyan-neon">{notif.action}</span>
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
