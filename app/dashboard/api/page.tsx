import { getApiKeys } from '@/lib/actions'
import ApiKeysClient from './ApiKeysClient'

export const dynamic = 'force-dynamic'

export default async function ApiPage() {
  const keys = await getApiKeys()
  return <ApiKeysClient keys={keys} />
}