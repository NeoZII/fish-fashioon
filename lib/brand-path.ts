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

/** Address of a brand's page. */
export function brandPath(brand: string): string {
  return `/brand/${brandSlug(brand)}`
}
