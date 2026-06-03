'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { User, Bell, Shield, Palette, Save, LogOut } from 'lucide-react'
import { updateProfile, updateNotificationPrefs } from '@/lib/actions'
import { signOut } from 'next-auth/react'
import toast from 'react-hot-toast'
import type { User as UserType } from '@/lib/db'

interface Props { user: UserType | null }

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`relative w-11 h-6 rounded-full transition-all duration-300 ${value ? 'bg-cyan-neon' : 'bg-white/10'}`}
    >
      <div
        className="absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-300"
        style={{ left: value ? '22px' : '2px' }}
      />
    </button>
  )
}

export default function SettingsClient({ user }: Props) {
  const [name, setName] = useState(user?.name ?? '')
  const [defaultFormat, setDefaultFormat] = useState(user?.defaultFormat ?? '16:9')
  const [watermarkDisabled, setWatermarkDisabled] = useState(
    user?.watermarkEnabled === false
  )
  const [emailNotifs, setEmailNotifs] = useState(
    (user as any)?.emailNotifications ?? true
  )
  const [browserNotifs, setBrowserNotifs] = useState(
    (user as any)?.browserNotifications ?? false
  )
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      await updateProfile({ name: name.trim(), defaultFormat })
      await updateNotificationPrefs({
        emailNotifications: emailNotifs,
        browserNotifications: browserNotifs,
      })
      toast.success('Settings saved!')
    } catch {
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const sections = [
    {
      title: 'Profile',
      icon: User,
      content: (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-mono text-gray-500 mb-2 block">Full Name</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your name"
                className="w-full glass border border-white/08 focus:border-cyan-neon/30 rounded-xl px-4 py-2.5 text-sm text-white bg-transparent transition-all"
              />
            </div>
            <div>
              <label className="text-xs font-mono text-gray-500 mb-2 block">Email Address</label>
              <input
                value={user?.email ?? ''}
                disabled
                className="w-full glass border border-white/05 rounded-xl px-4 py-2.5 text-sm text-gray-500 bg-transparent cursor-not-allowed"
              />
              <p className="text-xs text-gray-700 mt-1">Email cannot be changed here.</p>
            </div>
          </div>

          <div>
            <label className="text-xs font-mono text-gray-500 mb-2 block">Avatar</label>
            <div className="flex items-center gap-4">
              {user?.image ? (
                <img
                  src={user.image}
                  alt={user.name ?? ''}
                  className="w-14 h-14 rounded-2xl object-cover border border-white/10"
                />
              ) : (
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-neon/20 to-violet-electric/20 border border-white/10 flex items-center justify-center text-xl font-bold text-white">
                  {name?.[0]?.toUpperCase() ?? user?.email?.[0]?.toUpperCase() ?? '?'}
                </div>
              )}
              <p className="text-xs text-gray-500">
                Avatar is synced from your OAuth provider (Google / GitHub / Apple).
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Video Defaults',
      icon: Palette,
      content: (
        <div className="space-y-4">
          <div>
            <label className="text-xs font-mono text-gray-500 mb-2 block">Default Export Format</label>
            <div className="flex gap-2">
              {['16:9', '9:16', '1:1'].map(f => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setDefaultFormat(f)}
                  className={`px-4 py-2.5 rounded-xl border text-sm font-mono transition-all ${
                    defaultFormat === f
                      ? 'border-cyan-neon/40 bg-cyan-glow text-cyan-neon'
                      : 'glass border-white/08 text-gray-500 hover:border-white/15'
                  }`}
                >
                  {f}
                  <br />
                  <span className="text-xs text-gray-600">
                    {f === '16:9' ? 'YouTube' : f === '9:16' ? 'TikTok' : 'Instagram'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm text-white">Remove Watermark</p>
              <p className="text-xs text-gray-500">
                Hide "AutoVideo AI" from generated videos (Pro+ only)
              </p>
            </div>
            <Toggle
              value={watermarkDisabled}
              onChange={v => {
                if ((user?.plan ?? 'trial') === 'trial' || (user?.plan ?? 'trial') === 'starter') {
                  toast.error('Watermark removal requires Pro plan.')
                  return
                }
                setWatermarkDisabled(v)
              }}
            />
          </div>
        </div>
      ),
    },
    {
      title: 'Notifications',
      icon: Bell,
      content: (
        <div className="space-y-4">
          {[
            {
              label: 'Email notifications',
              desc: 'Get emailed when your video is ready',
              value: emailNotifs,
              onChange: setEmailNotifs,
            },
            {
              label: 'Browser notifications',
              desc: 'Real-time push alerts in this browser',
              value: browserNotifs,
              onChange: (v: boolean) => {
                if (v && 'Notification' in window) {
                  Notification.requestPermission().then(perm => {
                    if (perm === 'granted') setBrowserNotifs(true)
                    else toast.error('Browser notifications were denied.')
                  })
                } else {
                  setBrowserNotifs(v)
                }
              },
            },
          ].map(item => (
            <div key={item.label} className="flex items-center justify-between py-1">
              <div>
                <p className="text-sm text-white">{item.label}</p>
                <p className="text-xs text-gray-500">{item.desc}</p>
              </div>
              <Toggle value={item.value} onChange={item.onChange} />
            </div>
          ))}
        </div>
      ),
    },
    {
      title: 'Security',
      icon: Shield,
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between py-2 border-b border-white/05">
            <div>
              <p className="text-sm text-white">Connected Account</p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
            <span className="text-xs text-gray-500 font-mono glass border border-white/08 rounded-lg px-3 py-1.5">
              OAuth — managed by provider
            </span>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <p className="text-sm text-white">Sign Out</p>
              <p className="text-xs text-gray-500">Sign out of your account on this device</p>
            </div>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: '/' })}
              className="glass border border-white/08 text-xs text-gray-400 hover:text-red-400 hover:border-red-500/20 px-4 py-2 rounded-xl transition-all flex items-center gap-2"
            >
              <LogOut size={13} />
              Sign Out
            </button>
          </div>
        </div>
      ),
    },
  ]

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white mb-1">Settings</h1>
        <p className="text-gray-500 text-sm">
          Manage your account and video generation preferences.
        </p>
      </div>

      {sections.map((section, i) => (
        <motion.div
          key={section.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08 }}
          className="glass rounded-2xl border border-white/06 overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-white/05 flex items-center gap-3">
            <section.icon size={16} className="text-gray-500" />
            <h2 className="font-display font-semibold text-white">{section.title}</h2>
          </div>
          <div className="px-6 py-5">{section.content}</div>
        </motion.div>
      ))}

      <div className="flex justify-end pb-6">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-display font-bold px-6 py-3 rounded-xl flex items-center gap-2 hover:shadow-glow-cyan transition-all disabled:opacity-60 text-sm cursor-plus-trigger"
        >
          {saving ? (
            <div className="w-4 h-4 border-2 border-charcoal/30 border-t-charcoal rounded-full animate-spin" />
          ) : (
            <Save size={15} />
          )}
          Save Changes
        </button>
      </div>
    </div>
  )
}