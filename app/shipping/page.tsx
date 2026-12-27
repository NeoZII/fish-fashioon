import { ShippingView } from '@/components/shipping-view'
import { getRates } from '@/lib/fx'
import { toolMetadata } from '@/lib/tool-metadata'

export const revalidate = 21600

export const metadata = toolMetadata(
  '/shipping',
  'Kakobuy Shipping Estimate',
  'Estimate Kakobuy shipping by country and weight: price and delivery time per line for the US, UK, Europe, Canada and Australia.',
)

export default async function ShippingPage() {
  return <ShippingView rates={await getRates()} />
}
