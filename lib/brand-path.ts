/** URL slug for a brand page: "NUMBER (N)INE" -> "number-n-ine". */
export function brandSlug(brand: string): string {
  return brand
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** The brand chip for items without a brand and for brands with only a few items. */
export const OTHER_BRAND = 'OTHER'

/** The brand name to show or compare for an item: '' when it is only filed under OTHER. */
export function brandName(item: { brand: string; label?: string }): string {
  return item.label || (item.brand === OTHER_BRAND ? '' : item.brand)
}

/** Address of a brand's page. */
export function brandPath(brand: string): string {
  return `/brand/${brandSlug(brand)}`
}
