'use client'

import { CalendarDays } from 'lucide-react'
import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import { categoryFilters, brandFilters, inBrand, recentItems, type Product } from '@/lib/data'
import { ViewShell } from '@/components/view-shell'
import { FilterBar } from '@/components/filter-bar'
import { MobileFilters } from '@/components/mobile-filters'
import { GridSkeleton, ProductGrid } from '@/components/product-grid'
import { SearchBar } from '@/components/search-bar'
import { SearchAllLink } from '@/components/search-all-link'
import { SortPriceSelects } from '@/components/sort-price-selects'
import { useSortPrice } from '@/hooks/use-sort-price'
import { searchItems } from '@/lib/search'
import { useT } from '@/lib/prefs'
import { categoryLabel } from '@/lib/i18n'

export function LatestDrops({
  items,
  onBack,
  onSearchAll,
  loading = false,
  starter = [],
}: {
  items: Product[]
  onBack: () => void
  /** Continue a search in All Items. */
  onSearchAll: (query: string) => void
  /** Catalogue still downloading: the grid is a placeholder. */
  loading?: boolean
  /** Newest finds from the server, shown until the catalogue lands (see app/[section]/page.tsx). */
  starter?: Product[]
}) {
  const [category, setCategory] = useState<string>('ALL')
  const [brand, setBrand] = useState<string>('ALL')
  const [query, setQuery] = useState('')
  const t = useT()
  const { groups: sortGroups, apply } = useSortPrice({ defaultLabel: t.sort.newest, newest: false })
  const catLabel = (c: string) => categoryLabel(t, c)

  // First narrow to the last-7-days feed (date-sorted, newest first).
  const recent = useMemo(() => recentItems(items), [items])

  // Brand options derive from the recent feed so the list stays relevant.
  const brands = useMemo(() => brandFilters(recent), [recent])
  const categories = useMemo(() => categoryFilters(recent), [recent])

  // Search first (its index is cached per list), then the filters, then the sort order.
  const latest = useMemo(() => {
    const matches = searchItems(recent, query).filter(
      (i) => (category === 'ALL' || i.category === category) && inBrand(i, brand),
    )
    return apply(matches)
  }, [recent, category, brand, query, apply])

  const handleSearch = useCallback((value: string) => setQuery(value), [])

  // The first products are in the HTML: show them at once, without entrance animations.
  const early = loading && starter.length > 0

  return (
    <ViewShell
      instant={early}
      index="01"
      title={t.section.drops}
      subtitle="THE FEED"
      accent="primary"
      onBack={onBack}
      toolbar={
        <div className="flex flex-col divide-y divide-border">
          <div className="md:flex md:items-center">
            <div className="flex-1">
              <SearchBar onChange={handleSearch} accent="primary" placeholder={t.common.searchPlaceholder} />
            </div>
            <SortPriceSelects groups={sortGroups} accent="primary" />
          </div>
          <div className="hidden flex-col divide-y divide-border md:flex">
            <FilterBar
              label={t.common.category}
              options={categories}
              active={category}
              onChange={setCategory}
              accent="primary"
              formatOption={catLabel}
            />
            <FilterBar
              label={t.common.brand}
              options={brands}
              active={brand}
              onChange={setBrand}
              accent="primary"
            />
          </div>
          <MobileFilters
            accent="primary"
            resultCount={latest.length}
            groups={[
              ...sortGroups,
              {
                id: 'category',
                label: t.common.category,
                options: categories,
                active: category,
                onChange: setCategory,
                formatOption: catLabel,
              },
              {
                id: 'brand',
                label: t.common.brand,
                options: brands,
                active: brand,
                onChange: setBrand,
                searchable: true,
                searchPlaceholder: t.filters.findBrand,
              },
            ]}
          />
        </div>
      }
    >
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-xl font-mono text-sm leading-relaxed text-muted-foreground">
          {t.drops.intro}
        </p>
        <div className="flex shrink-0 flex-col items-end gap-3">
          <Link
            href="/week"
            className="flex min-h-[40px] items-center gap-2 border border-border px-3 font-mono text-[10px] font-bold tracking-[0.2em] text-foreground hover:border-primary hover:text-primary"
            style={{ transform: 'skewX(-8deg)' }}
          >
            <CalendarDays className="size-4" aria-hidden />
            {t.week.latestLink}
          </Link>
          {/* Keeps its space while loading, so the grid below doesn't move. */}
          <span className={`font-mono text-xs tabular-nums text-primary ${loading ? 'invisible' : ''}`}>
            {latest.length < 10 ? '0' : ''}
            {t.common.newCount(latest.length)}
          </span>
        </div>
      </div>
      <SearchAllLink query={query} onSearchAll={onSearchAll} />
      {loading && !early ? (
        <GridSkeleton />
      ) : (
        <ProductGrid
          items={early ? starter : latest}
          accent="primary"
          shuffleItems={false}
          instant={early}
          emptyMessage={query ? t.common.noItemsFound : t.common.emptyDrawer}
        />
      )}
    </ViewShell>
  )
}
