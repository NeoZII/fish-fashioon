import type { Product } from './data'
import { parsePriceNumbers, type Currency, type FxRates } from './money'

/** Sort orders. ALL is the page's own order (shuffled, newest first or by rank). */
export type Sort = 'ALL' | 'NEW' | 'LOW' | 'HIGH'

/**
 * Price ranges in the visitor's currency, lower bound included. The numbers
 * are the same in $ and €, so the chips stay round.
 */
export const PRICE_RANGES: { id: string; min: number; max: number }[] = [
  { id: '0-30', min: 0, max: 30 },
  { id: '30-60', min: 30, max: 60 },
  { id: '60-100', min: 60, max: 100 },
  { id: '100+', min: 100, max: Infinity },
]

/**
 * Apply a price range and a sort order. Items without a usable price are left
 * out of every range and go last when sorting by price.
 */
export function sortAndFilterPrice(
  items: Product[],
  { sort, range, currency, rates }: { sort: Sort; range: string; currency: Currency; rates: FxRates },
): Product[] {
  const bounds = PRICE_RANGES.find((r) => r.id === range)
  if (sort === 'ALL' && !bounds) return items

  let rows = items.map((item) => {
    const usd = parsePriceNumbers(item.price, rates).usd
    return { item, price: usd == null ? null : currency === 'EUR' ? usd * rates.EUR : usd }
  })
  if (bounds) rows = rows.filter(({ price }) => price != null && price >= bounds.min && price < bounds.max)

  if (sort === 'NEW') {
    // Newest first; the sheet order (row id) breaks ties and stands in for missing dates.
    rows.sort(
      (a, b) =>
        (b.item.date_added || '').localeCompare(a.item.date_added || '') || Number(b.item.id) - Number(a.item.id),
    )
  } else if (sort === 'LOW' || sort === 'HIGH') {
    const dir = sort === 'LOW' ? 1 : -1
    rows.sort((a, b) => {
      if (a.price == null || b.price == null) return Number(a.price == null) - Number(b.price == null)
      return (a.price - b.price) * dir
    })
  }
  return rows.map(({ item }) => item)
}
