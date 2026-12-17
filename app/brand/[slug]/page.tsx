import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { preload } from 'react-dom'
import { cache } from 'react'
import { Experience } from '@/components/experience'
import { getCatalogue } from '@/lib/catalogue'
import { CATALOGUE_ENDPOINT } from '@/lib/catalogue-endpoint'
import { brandPath, brandSlug } from '@/lib/brand-path'
import { SITE_NAME } from '@/lib/site'

// One page per brand (/brand/rick-owens): All Items with that brand picked.
// Built on first visit and refreshed hourly, like the sitemap.
export const revalidate = 3600
export const dynamicParams = true
export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ slug: string }> }

/** The brand name and item count for a slug. Throws if the sheet is down, so that is never cached as a 404. */
const findBrand = cache(async (slug: string): Promise<{ brand: string; count: number } | null> => {
  const items = await getCatalogue()
  if (!items.length) throw new Error('Catalogue temporarily unavailable')
  let brand = ''
  let count = 0
  for (const item of items) {
    if (item.brand && brandSlug(item.brand) === slug) {
      brand = item.brand
      count++
    }
  }
  return brand ? { brand, count } : null
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const found = await findBrand(decodeURIComponent(slug))
  if (!found)
    return {
      title: `Brand not found · ${SITE_NAME}`,
      robots: { index: false },
    }
  const title = `${found.brand} · ${SITE_NAME}`
  const description = `${found.count} ${found.brand} finds on Fashion Sea with direct Kakobuy links. Filter by category and style, new drops every day.`
  const path = brandPath(found.brand)
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url: path,
      title,
      description,
      images: [
        {
          url: '/opengraph-image.png',
          width: 1200,
          height: 630,
          alt: SITE_NAME,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/opengraph-image.png'],
    },
  }
}

export default async function BrandPage({ params }: Props) {
  const { slug } = await params
  const found = await findBrand(decodeURIComponent(slug))
  if (!found) notFound()
  preload(CATALOGUE_ENDPOINT, { as: 'fetch', crossOrigin: 'anonymous' })
  return <Experience initialView="archive" initialBrand={found.brand} />
}
