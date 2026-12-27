'use client'

import { CalendarDays, Flame } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'
import { recentItems, type Product } from '@/lib/data'
import { useT } from '@/lib/prefs'
import { useTrending } from '@/lib/trending'
import { ViewShell } from '@/components/view-shell'
import { MIN_TRENDING_ITEMS } from '@/lib/trending-rules'
import { GridSkeleton, ProductGrid } from '@/components/product-grid'
import { MobileFilters } from '@/components/mobile-filters'
import { SortPriceSelects } from '@/components/sort-price-selects'
import { TRENDING_URL } from '@/hooks/use-url-state'
import { useSortPrice } from '@/hooks/use-sort-price'

export function Trending({
  items,
  loading,
  onBack,
  starter = [],
}: {
  items: Product[]
  loading: boolean
  onBack: () => void
  /** The ranking's top items from the server, shown until the catalogue and the live ranking land. */
  starter?: Product[]
}) {
  const t = useT()
  const trending = useTrending()

  const ranked = useMemo(() => {
    const byKey = new Map(items.map((p) => [p.key, p]))
    return trending.items.map((i) => byKey.get(i.key)).filter((p): p is Product => Boolean(p))
  }, [items, trending.items])

  const warming = trending.loaded && ranked.length < MIN_TRENDING_ITEMS
  const fallback = useMemo(() => (warming ? recentItems(items).slice(0, 32) : []), [warming, items])

  const waiting = loading || !trending.loaded
  const early = waiting && starter.length > 0
  const { groups: sortGroups, apply } = useSortPrice({ page: TRENDING_URL, defaultLabel: warming ? t.sort.newest : t.sort.hottest, newest: !warming })
  const feed = early ? starter : warming ? fallback : ranked
  const shown = useMemo(() => apply(feed), [feed, apply])

  return (
    <ViewShell
      instant={early}
      index="02"
      title={t.section.trending}
      subtitle="THE HEAT"
      accent="primary"
      onBack={onBack}
      toolbar={
        <>
          <SortPriceSelects groups={sortGroups} accent="primary" alone />
          <MobileFilters accent="primary" resultCount={shown.length} groups={sortGroups} />
        </>
      }
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 md:mb-8">
        <p className="flex max-w-xl items-start gap-2 font-mono text-sm leading-relaxed text-muted-foreground">
          <Flame className="mt-0.5 size-4 shrink-0 text-orange-400" fill="currentColor" strokeWidth={0} aria-hidden />
          {warming && !waiting ? t.trending.warming : t.trending.intro}
        </p>
        <Link
          href="/week"
          className="flex min-h-[44px] items-center gap-2 border border-border px-4 font-mono text-[11px] font-bold tracking-[0.2em] text-foreground hover:border-primary hover:text-primary"
          style={{ transform: 'skewX(-8deg)' }}
        >
          <CalendarDays className="size-4" aria-hidden />
          {t.week.latestLink}
        </Link>
      </div>
      {waiting && !early ? (
        <GridSkeleton />
      ) : (
        <ProductGrid
          items={shown}
          accent="primary"
          shuffleItems={false}
          instant={early}
          emptyMessage={t.common.emptyDrawer}
        />
      )}
    </ViewShell>
  )
}
