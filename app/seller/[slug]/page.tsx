import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { JsonLd } from '@/components/json-ld'
import { SellerView } from '@/components/seller-view'
import { getCatalogue } from '@/lib/catalogue'
import type { Product } from '@/lib/data'
import { getRates } from '@/lib/fx'
import { sellerItems, sellerPath } from '@/lib/sellers'
import { linkUrl, SITE_NAME } from '@/lib/site'
import { sellerJsonLd } from '@/lib/structured-data'

// One page per seller (/seller/dagger), built on first visit and refreshed hourly.
export const revalidate = 3600
export const dynamicParams = true
export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ slug: string }> }

/** How many items the page lists in its structured data. */
const LISTED = 24

/** Mangled addresses (/seller/%E0%A4) are simply unknown sellers, not errors. */
function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug)
  } catch {
    return ''
  }
}

/** The seller and their items. Throws if the sheet is down, so that is never cached as a 404. */
const findSeller = cache(async (slug: string): Promise<{ seller: string; items: Product[]; intro: string } | null> => {
  const catalogue = await getCatalogue()
  if (!catalogue.length) throw new Error('Catalogue temporarily unavailable')
  const items = sellerItems(catalogue, decodeSlug(slug))
  if (!items.length) return null
  const seller = items[0].seller
  const intro = `${items.length} ${items.length === 1 ? 'find' : 'finds'} from ${seller} with direct Kakobuy links.`
  return { seller, items, intro }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const found = await findSeller(slug)
  if (!found) return { title: `Seller not found · ${SITE_NAME}`, robots: { index: false } }
  const title = `${found.seller} · ${SITE_NAME}`
  const description = `${found.intro} Sort by price, filter by category, and save favourites on Fashion Sea.`
  const path = sellerPath(found.seller)
  const image = '/opengraph-image.png'
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url: linkUrl(path),
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  }
}

export default async function SellerPage({ params }: Props) {
  const { slug } = await params
  const [found, rates] = await Promise.all([findSeller(slug), getRates()])
  if (!found) notFound()
  return (
    <>
      <JsonLd
        data={sellerJsonLd(found.seller, sellerPath(found.seller), found.intro, found.items.slice(0, LISTED))}
      />
      <SellerView seller={found.seller} items={found.items} rates={rates} />
    </>
  )
}
