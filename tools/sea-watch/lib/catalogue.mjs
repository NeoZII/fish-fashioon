/** Reading the catalogue: links, prices, rows. Nothing in here touches the network. */

/** Yuan differences up to this share are ignored. */
const PRICE_TOLERANCE = 0.02
/** Believable yuan-per-dollar range for the two numbers in one price cell. */
const RATE_RANGE = [5.8, 7.6]
const FALLBACK_RATE = 6.7
const STALE_DAYS = 7

/** Sellers put 9999 or 99999 on items and options they have paused. */
export const isPlaceholder = (n) => /^9{4,}$/.test(String(Math.floor(n)))

/** Every field a string, and rows without a key dropped: one odd row must not stop the whole check. */
export function normalise(raw) {
  if (!Array.isArray(raw)) return []
  const text = (v) => (v == null ? '' : String(v))
  return raw.filter((p) => p && typeof p === 'object' && p.key).map((p) => ({
    id: text(p.id), key: text(p.key), title: text(p.title).trim(), link: text(p.link).trim(), image: text(p.image).trim(),
    category: text(p.category), price: text(p.price), date_added: text(p.date_added),
  }))
}

/** Sheet row of an item (the feed's id is the row minus the header), 0 when unknown. */
export const rowOf = (item) => (Number(item.id) > 0 ? Number(item.id) + 1 : 0)

export function innerUrl(link) {
  try {
    const u = new URL(link)
    return /(^|\.)kakobuy\.com$/.test(u.hostname) ? u.searchParams.get('url') || '' : link
  } catch {
    return ''
  }
}

export function weidianId(link) {
  try {
    const u = new URL(innerUrl(link))
    if (!/(^|\.)weidian\.com$/.test(u.hostname)) return ''
    const id = [...u.searchParams].find(([k]) => k.toLowerCase() === 'itemid')?.[1] || ''
    return /^\d+$/.test(id) ? id : ''
  } catch {
    return ''
  }
}

/** The same for every row that sells the same product, whatever its title. */
export function productId(link) {
  const weidian = weidianId(link)
  return weidian ? `weidian:${weidian}` : innerUrl(link) || link
}

/** "339,00" → 339, "1,234.56" → 1234.56. Same reading as the site (lib/money.ts). */
function toNumber(text) {
  let t = (text || '').replace(/[^\d.,]/g, '')
  if (/,\d{1,2}$/.test(t)) t = t.replace(/\.(?=\d{3}(\D|$))/g, '').replace(/,(\d{1,2})$/, '.$1')
  const n = Number(t.replace(/,/g, ''))
  return Number.isFinite(n) && n > 0 ? n : 0
}

export function sheetPrice(raw) {
  return {
    cny: toNumber(/[¥￥]\s*([\d.,]+)/.exec(raw)?.[1]),
    usd: toNumber(/\$\s*([\d.,]+)/.exec(raw)?.[1]),
  }
}

const believable = (cny, usd) => cny / usd >= RATE_RANGE[0] && cny / usd <= RATE_RANGE[1]

/** Yuan per dollar in the newest rows: the middle value, so a typo can't move it. */
export function sheetRate(items) {
  const rates = items
    .map((p) => ({ ...sheetPrice(p.price), at: Date.parse(p.date_added) || 0 }))
    .filter((p) => p.cny && p.usd && believable(p.cny, p.usd))
    .sort((a, b) => b.at - a.at)
    .slice(0, 50)
    .map((p) => p.cny / p.usd)
    .sort((a, b) => a - b)
  return rates[Math.floor(rates.length / 2)] || FALLBACK_RATE
}

/** A price cell in the sheet's own style: "￥399 ≈ $ 59.49". */
export const priceText = (cny, rate) => `￥${cny} ≈ $ ${(cny / rate).toFixed(2)}`

/** Text of the problem when the sheet's yuan price is outside the shop's price range, else ''. */
export function priceDifference(cny, { low, high }) {
  if (!cny || !low) return ''
  if (isPlaceholder(low)) return `Placeholder price ￥${low} on Weidian, probably paused`
  if (cny >= low * (1 - PRICE_TOLERANCE) && cny <= high * (1 + PRICE_TOLERANCE)) return ''
  const now = high > low ? `￥${low} to ￥${high}` : `￥${low}`
  const share = Math.round(((cny < low ? low : high) / cny - 1) * 100)
  return `Sheet ￥${cny}, Weidian ${now} (${share > 0 ? '+' : ''}${share}%)`
}

/** Kinds of problem checkRows can find. It looks at every row, so a known one that is absent is fixed. */
export const ROW_KINDS = ['price', 'rate', 'category', 'noimage', 'date', 'copy', 'stale']

export function checkRows(items, problems, now = Date.now()) {
  const seen = new Map()
  let newest = 0
  for (const p of items) {
    const row = rowOf(p)
    const add = (kind, text) => problems.push({ id: `${kind}:${p.key}`, level: 'warn', text: `${text}: ${p.title}`, row, slug: p.key })
    const { cny, usd } = sheetPrice(p.price)
    if (!/[1-9]/.test(p.price)) add('price', 'No price')
    else if (cny && usd && !believable(cny, usd)) add('rate', `Yuan and dollars don't match, ￥${cny} and $${usd}`)
    if (!p.category) add('category', 'No category')
    if (!p.image) add('noimage', 'No photo')
    const added = Date.parse(p.date_added)
    if (Number.isNaN(added)) add('date', 'No date')
    else if (added <= now) newest = Math.max(newest, added)
    const id = `${innerUrl(p.link)}|${p.title.toLowerCase()}|${p.image}`
    if (seen.has(id)) add('copy', `Exact copy of row ${seen.get(id)}`)
    else seen.set(id, row)
  }
  if (newest && now - newest >= STALE_DAYS * 86400000) {
    problems.push({ id: 'stale', level: 'warn', text: `No new item for ${STALE_DAYS} days or more` })
  }
}

/** { sellable, low, high } from a Weidian item page, or null when it could not be read. */
export function parseWeidian(html) {
  const m = /id="__rocker-render-inject__"[^>]*?\sdata-obj="([^"]*)"/.exec(html)
  if (!m) return null
  try {
    const data = JSON.parse(m[1]
      .replace(/&#34;|&#x22;|&quot;/gi, '"').replace(/&#39;|&#x27;|&apos;/gi, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))
    const model = data.result?.default_model
    const sellable = model?.item_info?.itemSellable
    if (typeof sellable !== 'boolean') return null
    const prices = Object.values(model.sku_properties?.sku || {}).map((k) => Number(k?.price)).filter((n) => n > 0)
    const base = Number(model.item_info.itemLowPrice) / 100 || 0
    const listed = base ? [base, ...prices] : prices
    const real = listed.filter((n) => !isPlaceholder(n))
    const all = real.length ? real : listed
    return { sellable, low: all.length ? Math.min(...all) : 0, high: all.length ? Math.max(...all) : 0 }
  } catch {
    return null
  }
}

/**
 * Popular items whose page is gone. `past` is what earlier runs remember per
 * key ([title, product]); a new row with the same product means a rename.
 */
export function checkLost(trending, items, past, problems) {
  const keys = new Set(items.map((p) => p.key))
  const added = new Map(items.filter((p) => !past[p.key]).map((p) => [productId(p.link), p]))
  for (const { key, n } of trending) {
    if (keys.has(key)) continue
    const [title, product] = past[key] || []
    const heir = product && added.get(product)
    const text = heir
      ? `Title or link changed, so shared links to it broke (${n} taps this week): ${title} is now ${heir.title}`
      : title
        ? `Popular item removed from the sheet (${n} taps this week): ${title}`
        : `Item with ${n} taps this week no longer has a page (${key}): it was removed, or its title or link was edited`
    problems.push({ id: `lost:${key}`, level: 'warn', text, taps: n, ...(heir ? { row: rowOf(heir) } : {}) })
  }
}
