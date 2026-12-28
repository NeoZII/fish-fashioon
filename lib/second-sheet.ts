import { unstable_cache } from 'next/cache'
import { cleanLink, KAKOBUY_AFFCODE } from './clean-catalogue'
import type { Product } from './data'
import { parsePriceNumbers } from './money'

/**
 * The second sheet: other Kakobuy listings for items that are already in the
 * catalogue, used instead of the normal ones during set hours of the day.
 *
 * Tab "Settings": Switch (ON/OFF), Start and End (Brussels time).
 * Tab "Items": Normal link, Store link, Store price (¥), one row per item.
 *
 * Only the buy link and the price change. The item keeps its key, so its page
 * address, favourites and Trending taps are the same in both. Link and price
 * always change together: a row with only one of them is skipped, so the price
 * shown is always the price of the listing that BUY opens.
 *
 * Off unless SECOND_SHEET_ID is set in Vercel (the sheet's id or address; the
 * sheet must be viewable by anyone with the link). The id is not in the code
 * because this repo is public. If the sheet can't be read, the site stays on
 * the normal links.
 */
const SETTINGS_GID = '1133403726'
const ITEMS_GID = '459877085'
const TIME_ZONE = 'Europe/Brussels'
const REVALIDATE = 300
/** After a failed read, wait this long before trying again. */
const RETRY_AFTER_MS = 5 * 60 * 1000

type Row = { title: string; link: string; storeLink: string; cny: number }
type SecondSheet = { on: boolean; start: number; end: number; rows: Row[] }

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
  const value = (name: string) => parseCsv(csv).find((r) => r[0]?.trim().toLowerCase() === name)?.[1]
  const start = parseTime(value('start'))
  const end = parseTime(value('end'))
  const on = value('switch')?.trim().toUpperCase() === 'ON'
  // A mistyped hour keeps the site on the normal links.
  if (start === null || end === null) return { on: false, start: 0, end: 0 }
  return { on, start, end }
}

function parseItems(csv: string): Row[] {
  const [header = [], ...body] = parseCsv(csv)
  const column = (name: string) => {
    const i = header.findIndex((h) => h.trim().toLowerCase().startsWith(name))
    if (i < 0) throw new Error(`Second sheet has no "${name}" column`)
    return i
  }
  const title = column('item')
  const link = column('normal link')
  const storeLink = column('store link')
  const storePrice = column('store price')
  return body.flatMap((r) => {
    if (!r[storeLink] || !r[storePrice]) return []
    const row = {
      title: normalTitle(r[title] ?? ''),
      link: cleanLink(r[link]),
      storeLink: storeLinkFrom(r[storeLink]),
      cny: parsePriceNumbers(`¥${r[storePrice].replace(/[^\d.,]/g, '')}`).cny,
    }
    return row.link && row.storeLink && row.cny ? [{ ...row, cny: row.cny }] : []
  })
}

const normalTitle = (title: string) => title.replace(/\s+/g, ' ').trim().toLowerCase()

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
  ['second-sheet-v1'],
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

/** Whether `now` is within the hours; an end before the start runs past midnight. */
function isOpen({ on, start, end }: SecondSheet, now: Date): boolean {
  if (!on || start === end) return false
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(now)
    .split(':')
    .map(Number)
  const minutes = h * 60 + m
  return start < end ? minutes >= start && minutes < end : minutes >= start || minutes < end
}

/** Yuan price in the sheet's own format, with the dollar rate the item's normal price uses. */
function storePriceText(cny: number, normalPrice: string): string {
  const normal = parsePriceNumbers(normalPrice)
  const usd = normal.usd && normal.cny ? (cny * normal.usd) / normal.cny : null
  return usd ? `￥${cny} ≈ $ ${usd.toFixed(2)}` : `￥${cny}`
}

function withStoreLinks(items: Product[], rows: Row[]): Product[] {
  const byLink = new Map<string, Row[]>()
  for (const row of rows) byLink.set(row.link, [...(byLink.get(row.link) ?? []), row])
  // One link can hold several items (a shop page with different products), so
  // the title decides. A renamed item still matches if its link is used once.
  const uses = new Map<string, number>()
  for (const item of items) uses.set(item.link, (uses.get(item.link) ?? 0) + 1)
  return items.map((item) => {
    const matches = byLink.get(item.link)
    if (!matches) return item
    const row =
      matches.find((r) => r.title === normalTitle(item.title)) ??
      (matches.length === 1 && uses.get(item.link) === 1 ? matches[0] : undefined)
    return row ? { ...item, link: row.storeLink, price: storePriceText(row.cny, item.price) } : item
  })
}

/** The catalogue as it should be shown right now. Never throws. */
export async function applySecondSheet(items: Product[], now = new Date()): Promise<Product[]> {
  const sheet = await readSecondSheet()
  return sheet && sheet.rows.length && isOpen(sheet, now) ? withStoreLinks(items, sheet.rows) : items
}
