export type ViewId =
  | 'menu'
  | 'drops'
  | 'trending'
  | 'archive'
  | 'sellers'
  | 'manifesto'
  | 'socials'
  | 'countdown'
  | 'community'
  | 'favourites'

export type MenuItem = {
  /** The offer page isn't a menu item: the banner opens it. */
  id: Exclude<ViewId, 'menu' | 'countdown'>
  label: string
  index: string
  sub: string
  fontSize: number
  skewX: number
  skewY: number
  offsetX: number
  /** Show a small "NEW" sticker next to the label. */
  badge?: string
  /** Render the label in a glowing red treatment to grab attention. */
  glowRed?: boolean
  /** Tint the label slightly red (softer than glowRed). */
  redAccent?: boolean
  /** Hot-pink "favourites" treatment: glowing label, heart, pink highlight slab. */
  glowFav?: boolean
  /** Flame icon before the label (Trending). */
  flame?: boolean
  /** People icon before the label (Community Hub). */
  people?: boolean
  /** Small "NEW" sticker after the label, for a section that just launched. */
  isNew?: boolean
}

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'drops',
    label: 'LATEST DROPS',
    index: '01',
    sub: 'THE FEED',
    fontSize: 70,
    skewX: -7,
    skewY: 6,
    offsetX: 0,
    badge: 'NEW',
  },
  {
    id: 'trending',
    label: 'TRENDING',
    index: '02',
    sub: 'THE HEAT',
    fontSize: 62,
    skewX: -9,
    skewY: -4,
    offsetX: 22,
    flame: true,
  },
  {
    id: 'archive',
    label: 'ALL ITEMS',
    index: '02',
    sub: 'THE GALLERY',
    fontSize: 74,
    skewX: -11,
    skewY: -8,
    offsetX: 34,
    glowRed: true,
  },
  {
    id: 'sellers',
    label: 'SELLERS',
    index: '03',
    sub: 'THE PLUGS',
    fontSize: 72,
    skewX: -5,
    skewY: 5,
    offsetX: 12,
  },
  {
    id: 'manifesto',
    label: 'HOW TO BUY',
    index: '04',
    sub: 'THE TUTORIAL',
    fontSize: 54,
    skewX: -4,
    skewY: 7,
    offsetX: 20,
    glowRed: true,
  },
  {
    id: 'socials',
    label: 'SOCIALS',
    index: '05',
    sub: 'THE NETWORK',
    fontSize: 72,
    skewX: -9,
    skewY: -5,
    offsetX: 28,
  },
  {
    id: 'community',
    label: 'COMMUNITY HUB',
    index: '06',
    sub: 'THE COMMUNITY',
    fontSize: 50,
    skewX: -8,
    skewY: -2,
    offsetX: 24,
    redAccent: true,
    people: true,
    isNew: true,
  },
  {
    id: 'favourites',
    label: 'MY FAVOURITES',
    index: '06',
    sub: 'THE STASH',
    fontSize: 54,
    skewX: -6,
    skewY: 4,
    offsetX: 10,
    glowFav: true,
  },
]

/**
 * The shape of a single row coming out of the Google Sheet / Apps Script feed.
 * Sheet columns (in order): A id, B title, C link, D image, E category,
 * F brand or style group, G price, H seller, I raw_id, J status, K date_added.
 */
export type Product = {
  id: string
  title: string
  link: string
  image: string
  category: string
  /** Real brand (column F if it's a brand, else found in the title). '' if unknown. */
  brand: string
  /** Style group from column F (ARCHIVE, JAPANESE, ASIAN BRANDS…). '' if none. */
  style: string
  /** Small label's own name when its brand chip is a group (ASIAN BRANDS). */
  label?: string
  price: string
  seller: string
  date_added: string
  /** Stable shareable key (hash of link + title), see lib/item-key.ts. */
  key: string
}

export const CATEGORIES = [
  'ALL',
  'PANTS',
  'SWEATPANTS',
  'SHORTS',
  'HOODIES',
  'ZIP-UPS',
  'JACKETS',
  'COATS',
  'SWEATS',
  'SWEATERS',
  'T-SHIRTS',
  'LONGSLEEVES',
  'TANKTOPS',
  'SHIRTS',
  'JERSEYS',
  'SETS',
  'SHOES',
  'BOOTS',
  'SLIDES',
  'MERCH',
  'ACCESSORIES',
  'CAPS',
  'HATS',
  'SCARVES',
  'GLOVES',
  'BELTS',
  'BAGS',
  'BACKPACKS',
  'JEWELLERY',
  'TECH',
  'FIGURES',
  'ROOM DECOR',
  'TCG',
] as const

/**
 * Category chips for a set of items: "ALL" first, then every category that
 * actually has items, in the canonical CATEGORIES order. Categories that exist
 * in the sheet but aren't in CATEGORIES yet are appended alphabetically, so a
 * new category can never be unreachable, and empty chips never show.
 */
export function categoryFilters(items: Product[]): string[] {
  const present = new Set(items.map((i) => i.category).filter(Boolean))
  const known = CATEGORIES.filter((c) => c !== 'ALL' && present.has(c))
  const knownSet = new Set<string>(known)
  const extras = Array.from(present)
    .filter((c) => !knownSet.has(c))
    .sort((a, b) => a.localeCompare(b))
  return ['ALL', ...known, ...extras]
}

/** Derive a filter list of unique sellers, always led by "ALL". */
export function sellerFilters(items: Product[]): string[] {
  const unique = Array.from(new Set(items.map((i) => i.seller).filter(Boolean)))
  return ['ALL', ...unique]
}

/** How many items carry each value of a field ('' not counted). */
export function countBy(items: Product[], field: 'brand' | 'style'): Map<string, number> {
  const counts = new Map<string, number>()
  for (const item of items) {
    const value = item[field]
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1)
  }
  return counts
}

/** Chips for a field: "ALL", then the values with the most items first. */
function filtersBy(items: Product[], field: 'brand' | 'style'): string[] {
  const counts = countBy(items, field)
  const sorted = Array.from(counts.keys()).sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b))
  return ['ALL', ...sorted]
}

/**
 * Brand chips that gather a whole style: every JAPANESE item is in JAPANESE
 * BRANDS and every IG BRANDS item in IG BRANDS, on top of its own brand chip
 * (a Number (N)ine piece shows under both). badre's rule, 19 Dec 2026.
 */
export const STYLE_BRANDS: Record<string, string> = {
  'JAPANESE BRANDS': 'JAPANESE',
  'IG BRANDS': 'IG BRANDS',
}

/**
 * Japanese brands that keep their own chip and also show, with all their
 * items, under JAPANESE BRANDS (badre's rule, 20 Dec 2026). Smaller Japanese
 * labels are filed under JAPANESE BRANDS only (lib/brands.ts).
 */
const JAPANESE_BOTH = new Set([
  'BEAUTY:BEAST',
  'NUMBER (N)INE',
  'IF SIX WAS NINE',
  'UNDERCOVER',
  'HYSTERIC GLAMOUR',
  'BAPE',
  'LGB',
  '14TH ADDICTION',
])

/** Whether an item belongs under a Brand chip ("ALL" holds everything). */
export function inBrand(item: Product, brand: string): boolean {
  if (brand === 'ALL' || item.brand === brand) return true
  if (brand === 'JAPANESE BRANDS' && JAPANESE_BOTH.has(item.brand)) return true
  const style = STYLE_BRANDS[brand]
  return Boolean(style) && item.style === style
}

/** Items per Brand chip, style-group chips included. */
export function brandCounts(items: Product[]): Map<string, number> {
  const counts = countBy(items, 'brand')
  for (const [brand, style] of Object.entries(STYLE_BRANDS)) {
    const n = items.reduce((sum, i) => sum + (inBrand(i, brand) ? 1 : 0), 0)
    if (n) counts.set(brand, n)
    else counts.delete(brand)
  }
  return counts
}

/** Brand chips, biggest brands first. */
export function brandFilters(items: Product[]): string[] {
  const counts = brandCounts(items)
  const sorted = Array.from(counts.keys()).sort((a, b) => counts.get(b)! - counts.get(a)! || a.localeCompare(b))
  return ['ALL', ...sorted]
}

/** Style chips (column F groups), biggest first, OTHER always last. */
export function styleFilters(items: Product[]): string[] {
  const styles = filtersBy(items, 'style')
  return styles.includes('OTHER') ? [...styles.filter((s) => s !== 'OTHER'), 'OTHER'] : styles
}

export type Social = {
  id: string
  label: string
  handle: string
  meta: string
  href: string
  comingSoon?: boolean
}

export const SOCIALS: Social[] = [
  {
    id: 's1',
    label: 'TIKTOK',
    handle: '@bikinibottomsfashion',
    meta: '',
    href: 'https://www.tiktok.com/@bikinibottomsfashion',
  },
  {
    id: 's2',
    label: 'INSTAGRAM',
    handle: '@bikinibottomsfashion',
    meta: '',
    href: 'https://www.instagram.com/bikinibottomsfashion?igsh=MWFteDVwZDl5MG5scg%3D%3D&utm_source=qr',
  },
  {
    id: 's3',
    label: 'DISCORD',
    handle: 'discord.gg/q2EJG25Ebc',
    meta: '',
    href: 'https://discord.gg/q2EJG25Ebc',
  },
  // Reddit: add it back here once the community is live, e.g.
  // { id: 's4', label: 'REDDIT', handle: 'r/...', meta: '', href: 'https://www.reddit.com/r/...' },
]

/** Dates on or before this are sheet placeholders, not real "added" dates. */
const PLACEHOLDER_DATE_FLOOR = new Date('2020-01-01T00:00:00').getTime()
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

/** How many products a page puts in its HTML: one grid batch. */
export const STARTER_SIZE = 16

/** `n` products picked at random. */
export function pickRandom(items: Product[], n: number): Product[] {
  const pool = [...items]
  const count = Math.min(n, pool.length)
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(Math.random() * (pool.length - i))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, count)
}

/** Items added in the last 7 days, newest first (the Latest Drops feed). */
export function recentItems(items: Product[], now: number = Date.now()): Product[] {
  return items
    .map((item) => ({ item, ts: new Date(item.date_added).getTime() }))
    .filter(({ ts }) => !Number.isNaN(ts) && ts > PLACEHOLDER_DATE_FLOOR && now - ts <= SEVEN_DAYS_MS)
    .sort((a, b) => b.ts - a.ts)
    .map(({ item }) => item)
}
