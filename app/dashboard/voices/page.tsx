import { getVoiceClones } from '@/lib/actions'
import VoicesClient from './VoicesClient'

export const dynamic = 'force-dynamic'

export default async function VoicesPage() {
  const clones = await getVoiceClones()
  return <VoicesClient clones={clones} />
}