import { getBillingInfo, getInvoices } from '@/lib/actions'
import BillingClient from './BillingClient'

export const dynamic = 'force-dynamic'

export default async function BillingPage() {
  const [billing, invoices] = await Promise.all([getBillingInfo(), getInvoices()])
  return <BillingClient billing={billing} invoices={invoices} />
}