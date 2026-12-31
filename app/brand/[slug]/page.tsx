import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { preload } from 'react-dom'
import { cache } from 'react'
import { Experience } from '@/components/experience'
import { JsonLd } from '@/components/json-ld'
import { getCatalogue } from '@/lib/catalogue'
import { CATALOGUE_ENDPOINT } from '@/lib/catalogue-endpoint'
import { brandPath, brandSlug } from '@/lib/brand-path'
import { brandCounts, inBrand, STARTER_SIZE, type Product } from '@/lib/data'
import { linkUrl, SITE_NAME } from '@/lib/site'
import { brandJsonLd } from '@/lib/structured-data'

// One page per brand (/brand/rick-owens): All Items with that brand picked.
// Built on first visit and refreshed hourly, like the sitemap.
export const revalidate = 3600
export const dynamicParams = true
export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ slug: string }> }

type BrandInfo = { brand: string; count: number; categories: string[]; newest: Product[]; intro: string }

/** How many items the page lists in its structured data (kept small: the page is cached HTML). */
const LISTED = 24

/** The brand, its item count, top categories and newest items for a slug. Throws if the sheet is down, so that is never cached as a 404. */
const findBrand = cache(async (slug: string): Promise<BrandInfo | null> => {
  const items = await getCatalogue()
  if (!items.length) throw new Error('Catalogue temporarily unavailable')
  const brand = Array.from(brandCounts(items).keys()).find((b) => brandSlug(b) === slug)
  if (!brand) return null
  const mine = items.filter((item) => inBrand(item, brand))
  const counts = new Map<string, number>()
  for (const item of mine) if (item.category) counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
  const categories = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => c)
  // Newest first; the sheet order (row id) breaks ties and stands in for missing dates.
  const newest = [...mine]
    .sort((a, b) => (b.date_added || '').localeCompare(a.date_added || '') || Number(b.id) - Number(a.id))
    .slice(0, LISTED)
  const count = mine.length
  const intro = `${count} ${brand} ${count === 1 ? 'find' : 'finds'} with direct Kakobuy links${
    categories.length ? `, mostly ${categories.join(', ').toLowerCase()}` : ''
  }. New pieces added every day.`
  return { brand, count, categories, newest, intro }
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
  const description = `${found.intro} Filter by category, search, and save favourites on Fashion Sea.`
  const path = brandPath(found.brand)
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
  if (!found) {
    // A small label shown under a group chip (/brand/ugg) opens that group. Not
    // permanent: it gets its own page back once it has enough items.
    const wanted = decodeURIComponent(slug)
    const filed = (await getCatalogue()).find((i) => i.label && brandSlug(i.label) === wanted)
    if (filed) redirect(brandPath(filed.brand))
    notFound()
  }
  preload(CATALOGUE_ENDPOINT, { as: 'fetch', crossOrigin: 'anonymous' })
  // The newest products are in the HTML too, so they show before the whole
  // catalogue has downloaded.
  // The intro is in the HTML for search engines and screen readers; it shows on
  // screen once the grid has loaded. The page's one h1 is the visible title.
  return (
    <>
      <JsonLd data={brandJsonLd(found.brand, brandPath(found.brand), found.intro, found.newest)} />
      <p className="sr-only">{found.intro}</p>
      <Experience
        initialView="archive"
        initialBrand={found.brand}
        starter={found.newest.slice(0, STARTER_SIZE)}
        starterInfo={{ n: found.count, top: found.categories }}
      />
    </>
  )
}
