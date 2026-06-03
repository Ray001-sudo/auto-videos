import { getBrandKits } from '@/lib/actions'
import BrandKitsClient from './BrandKitsClient'

export const dynamic = 'force-dynamic'

export default async function BrandsPage() {
  const kits = await getBrandKits()
  return <BrandKitsClient kits={kits} />
}