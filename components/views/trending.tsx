'use client'

import { CalendarDays, Flame } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import { recentItems, type Product } from '@/lib/data'
import { useT } from '@/lib/prefs'
import { useTrending } from '@/lib/trending'
import { ViewShell } from '@/components/view-shell'
import { MIN_TRENDING_ITEMS } from '@/lib/trending-rules'
import { ProductGrid } from '@/components/product-grid'
import { MobileFilters } from '@/components/mobile-filters'
import { SearchAllLink } from '@/components/search-all-link'
import { SearchBar } from '@/components/search-bar'
import { SortPriceSelects } from '@/components/sort-price-selects'
import { useSortPrice } from '@/hooks/use-sort-price'
import { searchItems } from '@/lib/search'
import { LoadingScreen } from '@/components/loading-screen'

export function Trending({
  items,
  loading,
  onBack,
  starter = [],
  onSearchAll,
}: {
  items: Product[]
  loading: boolean
  onBack: () => void
  /** The ranking's top items from the server, shown until the catalogue and the live ranking land. */
  starter?: Product[]
  /** Continue a search in All Items. */
  onSearchAll: (query: string) => void
}) {
  const t = useT()
  const [query, setQuery] = useState('')
  const trending = useTrending()

  const ranked = useMemo(() => {
    const byKey = new Map(items.map((p) => [p.key, p]))
    return trending.items.map((i) => byKey.get(i.key)).filter((p): p is Product => Boolean(p))
  }, [items, trending.items])

  const warming = trending.loaded && ranked.length < MIN_TRENDING_ITEMS
  const fallback = useMemo(() => (warming ? recentItems(items).slice(0, 32) : []), [warming, items])

  const waiting = loading || !trending.loaded
  const early = waiting && starter.length > 0
  const { groups: sortGroups, apply } = useSortPrice({ defaultLabel: warming ? t.sort.newest : t.sort.hottest, newest: !warming })
  const feed = early ? starter : warming ? fallback : ranked
  const shown = useMemo(() => apply(searchItems(feed, query)), [feed, query, apply])
  const handleSearch = useCallback((value: string) => setQuery(value), [])

  if (waiting && !early) return <LoadingScreen />

  return (
    <ViewShell
      instant={early}
      index="02"
      title={t.section.trending}
      subtitle="THE HEAT"
      accent="primary"
      onBack={onBack}
      toolbar={
        <div className="flex flex-col divide-y divide-border md:flex-row md:items-center md:divide-y-0">
          <div className="flex-1">
            <SearchBar onChange={handleSearch} accent="primary" placeholder={t.common.searchPlaceholder} />
          </div>
          <SortPriceSelects groups={sortGroups} accent="primary" />
          <MobileFilters accent="primary" resultCount={shown.length} groups={sortGroups} />
        </div>
      }
    >
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <p className="flex max-w-xl items-start gap-2 font-mono text-sm leading-relaxed text-muted-foreground">
          <Flame className="mt-0.5 size-4 shrink-0 text-orange-400" fill="currentColor" strokeWidth={0} aria-hidden />
          {warming && !early ? t.trending.warming : t.trending.intro}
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
      <SearchAllLink query={query} onSearchAll={onSearchAll} />
      <ProductGrid
        items={shown}
        accent="primary"
        shuffleItems={false}
        instant={early}
        emptyMessage={query ? t.common.noItemsFound : t.common.emptyDrawer}
      />
    </ViewShell>
  )
}
