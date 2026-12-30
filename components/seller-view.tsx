'use client'

import { useEffect, useMemo } from 'react'
import { SELLER_URL, useUrlState } from '@/hooks/use-url-state'
import { categoryFilters, type Product } from '@/lib/data'
import type { FxRates } from '@/lib/money'
import { setRates, useT } from '@/lib/prefs'
import { categoryLabel } from '@/lib/i18n'
import { sellerPicture } from '@/lib/seller-pictures'
import { searchItems } from '@/lib/search'
import { useGoBack } from '@/hooks/use-go-back'
import { useSortPrice } from '@/hooks/use-sort-price'
import { ViewShell } from '@/components/view-shell'
import { FilterBar } from '@/components/filter-bar'
import { MobileFilters } from '@/components/mobile-filters'
import { SearchBar } from '@/components/search-bar'
import { SortPriceSelects } from '@/components/sort-price-selects'
import { ProductGrid } from '@/components/product-grid'

/** One seller's items, newest first. */
export function SellerView({
  seller,
  items,
  rates,
  onBack,
}: {
  seller: string
  items: Product[]
  rates?: FxRates | null
  /** Opened inside <Experience>: closes the page again. */
  onBack?: () => void
}) {
  const leave = useGoBack('/sellers')
  const picture = sellerPicture(seller, 200)
  const t = useT()
  const [pickedCategory, setCategory] = useUrlState('category', SELLER_URL)
  const [query, setQuery] = useUrlState('q', SELLER_URL, '')
  const { groups: sortGroups, apply } = useSortPrice({ page: SELLER_URL, defaultLabel: t.sort.newest, newest: false })
  const catLabel = (c: string) => categoryLabel(t, c)

  useEffect(() => {
    setRates(rates)
  }, [rates])

  const categories = useMemo(() => categoryFilters(items), [items])
  const category = categories.includes(pickedCategory) ? pickedCategory : 'ALL'
  const shown = useMemo(
    () => apply(searchItems(items, query).filter((i) => category === 'ALL' || i.category === category)),
    [items, query, category, apply],
  )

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
      onBack={onBack ?? leave}
      backLabel={t.common.back}
      toolbar={
        <div className="flex flex-wrap items-center md:block md:divide-y md:divide-border">
          <div className="min-w-0 flex-1 md:flex md:items-center">
            <div className="flex-1">
              <SearchBar value={query} onChange={setQuery} accent="primary" placeholder={t.common.searchPlaceholder} />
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
            besideSearch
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
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 md:mb-8">
        <div className="flex items-center gap-4">
          {picture && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picture} alt="" width={80} height={80} className="size-20 shrink-0 rounded-md border border-border object-cover" />
          )}
          <p className="max-w-xl font-mono text-sm leading-relaxed text-muted-foreground">
            {t.sellers.pageIntro(seller, items.length, top)}
          </p>
        </div>
        <span className="ml-auto shrink-0 font-mono text-xs tabular-nums text-primary">{t.common.items(shown.length)}</span>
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
