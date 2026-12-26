import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { preload } from 'react-dom'
import { Experience } from '@/components/experience'
import { getCatalogue } from '@/lib/catalogue'
import { pickRandom, recentItems, STARTER_SIZE, type Product, type ViewId } from '@/lib/data'
import { CATALOGUE_ENDPOINT } from '@/lib/catalogue-endpoint'
import { offerMeta, PRIVATE_PATHS, SECTION_META, SECTION_SLUGS, VIEW_PATHS, viewFromPath } from '@/lib/sections'
import { sellerSummaries } from '@/lib/sellers'
import { currentSeason } from '@/lib/season'
import { linkUrl, SITE_NAME } from '@/lib/site'
import { getSharedRanking } from '@/lib/trending-ranking'
import { MIN_TAPS_SERVER, MIN_TRENDING_ITEMS } from '@/lib/trending-rules'

// One static page per section (/latest, /all, /sellers, /how-to-buy, /socials,
// /burberry) so each can be shared and bookmarked; anything else is a 404.
export const dynamicParams = false
// Rebuilt hourly so the offer page follows the season (lib/season.ts).
export const revalidate = 3600
export function generateStaticParams() {
  return SECTION_SLUGS.map((section) => ({ section }))
}

type Props = { params: Promise<{ section: string }> }

function sectionView(section: string): Exclude<ViewId, 'menu'> | null {
  const view = viewFromPath(`/${section}`)
  return view && view !== 'menu' ? view : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params
  const view = sectionView(section)
  if (!view) return {}
  const meta = view === 'countdown' ? offerMeta(currentSeason()) : SECTION_META[view]
  const title = `${meta.title} · ${SITE_NAME}`
  return {
    title,
    description: meta.description,
    alternates: { canonical: VIEW_PATHS[view] },
    ...(PRIVATE_PATHS.has(VIEW_PATHS[view]) ? { robots: { index: false, follow: true } } : {}),
    // Child metadata replaces the parent's openGraph object, so restate the
    // site-wide preview image here.
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url: linkUrl(VIEW_PATHS[view]),
      title,
      description: meta.description,
      images: [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: meta.description,
      images: ['/opengraph-image.png'],
    },
  }
}

/**
 * The products a section ships in its HTML, so they show before the whole
 * catalogue has downloaded. If the sheet or the ranking is unavailable there
 * are none, and the page falls back to its placeholder.
 */
async function starterItems(view: ViewId): Promise<{ starter?: Product[]; total?: number }> {
  if (view !== 'drops' && view !== 'archive' && view !== 'trending') return {}
  const items = await getCatalogue()
  if (view === 'drops') return { starter: recentItems(items).slice(0, STARTER_SIZE) }
  // A new random pick each time the page is rebuilt (every few minutes).
  if (view === 'archive') return { starter: pickRandom(items, STARTER_SIZE), total: items.length }
  const byKey = new Map(items.map((p) => [p.key, p]))
  const ranked = ((await getSharedRanking()) ?? [])
    .filter((i) => i.n >= MIN_TAPS_SERVER)
    .flatMap((i) => byKey.get(i.key) ?? [])
  return ranked.length < MIN_TRENDING_ITEMS ? {} : { starter: ranked.slice(0, STARTER_SIZE) }
}

export default async function SectionPage({ params }: Props) {
  const { section } = await params
  const view = sectionView(section)
  if (!view) notFound()
  preload(CATALOGUE_ENDPOINT, { as: 'fetch', crossOrigin: 'anonymous' })
  const { starter, total } = await starterItems(view)
  // Sellers ships its whole directory (names, counts and one photo each).
  const starterSellers = view === 'sellers' ? sellerSummaries(await getCatalogue()) : undefined
  return (
    <Experience
      initialView={view}
      starter={starter}
      starterInfo={total === undefined ? undefined : { n: total, top: [] }}
      starterSellers={starterSellers}
    />
  )
}
