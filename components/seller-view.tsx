'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { categoryFilters, type Product } from '@/lib/data'
import type { FxRates } from '@/lib/money'
import { setRates, useT } from '@/lib/prefs'
import { categoryLabel } from '@/lib/i18n'
import { searchItems } from '@/lib/search'
import { useSortPrice } from '@/hooks/use-sort-price'
import { ViewShell } from '@/components/view-shell'
import { FilterBar } from '@/components/filter-bar'
import { MobileFilters } from '@/components/mobile-filters'
import { SearchBar } from '@/components/search-bar'
import { SortPriceSelects } from '@/components/sort-price-selects'
import { ProductGrid } from '@/components/product-grid'
import { isLandingPage } from '@/components/landing-tracker'

/** One seller's items, newest first. The page carries them itself, so it never downloads the full catalogue. */
export function SellerView({ seller, items, rates }: { seller: string; items: Product[]; rates: FxRates | null }) {
  const router = useRouter()
  const t = useT()
  const [category, setCategory] = useState('ALL')
  const [query, setQuery] = useState('')
  const { groups: sortGroups, apply } = useSortPrice({ defaultLabel: t.sort.newest, newest: false })
  const catLabel = (c: string) => categoryLabel(t, c)

  useEffect(() => {
    setRates(rates)
  }, [rates])

  const categories = useMemo(() => categoryFilters(items), [items])
  const shown = useMemo(
    () => apply(searchItems(items, query).filter((i) => category === 'ALL' || i.category === category)),
    [items, query, category, apply],
  )
  const handleSearch = useCallback((value: string) => setQuery(value), [])

  const goBack = () => {
    if (isLandingPage()) router.push('/sellers')
    else router.back()
  }

  const top = categories.slice(1)
    .map((c) => ({ c, n: items.filter((i) => i.category === c).length }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
    .map(({ c }) => catLabel(c).toLowerCase())
    .join(', ')

  return (
    <ViewShell
      instant
      title={seller}
      accent="primary"
      onBack={goBack}
      backLabel={t.common.back}
      toolbar={
        <div className="flex flex-col divide-y divide-border">
          <div className="md:flex md:items-center">
            <div className="flex-1">
              <SearchBar onChange={handleSearch} accent="primary" placeholder={t.common.searchPlaceholder} />
            </div>
            <SortPriceSelects groups={sortGroups} accent="primary" />
          </div>
          {categories.length > 2 && (
            <div className="hidden md:block">
              <FilterBar
                label={t.common.category}
                options={categories}
                active={category}
                onChange={setCategory}
                accent="primary"
                formatOption={catLabel}
              />
            </div>
          )}
          <MobileFilters
            accent="primary"
            resultCount={shown.length}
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
            ]}
          />
        </div>
      }
    >
      <div className="mb-8 flex items-end justify-between gap-4">
        <p className="max-w-xl font-mono text-sm leading-relaxed text-muted-foreground">
          {t.sellers.pageIntro(seller, items.length, top)}
        </p>
        <span className="shrink-0 font-mono text-xs tabular-nums text-primary">{t.common.items(shown.length)}</span>
      </div>
      <ProductGrid
        items={shown}
        accent="primary"
        shuffleItems={false}
        instant
        emptyMessage={query ? t.common.noItemsFound : t.common.emptyDrawer}
      />
    </ViewShell>
  )
}
