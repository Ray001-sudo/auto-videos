import { getTeamMembers } from '@/lib/actions'
import TeamClient from './TeamClient'

export const dynamic = 'force-dynamic'

export default async function TeamPage() {
  const members = await getTeamMembers()
  return <TeamClient members={members} />
}