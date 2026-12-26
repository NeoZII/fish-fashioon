import { preload } from 'react-dom'
import { HaulView } from '@/components/haul-view'
import { CATALOGUE_ENDPOINT } from '@/lib/catalogue-endpoint'
import { toolMetadata } from '@/lib/tool-metadata'

// A personal page (saved in the visitor's browser), so search engines skip it.
export const metadata = toolMetadata(
  '/haul',
  'My Haul',
  'Plan your Kakobuy haul: items, total and a shipping estimate in one place.',
  false,
)

export default function HaulPage() {
  preload(CATALOGUE_ENDPOINT, { as: 'fetch', crossOrigin: 'anonymous' })
  return <HaulView />
}
