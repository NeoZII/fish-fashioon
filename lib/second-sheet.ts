import { unstable_cache } from 'next/cache'
import { cleanLink, cleanPrice, cleanProduct, KAKOBUY_AFFCODE } from './clean-catalogue'
import type { Product } from './data'
import { itemKey } from './item-key'
import { parsePriceNumbers } from './money'

/**
 * The second sheet: other Kakobuy listings for items that are already in the
 * catalogue, used instead of the normal ones during set hours of the day.
 *
 * Tab "Settings": Switch (ON/OFF), and up to two daily windows in Brussels
 * time: Start and End, and optionally Start 2 and End 2.
 * Tab "Clothes Spreadsheet": a copy of the normal sheet, where the owner
 * replaces an item's link and price. Two hidden columns keep the normal link
 * and price, which tell what was replaced and which item the row belongs to.
 *
 * Only the buy link and the price change. The item keeps its key, so its page
 * address, favourites and Trending taps are the same in both. Link and price
 * always change together: a row where only one was replaced is skipped, so the
 * price shown is always the price of the listing that BUY opens. A store price
 * far from the normal one is skipped too.
 *
 * Off unless SECOND_SHEET_ID is set in Vercel (the sheet's id or address; the
 * sheet must be viewable by anyone with the link). The id is not in the code
 * because this repo is public. If the sheet can't be read, the site stays on
 * the normal links.
 */
const SETTINGS_GID = '1133403726'
const ITEMS_GID = '1222738012'
const TIME_ZONE = 'Europe/Brussels'
const REVALIDATE = 300
/** After a failed read, wait this long before trying again. */
const RETRY_AFTER_MS = 5 * 60 * 1000
/** A store price outside this range of the normal one is taken for a typing mistake. */
const MIN_RATIO = 0.5
const MAX_RATIO = 2.5

type Row = {
  link: string
  image: string
  /** Item keys this row can have in the catalogue (see cleanCatalogue): its own, or a later colourway's. */
  key: string
  colourwayKey: string
  storeLink: string
  storePrice: string
}
type Window = { start: number; end: number }
type SecondSheet = { on: boolean; windows: Window[]; rows: Row[] }

/** Minimal CSV reader: quoted cells, doubled quotes, line breaks inside cells. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') cell += text[++i]
      else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ',') {
      row.push(cell)
      cell = ''
    } else if (c === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else if (c !== '\r') cell += c
  }
  if (cell || row.length) rows.push([...row, cell])
  return rows
}

/** "18:00" → 1080 minutes. Anything else → null. */
function parseTime(text: string | undefined): number | null {
  const m = /^\s*(\d{1,2}):(\d{2})(?::\d{2})?\s*$/.exec(text ?? '')
  if (!m) return null
  const minutes = Number(m[1]) * 60 + Number(m[2])
  return Number(m[2]) < 60 && minutes <= 24 * 60 ? minutes : null
}

/** Accepts a Kakobuy link, or a plain Weidian/Taobao/1688 one (wrapped in Kakobuy's). */
function storeLinkFrom(raw: string): string {
  const link = cleanLink(raw)
  if (!link) return ''
  const host = new URL(link).hostname
  if (/(^|\.)(weidian|taobao|tmall|1688)\.com$/i.test(host)) {
    return `https://item2.kakobuy.com/item/details?url=${encodeURIComponent(link)}&affcode=${KAKOBUY_AFFCODE}`
  }
  return /(^|\.)(kakobuy\.com|ikako\.vip)$/i.test(host) ? link : ''
}

function parseSettings(csv: string): Omit<SecondSheet, 'rows'> {
  const cells = parseCsv(csv)
  const value = (name: string) => cells.find((r) => r[0]?.trim().toLowerCase() === name)?.[1]
  // An empty or mistyped window is left out: the normal links show during it.
  const windows = ['', ' 2'].flatMap((n) => {
    const start = parseTime(value(`start${n}`))
    const end = parseTime(value(`end${n}`))
    return start === null || end === null || start === end ? [] : [{ start, end }]
  })
  return { on: value('switch')?.trim().toUpperCase() === 'ON', windows }
}

function parseItems(csv: string): Row[] {
  const [header = [], ...body] = parseCsv(csv)
  const column = (name: string) => {
    const i = header.findIndex((h) => h.trim().toLowerCase() === name)
    if (i < 0) throw new Error(`Second sheet has no "${name}" column`)
    return i
  }
  const title = column('title')
  const link = column('link')
  const price = column('price')
  const image = column('image')
  const normalLink = column('normal link')
  const normalPrice = column('normal price')
  return body.flatMap((r) => {
    const normal = cleanProduct({ title: r[title], link: r[normalLink], image: r[image] }, 0)
    const storeLink = storeLinkFrom(r[link] ?? '')
    const storePrice = cleanPrice(r[price])
    if (!normal || !storeLink || !numbers(storePrice).usd) return []
    const usual = cleanPrice(r[normalPrice])
    if (cleanLink(r[link]) === normal.link || storePrice === usual) return []
    // Keeps a slip like 9777 for 377 off the site: the item stays normal.
    const ratio = (numbers(storePrice).cny ?? 0) / (numbers(usual).cny ?? 0)
    if (!(ratio >= MIN_RATIO && ratio <= MAX_RATIO)) return []
    return [
      {
        link: normal.link,
        image: normal.image,
        key: normal.key,
        colourwayKey: itemKey(normal.link, `${normal.title}|${normal.image}`),
        storeLink,
        storePrice,
      },
    ]
  })
}

/** Reads "￥168 ≈ $ 25.05" like the normal sheet, and a bare "168" as yuan. */
function numbers(price: string) {
  return parsePriceNumbers(/[¥￥$€]/.test(price) ? price : `¥${price.replace(/[^\d.,]/g, '')}`)
}

async function fetchTab(id: string, gid: string): Promise<string> {
  const res = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=csv&gid=${gid}`, {
    cache: 'no-store',
    signal: AbortSignal.timeout(8000),
  })
  // A sheet that isn't shared answers with Google's sign-in page.
  if (!res.ok || !res.headers.get('content-type')?.includes('text/csv')) {
    throw new Error(`Second sheet not readable (${res.status})`)
  }
  return res.text()
}

const cachedSecondSheet = unstable_cache(
  async (id: string): Promise<SecondSheet> => {
    const [settings, items] = await Promise.all([fetchTab(id, SETTINGS_GID), fetchTab(id, ITEMS_GID)])
    return { ...parseSettings(settings), rows: parseItems(items) }
  },
  ['second-sheet-v4'],
  { revalidate: REVALIDATE },
)

let failedAt = 0

async function readSecondSheet(): Promise<SecondSheet | null> {
  const id = /[\w-]{25,}/.exec(process.env.SECOND_SHEET_ID ?? '')?.[0]
  if (!id || Date.now() - failedAt < RETRY_AFTER_MS) return null
  try {
    return await cachedSecondSheet(id)
  } catch (err) {
    failedAt = Date.now()
    console.log('[second-sheet] unavailable, keeping the normal links:', err)
    return null
  }
}

/** Whether `now` is within one of the windows; an end before the start runs past midnight. */
function isOpen({ on, windows }: SecondSheet, now: Date): boolean {
  if (!on) return false
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(now)
    .split(':')
    .map(Number)
  const minutes = h * 60 + m
  return windows.some(({ start, end }) =>
    start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end,
  )
}

/**
 * The store price in the sheet's own format. Dollars are worked out from the
 * yuan, at the rate the item's normal price uses, so a dollar amount left over
 * from the normal price is never shown.
 */
function storePriceText(storePrice: string, normalPrice: string): string {
  const { cny } = numbers(storePrice)
  if (!cny) return storePrice
  const normal = parsePriceNumbers(normalPrice)
  const usd = normal.usd && normal.cny ? (cny * normal.usd) / normal.cny : null
  return usd ? `￥${cny} ≈ $ ${usd.toFixed(2)}` : `￥${cny}`
}

function withStoreLinks(items: Product[], rows: Row[]): Product[] {
  const byLink = new Map<string, Row[]>()
  for (const row of rows) byLink.set(row.link, [...(byLink.get(row.link) ?? []), row])
  // One link can hold several items (a shop page with different products), so
  // the key (made from the sheet's own link and title) decides, then the photo.
  // A renamed item still matches if its link is used once.
  const uses = new Map<string, number>()
  for (const item of items) uses.set(item.link, (uses.get(item.link) ?? 0) + 1)
  return items.map((item) => {
    const matches = byLink.get(item.link)
    if (!matches) return item
    const row =
      matches.find((r) => r.colourwayKey === item.key) ??
      matches.find((r) => r.key === item.key && r.image === item.image) ??
      matches.find((r) => r.key === item.key) ??
      (matches.length === 1 && uses.get(item.link) === 1 ? matches[0] : undefined)
    return row ? { ...item, link: row.storeLink, price: storePriceText(row.storePrice, item.price) } : item
  })
}

/** The catalogue as it should be shown right now. Never throws. */
export async function applySecondSheet(items: Product[], now = new Date()): Promise<Product[]> {
  const sheet = await readSecondSheet()
  return sheet && sheet.rows.length && isOpen(sheet, now) ? withStoreLinks(items, sheet.rows) : items
}
