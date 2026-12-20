import type { Product } from './data'
import { itemKey } from './item-key'

/**
 * Data hygiene for the Google Sheet feed.
 *
 * The sheet is edited by hand, so typos and copy-paste mistakes creep in
 * (category spelled "LONGLSEEVES", a wrong affiliate code, a spreadsheet
 * "#VALUE!" error in the price column...). Every row passes through
 * `cleanProduct` on the server before it reaches the site, so one bad cell can
 * never hide items from a filter or send a buyer through the wrong link.
 *
 * Fixing the sheet itself is still the real fix; this layer is the safety net.
 */

/** Kakobuy affiliate code. Every Kakobuy link is forced onto this code. */
export const KAKOBUY_AFFCODE = 'dqh2u'

/** Misspellings / variants seen in the sheet, mapped to the canonical category. */
const CATEGORY_ALIASES: Record<string, string> = {
  LONGLSEEVES: 'LONGSLEEVES',
  'LONG SLEEVES': 'LONGSLEEVES',
  'LONG SLEEVE': 'LONGSLEEVES',
  LONGSLEEVE: 'LONGSLEEVES',
  'LONG-SLEEVES': 'LONGSLEEVES',
  ZIPUPS: 'ZIP-UPS',
  'ZIP UPS': 'ZIP-UPS',
  'ZIP-UP': 'ZIP-UPS',
  ZIPUP: 'ZIP-UPS',
  HOODIE: 'HOODIES',
  'T-SHIRT': 'T-SHIRTS',
  TSHIRTS: 'T-SHIRTS',
  'T SHIRTS': 'T-SHIRTS',
  TEES: 'T-SHIRTS',
  'TANK TOPS': 'TANKTOPS',
  JEWELRY: 'JEWELLERY',
  SWEATER: 'SWEATERS',
  JACKET: 'JACKETS',
  SHIRT: 'SHIRTS',
  CAP: 'CAPS',
  BELT: 'BELTS',
  BAG: 'BAGS',
  BACKPACK: 'BACKPACKS',
  // Same thing under two names in the sheet.
  FIGURINES: 'FIGURES',
  FIGURE: 'FIGURES',
  ELECTRONICS: 'TECH',
  POKEMON: 'TCG',
  'POKÉMON': 'TCG',
}

/** Collapse runs of whitespace (incl. line breaks) into single spaces. */
function squash(value: unknown): string {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function cleanCategory(raw: unknown): string {
  const value = squash(raw).toUpperCase()
  return CATEGORY_ALIASES[value] ?? value
}

/** Spreadsheet formula errors (#VALUE!, #N/A, #REF!...) become an empty price. */
export function cleanPrice(raw: unknown): string {
  const value = squash(raw)
  return value.startsWith('#') ? '' : value
}

const IMAGE_PATH = /\.(jpe?g|png|webp|gif|avif)(\?|$)/i
const IMAGE_HOSTS = /(^|\.)(geilicdn\.com|alicdn\.com|postimg\.cc|cloudinary\.com|googleusercontent\.com)$/i

/**
 * Validate a buy link and pin Kakobuy links to our affiliate code.
 * Returns '' when the cell isn't a usable product link (e.g. "NO LINK FOUND",
 * or an image URL pasted into the link column by mistake).
 */
export function cleanLink(raw: unknown): string {
  const value = squash(raw)
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return ''
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return ''
  if (IMAGE_HOSTS.test(url.hostname) || IMAGE_PATH.test(url.pathname)) return ''

  if (/(^|\.)kakobuy\.com$/i.test(url.hostname)) {
    // Leave correct links untouched; only rewrite a missing or wrong code.
    if (url.searchParams.get('affcode') === KAKOBUY_AFFCODE) return value
    url.searchParams.set('affcode', KAKOBUY_AFFCODE)
    url.protocol = 'https:'
    return url.toString()
  }
  return value
}

/** Normalize one raw sheet row. Returns null for rows that can't be shown. */
export function cleanProduct(row: unknown, index: number): Product | null {
  const r = (row ?? {}) as Record<string, unknown>
  // Strip stray leading punctuation left over from copy-pasting titles.
  const title = squash(r.title).replace(/^[:;,\-–—\s]+/, '')
  const link = cleanLink(r.link)
  if (!title || !link) return null

  return {
    id: squash(r.id) || String(index),
    title,
    link,
    image: squash(r.image),
    category: cleanCategory(r.category),
    // Already split into real brand + style on the server (lib/brands.ts).
    brand: squash(r.brand).toUpperCase(),
    style: squash(r.style).toUpperCase(),
    ...(squash(r.label) ? { label: squash(r.label).toUpperCase() } : {}),
    price: cleanPrice(r.price),
    seller: squash(r.seller).toUpperCase(),
    date_added: squash(r.date_added),
    key: itemKey(link, title),
  }
}

/**
 * Normalize the whole feed, dropping rows without a title or a valid link.
 *
 * Some rows share one buy link and title on purpose (one row per colourway,
 * each with its own photo). They would all get the same key, so tapping the
 * second card opened the first one's page and a favourite saved them all.
 * The first row keeps the plain key (old links keep working); each later
 * one gets a key that also hashes its photo, and a counter if even that
 * repeats (a true duplicate row).
 */
export function cleanCatalogue(raw: unknown): Product[] {
  if (!Array.isArray(raw)) return []
  const out: Product[] = []
  const used = new Set<string>()
  raw.forEach((row, i) => {
    const product = cleanProduct(row, i)
    if (!product) return
    if (used.has(product.key)) {
      const base = `${product.title}|${product.image}`
      let key = itemKey(product.link, base)
      for (let n = 1; used.has(key); n++) key = itemKey(product.link, `${base}|${n}`)
      product.key = key
    }
    used.add(product.key)
    out.push(product)
  })
  return out
}

/**
 * Browser side: /api/catalogue already ran every row through cleanCatalogue
 * on the server, so here only the shape is checked (no URL parsing or key
 * hashing again: that was ~20-30 ms of main-thread work per page load, x4 on
 * phones). Links must still be http(s), so a bad value can never become a
 * javascript: link.
 */
export function trustCatalogue(raw: unknown): Product[] {
  if (!Array.isArray(raw)) return []
  const str = (v: unknown) => (typeof v === 'string' ? v : '')
  const out: Product[] = []
  for (const row of raw) {
    const r = (row ?? {}) as Record<string, unknown>
    const title = str(r.title)
    const link = str(r.link)
    const key = str(r.key)
    if (!title || !key || !/^https?:\/\//i.test(link)) continue
    out.push({
      id: str(r.id),
      title,
      link,
      image: str(r.image),
      category: str(r.category),
      brand: str(r.brand),
      style: str(r.style),
      ...(str(r.label) ? { label: str(r.label) } : {}),
      price: str(r.price),
      seller: str(r.seller),
      date_added: str(r.date_added),
      key,
    })
  }
  return out
}
