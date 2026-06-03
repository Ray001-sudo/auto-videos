'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Users, Plus, Mail, Crown, Shield, User, Trash2 } from 'lucide-react'
import { inviteTeamMember } from '@/lib/actions'
import toast from 'react-hot-toast'

interface Member {
  id: string
  name: string | null
  email: string | null
  image: string | null
  createdAt: Date
  role: string
  status: string
}

interface Props { members: Member[] }

const ROLE_ICONS = { Owner: Crown, Admin: Shield, Member: User } as const
const ROLE_COLORS: Record<string, string> = {
  Owner: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/20',
  Admin: 'text-cyan-neon bg-cyan-glow border-cyan-neon/20',
  Member: 'text-gray-400 bg-white/05 border-white/10',
}

function initials(name: string | null, email: string | null) {
  if (name) return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
  if (email) return email[0].toUpperCase()
  return '?'
}

export default function TeamClient({ members: initialMembers }: Props) {
  const [members, setMembers] = useState(initialMembers)
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviting, setInviting] = useState(false)

  // Local pending invites (not yet in DB until accepted)
  const [pendingInvites, setPendingInvites] = useState<{ email: string }[]>([])

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    setInviting(true)
    try {
      await inviteTeamMember(inviteEmail.trim())
      setPendingInvites(prev => [...prev, { email: inviteEmail.trim() }])
      setInviteEmail('')
      setShowInvite(false)
      toast.success(`Invite sent to ${inviteEmail}`)
    } catch {
      toast.error('Failed to send invite')
    } finally {
      setInviting(false)
    }
  }

  const totalCount = members.length + pendingInvites.length

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white mb-1">Team</h1>
          <p className="text-gray-500 text-sm">
            Manage members and permissions. Agency plan supports unlimited seats.
          </p>
        </div>
        <button
          onClick={() => setShowInvite(true)}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-display font-bold px-4 py-2.5 rounded-xl hover:shadow-glow-cyan transition-all text-sm cursor-plus-trigger"
        >
          <Plus size={15} /> Invite Member
        </button>
      </div>

      {/* Plan notice */}
      <div className="glass-cyan rounded-xl border border-cyan-neon/15 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Users size={18} className="text-cyan-neon" />
          <div>
            <p className="text-sm font-semibold text-white">Pro Plan · Up to 5 team members</p>
            <p className="text-xs text-gray-500">
              Upgrade to Agency for unlimited seats + advanced role management
            </p>
          </div>
        </div>
        <span className="text-xs font-mono text-cyan-neon">{totalCount}/5 used</span>
      </div>

      {/* Invite form */}
      {showInvite && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl border border-white/08 p-5"
        >
          <h3 className="font-display font-semibold text-white mb-4">Invite Team Member</h3>
          <form onSubmit={handleInvite} className="flex gap-3">
            <div className="relative flex-1">
              <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-600" />
              <input
                type="email"
                value={inviteEmail}
                onChange={e => setInviteEmail(e.target.value)}
                placeholder="colleague@company.com"
                className="w-full glass border border-white/08 focus:border-cyan-neon/30 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white bg-transparent transition-all"
                required
              />
            </div>
            <button
              type="submit"
              disabled={inviting || !inviteEmail}
              className="bg-gradient-to-r from-cyan-neon to-violet-electric text-charcoal font-bold px-5 py-2.5 rounded-xl text-sm disabled:opacity-50 flex items-center gap-2 cursor-plus-trigger"
            >
              {inviting
                ? <div className="w-4 h-4 border-2 border-charcoal/30 border-t-charcoal rounded-full animate-spin" />
                : 'Send Invite'}
            </button>
            <button
              type="button"
              onClick={() => setShowInvite(false)}
              className="glass border border-white/08 text-gray-400 px-4 rounded-xl text-sm"
            >
              Cancel
            </button>
          </form>
        </motion.div>
      )}

      {/* Members table */}
      <div className="glass rounded-2xl border border-white/06 overflow-hidden">
        <div className="px-6 py-4 border-b border-white/05 grid grid-cols-4 text-xs font-mono text-gray-600 uppercase tracking-wider">
          <span className="col-span-2">Member</span>
          <span>Role</span>
          <span className="text-right">Joined</span>
        </div>

        <div className="divide-y divide-white/04">
          {/* Active members */}
          {members.map((member, i) => {
            const RoleIcon = ROLE_ICONS[member.role as keyof typeof ROLE_ICONS] ?? User
            return (
              <motion.div
                key={member.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.06 }}
                className="px-6 py-4 grid grid-cols-4 items-center hover:bg-white/02 transition-colors group"
              >
                <div className="col-span-2 flex items-center gap-3">
                  {member.image ? (
                    <img
                      src={member.image}
                      alt={member.name ?? ''}
                      className="w-9 h-9 rounded-xl object-cover border border-white/10 flex-shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-neon/20 to-violet-electric/20 border border-white/10 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                      {initials(member.name, member.email)}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {member.name ?? member.email ?? 'Unknown'}
                    </p>
                    <p className="text-xs text-gray-600">{member.email}</p>
                  </div>
                </div>

                <div>
                  <span className={`inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-full border ${ROLE_COLORS[member.role] ?? ROLE_COLORS.Member}`}>
                    <RoleIcon size={10} />
                    {member.role}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <span className="text-xs text-gray-500 font-mono">
                    {new Date(member.createdAt).toLocaleDateString('en', { month: 'short', year: '2-digit' })}
                  </span>
                  {member.role !== 'Owner' && (
                    <button className="text-gray-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </motion.div>
            )
          })}

          {/* Pending invites */}
          {pendingInvites.map((invite, i) => (
            <motion.div
              key={invite.email}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: i * 0.06 }}
              className="px-6 py-4 grid grid-cols-4 items-center hover:bg-white/02 transition-colors"
            >
              <div className="col-span-2 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/05 border border-dashed border-white/15 flex items-center justify-center flex-shrink-0">
                  <Mail size={14} className="text-gray-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-400">{invite.email}</p>
                  <p className="text-xs text-yellow-400 font-mono">Invite pending</p>
                </div>
              </div>
              <div>
                <span className="text-xs font-mono text-gray-600 bg-white/04 border border-white/08 rounded-full px-2 py-0.5">
                  Member
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-gray-600 font-mono">—</span>
              </div>
            </motion.div>
          ))}

          {/* Empty state */}
          {members.length === 0 && pendingInvites.length === 0 && (
            <div className="px-6 py-12 text-center text-gray-600 text-sm">
              No team members yet. Invite someone to collaborate.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}