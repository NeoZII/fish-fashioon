'use client'

import { useCallback, useMemo, useState } from 'react'
import type { FilterGroup } from '@/components/mobile-filters'
import type { Product } from '@/lib/data'
import { formatRound } from '@/lib/money'
import { usePrefs, useT } from '@/lib/prefs'
import { PRICE_RANGES, sortAndFilterPrice, type Sort } from '@/lib/sort-price'

/**
 * Sort + price controls for a grid. `groups` feeds both the phone filter panel
 * (MobileFilters) and the desktop dropdowns (SortPriceSelects).
 */
export function useSortPrice({
  defaultLabel,
  newest = true,
}: {
  /** What the page's own order is called ("MIXED", "MOST WANTED"). */
  defaultLabel: string
  /** Offer "newest first" (off where that already is the page's order). */
  newest?: boolean
}) {
  const t = useT()
  const { lang, currency, rates } = usePrefs()
  const [sort, setSort] = useState<Sort>('ALL')
  const [range, setRange] = useState('ALL')

  const groups = useMemo<FilterGroup[]>(() => {
    const money = (n: number) => formatRound(n, currency, lang)
    const sortLabels: Record<Sort, string> = { ALL: defaultLabel, NEW: t.sort.newest, LOW: t.sort.low, HIGH: t.sort.high }
    return [
      {
        id: 'sort',
        label: t.sort.sort,
        options: newest ? ['ALL', 'NEW', 'LOW', 'HIGH'] : ['ALL', 'LOW', 'HIGH'],
        active: sort,
        onChange: (v) => setSort(v as Sort),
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
  }, [t, lang, currency, sort, range, defaultLabel, newest])

  const apply = useCallback(
    (items: Product[]) => sortAndFilterPrice(items, { sort, range, currency, rates }),
    [sort, range, currency, rates],
  )

  return { groups, apply, sorted: sort !== 'ALL' }
}
