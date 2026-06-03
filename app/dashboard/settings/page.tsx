import { getMe } from '@/lib/actions'
import SettingsClient from './SettingsClient'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const user = await getMe()
  return <SettingsClient user={user} />
}