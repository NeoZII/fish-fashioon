import { brandSlug, OTHER_BRAND } from './brand-path'
import type { Product } from './data'

/** Address of a seller's page: "YI TONG EYES" -> /seller/yi-tong-eyes. */
export function sellerPath(seller: string): string {
  return `/seller/${brandSlug(seller)}`
}

/** One seller as shown in the directory (/sellers). */
export type SellerSummary = {
  name: string
  /** How many of their items are listed. */
  n: number
  /** Photo of a recent, typical piece. */
  image: string
  /** Brand they mostly do, '' for sellers without a clear one. */
  brand: string
  /** Their one or two biggest categories. */
  categories: string[]
}

/** Values of a field, most common first. */
function ranked(items: Product[], field: 'brand' | 'category'): [string, number][] {
  const counts = new Map<string, number>()
  for (const item of items)
    if (item[field] && !(field === 'brand' && item.brand === OTHER_BRAND)) counts.set(item[field], (counts.get(item[field]) ?? 0) + 1)
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
}

/** Newest first; the sheet order (row id) breaks ties and stands in for missing dates. */
export function newestFirst(items: Product[]): Product[] {
  return [...items].sort(
    (a, b) => (b.date_added || '').localeCompare(a.date_added || '') || Number(b.id) - Number(a.id),
  )
}

/** A seller's items, newest first. */
export function sellerItems(items: Product[], slug: string): Product[] {
  return newestFirst(items.filter((i) => i.seller && brandSlug(i.seller) === slug))
}

/** A brand counts as a seller's speciality from this share of their items. */
const SPECIALITY_SHARE = 0.4

/** Every seller with at least one item, biggest first. */
export function sellerSummaries(items: Product[]): SellerSummary[] {
  const bySeller = new Map<string, Product[]>()
  for (const item of items) {
    if (!item.seller) continue
    const list = bySeller.get(item.seller)
    if (list) list.push(item)
    else bySeller.set(item.seller, [item])
  }
  return [...bySeller]
    .map(([name, list]) => {
      const [brand, brandCount] = ranked(list, 'brand')[0] ?? ['', 0]
      const categories = ranked(list, 'category').slice(0, 2).map(([c]) => c)
      const recent = newestFirst(list).filter((i) => i.image)
      const photo = recent.find((i) => i.category === categories[0]) ?? recent[0]
      return {
        name,
        n: list.length,
        image: photo?.image ?? '',
        brand: brandCount > 1 && brandCount / list.length >= SPECIALITY_SHARE ? brand : '',
        categories,
      }
    })
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
}
