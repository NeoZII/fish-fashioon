'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { categoryFilters, brandFilters, countBy, styleFilters, type Product } from '@/lib/data'
import { brandPath } from '@/lib/brand-path'
import { VIEW_PATHS } from '@/lib/sections'
import { ViewShell } from '@/components/view-shell'
import { searchItems } from '@/lib/search'
import { FilterBar } from '@/components/filter-bar'
import { MobileFilters } from '@/components/mobile-filters'
import { SearchBar } from '@/components/search-bar'
import { ProductGrid } from '@/components/product-grid'
import { useT } from '@/lib/prefs'
import { categoryLabel } from '@/lib/i18n'

export function TheArchive({
  items,
  onBack,
  initialBrand = 'ALL',
  onBrandChange,
}: {
  items: Product[]
  onBack: () => void
  /** Pre-selected brand when opened from a brand page (/brand/rick-owens). */
  initialBrand?: string
  /** Told about every brand change (the tab title shows the brand). */
  onBrandChange?: (brand: string) => void
}) {
  const [category, setCategory] = useState<string>('ALL')
  const [brand, setBrand] = useState<string>(initialBrand)
  const [style, setStyle] = useState<string>('ALL')
  const [query, setQuery] = useState('')
  const t = useT()
  const catLabel = (c: string) => categoryLabel(t, c)

  // Brand and style narrow each other: with RICK OWENS picked, the style row
  // only offers styles that have Rick Owens items (with their counts).
  const brandPool = useMemo(() => (style === 'ALL' ? items : items.filter((i) => i.style === style)), [items, style])
  const stylePool = useMemo(() => (brand === 'ALL' ? items : items.filter((i) => i.brand === brand)), [items, brand])
  // The picked chip moves next to ALL so it stays in view after narrowing.
  const pickedFirst = (list: string[], picked: string) =>
    picked === 'ALL' ? list : ['ALL', picked, ...list.filter((o) => o !== 'ALL' && o !== picked)]
  const brands = useMemo(() => pickedFirst(brandFilters(brandPool), brand), [brandPool, brand])
  const styles = useMemo(() => pickedFirst(styleFilters(stylePool), style), [stylePool, style])
  const categories = useMemo(() => categoryFilters(items), [items])
  const brandCounts = useMemo(() => countBy(brandPool, 'brand'), [brandPool])
  const styleCounts = useMemo(() => countBy(stylePool, 'style'), [stylePool])
  // "RICK OWENS 128": the count helps people spot the big brands.
  const withCount = (counts: Map<string, number>) => (o: string) =>
    o === 'ALL' ? t.common.all : `${o} ${counts.get(o) ?? ''}`.trim()

  // The address bar follows the brand, so a filtered view can be shared or
  // bookmarked (/brand/rick-owens), and goes back to /all when cleared.
  useEffect(() => {
    const path = brand === 'ALL' ? VIEW_PATHS.archive : brandPath(brand)
    if (window.location.pathname !== path) window.history.replaceState(null, '', path)
    onBrandChange?.(brand)
  }, [brand, onBrandChange])

  // Search the whole catalogue first (its index is cached), best match first,
  // then apply the category/brand filters.
  const filtered = useMemo(() => {
    return searchItems(items, query).filter(
      (i) =>
        (category === 'ALL' || i.category === category) &&
        (brand === 'ALL' || i.brand === brand) &&
        (style === 'ALL' || i.style === style),
    )
  }, [items, category, brand, style, query])

  const handleSearch = useCallback((value: string) => setQuery(value), [])

  return (
    <ViewShell
      index="02"
      title={brand === 'ALL' ? t.section.archive : brand}
      subtitle="THE GALLERY"
      accent="secondary"
      onBack={onBack}
      toolbar={
        <div className="flex flex-col divide-y divide-border">
          <SearchBar onChange={handleSearch} accent="secondary" placeholder={t.common.searchPlaceholder} />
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
              onChange={setBrand}
              accent="secondary"
              formatOption={withCount(brandCounts)}
            />
            {styles.length > 1 && (
              <FilterBar
                label={t.common.style}
                options={styles}
                active={style}
                onChange={setStyle}
                accent="secondary"
                formatOption={withCount(styleCounts)}
              />
            )}
          </div>
          <MobileFilters
            accent="secondary"
            resultCount={filtered.length}
            groups={[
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
                formatOption: withCount(brandCounts),
              },
              {
                id: 'style',
                label: t.common.style,
                options: styles,
                active: style,
                onChange: setStyle,
                formatOption: withCount(styleCounts),
              },
            ]}
          />
        </div>
      }
    >
      <div className="mb-8 flex items-end justify-between gap-4">
        <p className="max-w-xl font-mono text-sm leading-relaxed text-muted-foreground">
          {t.archive.intro(items.length)}
        </p>
        <span className="shrink-0 font-mono text-xs tabular-nums text-secondary">
          {filtered.length < 10 ? '0' : ''}
          {t.common.items(filtered.length)}
        </span>
      </div>
      <ProductGrid
        items={filtered}
        accent="secondary"
        // While searching, keep best-match order instead of shuffling.
        shuffleItems={!query}
        showShuffle={!query}
        emptyMessage={query ? t.common.noItemsFound : t.common.emptyDrawer}
      />
    </ViewShell>
  )
}
