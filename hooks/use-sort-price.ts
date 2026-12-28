'use client'

import { useCallback, useMemo } from 'react'
import type { FilterGroup } from '@/components/mobile-filters'
import type { Product } from '@/lib/data'
import { useUrlState } from '@/hooks/use-url-state'
import { formatRound } from '@/lib/money'
import { usePrefs, useT } from '@/lib/prefs'
import { PRICE_RANGES, sortAndFilterPrice, type Sort } from '@/lib/sort-price'

const SORTS: Sort[] = ['ALL', 'NEW', 'LOW', 'HIGH']

/**
 * Sort + price controls for a grid. `groups` feeds both the phone filter panel
 * (MobileFilters) and the desktop dropdowns (SortPriceSelects).
 */
export function useSortPrice({
  page,
  defaultLabel,
  newest = true,
}: {
  /** Pages that keep the choice in their address (use-url-state.ts). */
  page: RegExp
  /** What the page's own order is called ("MIXED", "MOST WANTED"). */
  defaultLabel: string
  /** Offer "newest first" (off where that already is the page's order). */
  newest?: boolean
}) {
  const t = useT()
  const { lang, currency, rates } = usePrefs()
  const [pickedSort, setSort] = useUrlState('sort', page)
  const [pickedRange, setRange] = useUrlState('price', page)
  // An address can hold anything.
  const sort = SORTS.find((s) => s === pickedSort) ?? 'ALL'
  const range = PRICE_RANGES.some((r) => r.id === pickedRange) ? pickedRange : 'ALL'

  const groups = useMemo<FilterGroup[]>(() => {
    const money = (n: number) => formatRound(n, currency, lang)
    const sortLabels: Record<Sort, string> = { ALL: defaultLabel, NEW: t.sort.newest, LOW: t.sort.low, HIGH: t.sort.high }
    return [
      {
        id: 'sort',
        label: t.sort.sort,
        options: newest ? ['ALL', 'NEW', 'LOW', 'HIGH'] : ['ALL', 'LOW', 'HIGH'],
        active: sort,
        onChange: setSort,
        formatOption: (o) => sortLabels[o as Sort],
      },
      {
        id: 'price',
        label: t.sort.price,
        options: ['ALL', ...PRICE_RANGES.map((r) => r.id)],
        active: range,
        onChange: setRange,
        formatOption: (o) => {
          const r = PRICE_RANGES.find((x) => x.id === o)
          if (!r) return t.sort.anyPrice
          if (!r.min) return t.sort.under(money(r.max))
          return r.max === Infinity ? `${money(r.min)}+` : `${money(r.min)} – ${money(r.max)}`
        },
      },
    ]
  }, [t, lang, currency, sort, range, defaultLabel, newest, setSort, setRange])

  const apply = useCallback(
    (items: Product[]) => sortAndFilterPrice(items, { sort, range, currency, rates }),
    [sort, range, currency, rates],
  )

  return { groups, apply, sorted: sort !== 'ALL' }
}
