'use client'

import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { categoryFilters, brandFilters, inBrand, styleFilters, type Product } from '@/lib/data'
import { brandPath, brandSlug } from '@/lib/brand-path'
import { VIEW_PATHS } from '@/lib/sections'
import { ViewShell } from '@/components/view-shell'
import { searchItems, warmSearch } from '@/lib/search'
import { FilterBar } from '@/components/filter-bar'
import { MobileFilters } from '@/components/mobile-filters'
import { SearchBar } from '@/components/search-bar'
import { SortPriceSelects } from '@/components/sort-price-selects'
import { useSortPrice } from '@/hooks/use-sort-price'
import { ARCHIVE_URL, useUrlState } from '@/hooks/use-url-state'
import { GridSkeleton, ProductGrid } from '@/components/product-grid'
import { useT } from '@/lib/prefs'
import { categoryLabel } from '@/lib/i18n'

/** What a brand page's intro says: how many finds, and what they mostly are. */
export type BrandInfo = { n: number; top: string[] }

export function TheArchive({
  items,
  onBack,
  initialBrand = 'ALL',
  onBrandChange,
  loading = false,
  starter,
  starterInfo,
}: {
  items: Product[]
  onBack: () => void
  /** Catalogue still downloading: title and filters show, the grid is a placeholder. */
  loading?: boolean
  /** Pre-selected brand when opened from a brand page (/brand/rick-owens). */
  initialBrand?: string
  /** Told about every brand change (the tab title shows the brand). */
  onBrandChange?: (brand: string) => void
  /** First items from the server (a brand's newest, else a random pick): shown until the catalogue lands, kept first after. */
  starter?: Product[]
  /** The intro's numbers from the server, used with `starter`. */
  starterInfo?: BrandInfo
}) {
  const [pickedCategory, setCategory] = useUrlState('category', ARCHIVE_URL)
  const [pickedStyle, setStyle] = useUrlState('style', ARCHIVE_URL)
  const [query, setQuery] = useUrlState('q', ARCHIVE_URL, '')
  const t = useT()
  const { groups: sortGroups, apply, sorted } = useSortPrice({ page: ARCHIVE_URL, defaultLabel: t.sort.mixed })
  const catLabel = (c: string) => categoryLabel(t, c)

  // Brand and style chips keep one fixed order (biggest first), like Category.
  const brands = useMemo(() => brandFilters(items), [items])

  // The brand is the address itself (/brand/rick-owens, or /all without one),
  // so a filtered view can be shared, bookmarked and come back to.
  const [slug, setSlug] = useState(initialBrand === 'ALL' ? '' : brandSlug(initialBrand))
  useLayoutEffect(() => {
    const sync = () => {
      const path = window.location.pathname
      if (ARCHIVE_URL.test(path)) setSlug(path.startsWith('/brand/') ? path.split('/')[2] : '')
    }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  const brand = useMemo(() => {
    if (!slug) return 'ALL'
    if (brandSlug(initialBrand) === slug) return initialBrand
    return brands.find((b) => brandSlug(b) === slug) ?? 'ALL'
  }, [slug, brands, initialBrand])

  // With a brand picked, the style row only shows ALL.
  const allStyles = useMemo(() => styleFilters(items), [items])
  const styles = brand === 'ALL' ? allStyles : ['ALL']
  const categories = useMemo(() => categoryFilters(items), [items])
  // An old link can name a filter that no longer exists.
  const category = categories.includes(pickedCategory) ? pickedCategory : 'ALL'
  const style = styles.includes(pickedStyle) ? pickedStyle : 'ALL'
  const plainLabel = (o: string) => (o === 'ALL' ? t.common.all : o)

  useEffect(() => onBrandChange?.(brand), [brand, onBrandChange])

  useEffect(() => warmSearch(items), [items])

  // Search the whole catalogue first (its index is cached), best match first,
  // then apply the category/brand filters and the price range + sort order.
  const filtered = useMemo(() => {
    const matches = searchItems(items, query).filter(
      (i) =>
        (category === 'ALL' || i.category === category) &&
        inBrand(i, brand) &&
        (style === 'ALL' || i.style === style),
    )
    return apply(matches)
  }, [items, category, brand, style, query, apply])

  // Picking a brand shows all of its items: Style goes back to ALL.
  const pickBrand = useCallback(
    (value: string) => {
      setStyle('ALL')
      setSlug(value === 'ALL' ? '' : brandSlug(value))
      const path = value === 'ALL' ? VIEW_PATHS.archive : brandPath(value)
      window.history.replaceState(null, '', path + window.location.search)
    },
    [setStyle],
  )

  // A brand page opens with a short intro: how many finds and what they mostly are.
  const liveInfo = useMemo<BrandInfo | null>(() => {
    if (brand === 'ALL') return null
    const counts = new Map<string, number>()
    let n = 0
    for (const i of items) {
      if (!inBrand(i, brand)) continue
      n++
      if (i.category) counts.set(i.category, (counts.get(i.category) ?? 0) + 1)
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => c)
    return { n, top }
  }, [items, brand])

  // The first products are in the HTML: show them at once, without entrance animations.
  const lead = brand === initialBrand ? starter : undefined
  const early = loading && Boolean(lead?.length)
  const brandInfo = brand !== 'ALL' && early && starterInfo ? starterInfo : liveInfo
  const count = early && starterInfo ? starterInfo.n : filtered.length

  return (
    <ViewShell
      instant={early}
      index="02"
      title={brand === 'ALL' ? t.section.archive : brand}
      subtitle="THE GALLERY"
      accent="secondary"
      onBack={onBack}
      toolbar={
        <div className="flex flex-wrap items-center md:block md:divide-y md:divide-border">
          <div className="min-w-0 flex-1 md:flex md:items-center">
            <div className="flex-1">
              <SearchBar
                value={query}
                onChange={setQuery}
                accent="secondary"
                placeholder={t.common.searchPlaceholder}
              />
            </div>
            <SortPriceSelects groups={sortGroups} accent="secondary" />
          </div>
          <div className="hidden flex-col divide-y divide-border md:flex">
            <FilterBar
              label={t.common.category}
              options={categories}
              active={category}
              onChange={setCategory}
              accent="secondary"
              formatOption={catLabel}
            />
            <FilterBar
              label={t.common.brand}
              options={brands}
              active={brand}
              onChange={pickBrand}
              accent="secondary"
              formatOption={plainLabel}
            />
            <FilterBar
              label={t.common.style}
              options={styles}
              active={style}
              onChange={setStyle}
              accent="secondary"
              formatOption={plainLabel}
            />
          </div>
          <MobileFilters
            besideSearch
            accent="secondary"
            resultCount={filtered.length}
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
                onChange: pickBrand,
                searchable: true,
                searchPlaceholder: t.filters.findBrand,
                formatOption: plainLabel,
              },
              {
                id: 'style',
                label: t.common.style,
                options: styles,
                active: style,
                onChange: setStyle,
                formatOption: plainLabel,
              },
            ]}
          />
        </div>
      }
    >
      <div className="mb-5 flex items-end justify-between gap-4 md:mb-8">
        <p className="max-w-xl font-mono text-sm leading-relaxed text-muted-foreground">
          {loading && !early ? (
            <span className="block h-4 w-72 max-w-full animate-pulse rounded bg-muted" aria-hidden />
          ) : brandInfo
            ? t.archive.brandIntro(
                brand,
                brandInfo.n,
                brandInfo.top.map((c) => catLabel(c).toLowerCase()).join(', '),
              )
            : t.archive.intro(early && starterInfo ? starterInfo.n : items.length)}
        </p>
        {(!loading || early) && (
          <span className="shrink-0 font-mono text-xs tabular-nums text-secondary">
            {count < 10 ? '0' : ''}
            {t.common.items(count)}
          </span>
        )}
      </div>
      {loading && !early ? (
        <GridSkeleton />
      ) : (
      <ProductGrid
        items={early && lead ? lead : filtered}
        lead={query || sorted ? undefined : lead}
        instant={early}
        accent="secondary"
        // While searching or sorting, keep that order instead of shuffling.
        shuffleItems={!query && !sorted}
        showShuffle={!query && !sorted}
        emptyMessage={query ? t.common.noItemsFound : t.common.emptyDrawer}
      />
      )}
    </ViewShell>
  )
}
