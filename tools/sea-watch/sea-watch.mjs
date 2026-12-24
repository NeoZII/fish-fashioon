#!/usr/bin/env node
/**
 * Fashion Sea · Sea Watch
 * =======================
 * Watches the site and the catalogue, and posts to a private Discord channel
 * only when something breaks or gets fixed. Node 22+, no packages.
 *
 *   node sea-watch.mjs --auto         the first run of each day (UTC) checks everything, later ones are quick
 *   node sea-watch.mjs --quick        site + catalogue only
 *   node sea-watch.mjs                everything; photos and Weidian pages in 7 daily slices
 *   node sea-watch.mjs --all-images   same, with every photo now
 *   node sea-watch.mjs --all          every photo and every Weidian page now (about 1.5 hours)
 *
 * Prices are compared with Weidian only. Taobao and 1688 show theirs to signed-in
 * visitors only, so for those rows just the sheet's own numbers are checked.
 *   add --dry-run                     print the Discord post, send and save nothing
 *
 * Environment (all optional):
 *   SEA_WATCH_WEBHOOK   Discord webhook of a PRIVATE staff channel. Without it, results are only printed.
 *   SHEET_ID            Google Sheet id: makes every row number in the post a link.
 *   SITES               Comma-separated addresses, main one first.
 *   STATE_FILE          Where known problems are remembered (default ./sea-watch-state.json).
 */
import { realpathSync } from 'node:fs'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const AFFCODE = 'dqh2u'
const UA = 'Mozilla/5.0 (compatible; sea-watch/1.0)'
const SITES = (process.env.SITES || 'https://www.fashionsea.online,https://v0-fashionsea.vercel.app')
  .split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean)
const STATE_FILE = process.env.STATE_FILE || 'sea-watch-state.json'
/** Alert when the catalogue loses more than this share of its items between two runs. */
const MAX_DROP = 0.03
const SLICES = 7
const PER_HOST = 5
const WEIDIAN_PAUSE_MS = 1500
const STALE_DAYS = 7
/** Yuan differences up to this share are ignored. */
const PRICE_TOLERANCE = 0.02
/** Sellers put 9999 or 99999 on items and options they have paused. */
const isPlaceholder = (n) => /^9{4,}$/.test(String(Math.floor(n)))
/** Believable yuan-per-dollar range for the two numbers in one price cell. */
const RATE_RANGE = [5.8, 7.6]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)

/** fetch with a timeout, retries on network errors / 429 / 5xx, and Retry-After respected. */
export async function get(url, { tries = 3, timeout = 20000, wait = 3000, ...init } = {}) {
  let last
  for (let n = 1; n <= tries; n++) {
    try {
      const res = await fetch(url, { ...init, headers: { 'User-Agent': UA, ...init.headers }, signal: AbortSignal.timeout(timeout) })
      if (res.status !== 429 && res.status < 500) return res
      last = new Error(`HTTP ${res.status}`)
      const after = Number(res.headers.get('retry-after'))
      await res.body?.cancel()
      if (n < tries) await sleep(Math.min(60000, after > 0 ? after * 1000 : wait * n))
    } catch (err) {
      last = err
      if (n < tries) await sleep(wait * n)
    }
  }
  throw new Error(last?.cause?.code || last?.message || 'no answer')
}

// ------------------------------------------------------------------- checks
// Each check adds problems: { id, level: 'down' | 'warn', text, row?, slug? }.

async function checkSites(problems) {
  let catalogue = null
  for (const [i, site] of SITES.entries()) {
    const name = new URL(site).hostname
    try {
      const res = await get(`${site}/`)
      const html = await res.text()
      if (!res.ok || !/<html/i.test(html)) throw new Error(`HTTP ${res.status}`)
    } catch (err) {
      problems.push({ id: `site:${name}`, level: 'down', text: `${name} does not load (${err.message})` })
    }
    if (catalogue && i > 0) continue
    try {
      const res = await get(`${site}/api/catalogue`, { timeout: 45000 })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const items = await res.json()
      if (!Array.isArray(items) || !items.length) throw new Error('empty')
      catalogue = items
    } catch (err) {
      problems.push({ id: `catalogue:${name}`, level: 'down', text: `The catalogue on ${name} does not load (${err.message})` })
    }
  }
  return catalogue
}

export function checkCount(items, state, problems) {
  const before = state.count || 0
  if (before && items.length < before * (1 - MAX_DROP)) {
    problems.push({ id: 'count', level: 'down', once: true, text: `The catalogue fell from ${before} to ${items.length} items` })
  }
  return items.length
}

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
    return [...u.searchParams].find(([k]) => k.toLowerCase() === 'itemid')?.[1] || ''
  } catch {
    return ''
  }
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

/** Text of the problem when the sheet's yuan price is outside the shop's price range, else ''. */
export function priceDifference(cny, { low, high }) {
  if (!cny || !low) return ''
  if (isPlaceholder(low)) return `Placeholder price ￥${low} on Weidian, probably paused`
  if (cny >= low * (1 - PRICE_TOLERANCE) && cny <= high * (1 + PRICE_TOLERANCE)) return ''
  const now = high > low ? `￥${low} to ￥${high}` : `￥${low}`
  const share = Math.round(((cny < low ? low : high) / cny - 1) * 100)
  return `Sheet ￥${cny}, Weidian ${now} (${share > 0 ? '+' : ''}${share}%)`
}

const rowOf = (item) => (Number(item.id) > 0 ? Number(item.id) + 1 : 0)

export function checkRows(items, problems, now = Date.now()) {
  const seen = new Map()
  let newest = 0
  for (const p of items) {
    const row = rowOf(p)
    const add = (kind, text) => problems.push({ id: `${kind}:${p.key}`, level: 'warn', text: `${text}: ${p.title}`, row, slug: p.key })
    const { cny, usd } = sheetPrice(p.price)
    if (!/[1-9]/.test(p.price)) add('price', 'No price')
    else if (cny && usd && (cny / usd < RATE_RANGE[0] || cny / usd > RATE_RANGE[1])) {
      add('rate', `Yuan and dollars don't match, ￥${cny} and $${usd}`)
    }
    if (!p.category) add('category', 'No category')
    if (!p.image) add('noimage', 'No photo')
    const added = Date.parse(p.date_added)
    if (Number.isNaN(added)) add('date', 'No date')
    else if (added <= now) newest = Math.max(newest, added)
    if (/kakobuy\.com/.test(p.link) && !p.link.includes(`affcode=${AFFCODE}`)) add('aff', 'Link without our code')
    const id = `${innerUrl(p.link)}|${p.title.toLowerCase()}|${p.image}`
    if (seen.has(id)) add('copy', `Exact copy of row ${seen.get(id)}`)
    else seen.set(id, row)
  }
  const days = Math.floor((now - newest) / 86400000)
  if (newest && days >= STALE_DAYS) problems.push({ id: 'stale', level: 'warn', text: `No new item for ${STALE_DAYS} days or more` })
}

/** 'ok', 'dead' (the host says so, twice) or 'unsure' (blocked, slow: never reported). */
export async function imageVerdict(url) {
  let dead = 0
  for (let n = 0; n < 2; n++) {
    try {
      // The first bytes are enough; GET because some hosts answer HEAD wrongly.
      const res = await get(url, { tries: 2, timeout: 15000, headers: { Range: 'bytes=0-1023', Accept: 'image/*' } })
      const type = res.headers.get('content-type') || ''
      await res.body?.cancel()
      if (res.ok && (/^image\//.test(type) || /octet-stream/.test(type) || !type)) return 'ok'
      if (res.status === 404 || res.status === 410 || (res.ok && /^text\/html/.test(type))) dead++
      else return 'unsure'
    } catch {
      return 'unsure'
    }
    if (n === 0) await sleep(1500)
  }
  return dead === 2 ? 'dead' : 'unsure'
}

const sliceOf = (key) => [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % SLICES

async function checkImages(items, { all, first }, problems) {
  const today = Math.floor(Date.now() / 86400000) % SLICES
  const due = items.filter((p) => p.image && (all || first.has(p.key) || sliceOf(p.key) === today))
  const byUrl = Map.groupBy(due, (p) => p.image)
  const byHost = Map.groupBy([...byUrl.keys()], (u) => { try { return new URL(u).hostname } catch { return '' } })
  const settled = new Set()
  const tally = { ok: 0, dead: 0, unsure: 0 }
  let n = 0
  await Promise.all([...byHost].map(async ([host, urls]) => {
    if (!host) return
    let next = 0
    const seen = { ok: 0, dead: [], unsure: 0 }
    await Promise.all(Array.from({ length: Math.min(PER_HOST, urls.length) }, async () => {
      while (next < urls.length) {
        // A host that never answers is not asked hundreds of times.
        if (!seen.ok && !seen.dead.length && seen.unsure >= 10) { tally.unsure += urls.length - next; next = urls.length; return }
        const url = urls[next++]
        const verdict = await imageVerdict(url)
        tally[verdict]++
        if (verdict === 'dead') seen.dead.push(url)
        else seen[verdict]++
        if (verdict === 'ok') for (const p of byUrl.get(url)) settled.add(`image:${p.key}`)
        if (++n % 500 === 0) log(`photos: ${n}/${byUrl.size}`)
      }
    }))
    if (urls.length >= 20 && seen.dead.length > urls.length * 0.5) {
      problems.push({ id: `imagehost:${host}`, level: 'warn', text: `${seen.dead.length} of ${urls.length} photos on ${host} fail: the host itself may be down` })
      return
    }
    for (const url of seen.dead) {
      for (const p of byUrl.get(url)) {
        problems.push({ id: `image:${p.key}`, level: 'warn', text: `Dead photo: ${p.title}`, row: rowOf(p), slug: p.key })
      }
    }
  }))
  log(`photos: ${tally.ok} fine, ${tally.dead} dead, ${tally.unsure} could not be read`)
  return settled
}

/** { sellable, low, high } from an item page, or null when it could not be read. */
export function parseWeidian(html) {
  const m = /id="__rocker-render-inject__"[^>]*?\sdata-obj="([^"]*)"/.exec(html)
  if (!m) return null
  try {
    const data = JSON.parse(m[1].replace(/&#34;|&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))
    const model = data.result?.default_model
    const sellable = model?.item_info?.itemSellable
    if (typeof sellable !== 'boolean') return null
    const prices = Object.values(model.sku_properties?.sku || {}).map((k) => Number(k.price)).filter((n) => n > 0)
    const base = Number(model.item_info.itemLowPrice) / 100 || 0
    const listed = base ? [base, ...prices] : prices
    const real = listed.filter((n) => !isPlaceholder(n))
    const all = real.length ? real : listed
    return { sellable, low: all.length ? Math.min(...all) : 0, high: all.length ? Math.max(...all) : 0 }
  } catch {
    return null
  }
}

async function readTrending() {
  for (const site of SITES) {
    try {
      const res = await get(`${site}/api/trending`)
      if (!res.ok) continue
      const data = await res.json()
      if (data.enabled && Array.isArray(data.items)) return data.items
    } catch { /* try the next address */ }
  }
  return []
}

export function checkLost(trending, items, problems) {
  const keys = new Set(items.map((p) => p.key))
  for (const t of trending) {
    if (keys.has(t.key)) continue
    problems.push({ id: `lost:${t.key}`, level: 'warn', text: `Item with ${t.n} BUY taps in 7 days no longer has a page (${t.key}): it was removed, or its title or link was edited`, taps: t.n })
  }
}

/** Still for sale, and at the price in the sheet? The most tapped items go first, every day. */
async function checkWeidian(trending, items, all, problems) {
  const today = Math.floor(Date.now() / 86400000) % SLICES
  const taps = new Map(trending.map((t) => [t.key, t.n]))
  const byId = Map.groupBy(items.filter((p) => weidianId(p.link)), (p) => weidianId(p.link))
  const heat = (rows) => Math.max(...rows.map((p) => taps.get(p.key) || 0))
  const due = [...byId].filter(([id, rows]) => all || heat(rows) || sliceOf(id) === today).sort((a, b) => heat(b[1]) - heat(a[1]))
  const settled = new Set()
  const tally = { yes: 0, no: 0, price: 0, unread: 0 }
  let failsInARow = 0
  for (const [n, [id, rows]] of due.entries()) {
    if (failsInARow >= 8) {
      tally.unread += due.length - n
      log('Weidian stopped answering: the rest waits for the next run')
      break
    }
    let found = null
    try {
      const res = await get(`https://weidian.com/item.html?itemID=${id}`, { tries: 1 })
      if (res.ok) found = parseWeidian(await res.text())
    } catch { /* counts as unread */ }
    failsInARow = found ? 0 : failsInARow + 1
    if (!found) tally.unread++
    else {
      tally[found.sellable ? 'yes' : 'no']++
      for (const p of rows) {
        const t = taps.get(p.key)
        const add = (kind, text) => problems.push({ id: `${kind}:${p.key}`, level: 'warn', text: `${text}${t ? ` (${t} taps this week)` : ''}: ${p.title}`, row: rowOf(p), slug: p.key, taps: t })
        settled.add(`sale:${p.key}`)
        if (!found.sellable) {
          add('sale', 'Not for sale on Weidian')
          continue
        }
        settled.add(`diff:${p.key}`)
        const gap = priceDifference(sheetPrice(p.price).cny, found)
        if (gap) {
          tally.price++
          add('diff', gap)
        }
      }
    }
    if ((n + 1) % 100 === 0) log(`Weidian: ${n + 1}/${due.length}`)
    await sleep(WEIDIAN_PAUSE_MS)
  }
  log(`Weidian: ${tally.yes} for sale, ${tally.no} not, ${tally.unread} could not be read, ${tally.price} rows with another price`)
  return settled
}

// ------------------------------------------------------- memory & reporting

/**
 * What is new, what is fixed, and what to remember. A known problem that this
 * run did not look at again (a photo from another slice, a page that could not
 * be read) stays known instead of being announced as fixed.
 */
export function compare(known, problems, { looked, keys, settled }) {
  const now = Object.fromEntries(problems.map((p) => [p.id, p]))
  const next = {}
  const fresh = []
  const fixed = []
  for (const p of Object.values(now)) {
    if (!known[p.id]) fresh.push(p)
    if (p.once) continue // an event, not a state: told once, never "fixed"
    next[p.id] = { ...p, since: known[p.id]?.since || new Date().toISOString() }
  }
  for (const [id, p] of Object.entries(known)) {
    if (now[id]) continue
    const kind = id.split(':')[0]
    const gone = p.slug && keys && !keys.has(p.slug)
    const answered = ['image', 'sale', 'diff'].includes(kind) ? settled.has(id) : looked.has(kind)
    if (gone || answered) fixed.push(p)
    else next[id] = p
  }
  return { next, fresh, fixed }
}

const clean = (t) => t.replace(/[\[\]*_`~|<>@]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150)

export function buildPost({ fresh, fixed, open, count }) {
  const sheet = process.env.SHEET_ID
  const line = (p) => {
    const where = p.row ? (sheet ? ` · [row ${p.row}](https://docs.google.com/spreadsheets/d/${sheet}/edit#range=B${p.row})` : ` · row ${p.row}`) : ''
    return `• ${clean(p.text)}${where}`
  }
  const list = (title, rows, max) => {
    if (!rows.length) return ''
    let out = `**${title} (${rows.length})**`
    let shown = 0
    for (const p of rows) {
      if (shown === 15 || out.length + line(p).length > max) break
      out += `\n${line(p)}`
      shown++
    }
    return out + (shown < rows.length ? `\n…and ${rows.length - shown} more, all in the attached file` : '')
  }
  const down = fresh.some((p) => p.level === 'down')
  const sorted = fresh.toSorted((a, b) => (b.level === 'down') - (a.level === 'down') || (b.taps || 0) - (a.taps || 0))
  return {
    username: 'Sea Watch',
    allowed_mentions: { parse: [] },
    embeds: [{
      title: down ? '🔴 Something is down' : fresh.length ? '🟠 New problems' : '🟢 Fixed',
      color: down ? 0xe5484d : fresh.length ? 0xf5a524 : 0x30a46c,
      description: [list('New', sorted, 2600), list('Fixed', fixed, 900)].filter(Boolean).join('\n\n'),
      footer: { text: `${count ? `${count} items · ` : ''}${open} open problem${open === 1 ? '' : 's'}` },
    }],
  }
}

const csvCell = (v) => {
  const s = String(v ?? '')
  // A leading = + - @ would run as a formula when the file is opened in a spreadsheet.
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`
}
export const toCsv = (problems) =>
  '\ufeff' + [['row', 'problem', 'since'], ...problems.map((p) => [p.row || '', p.text, (p.since || '').slice(0, 10)])]
    .map((r) => r.map(csvCell).join(',')).join('\n')

export async function sendDiscord(webhook, post, csv) {
  const form = new FormData()
  form.set('payload_json', JSON.stringify(post))
  form.set('files[0]', new Blob([csv], { type: 'text/csv' }), 'open-problems.csv')
  const res = await get(`${webhook}?wait=true`, { method: 'POST', body: form, tries: 4 })
  if (!res.ok) throw new Error(`Discord answered ${res.status}: ${(await res.text()).slice(0, 200)}`)
}

async function readState() {
  try {
    return JSON.parse(await readFile(STATE_FILE, 'utf8'))
  } catch (err) {
    if (err.code !== 'ENOENT') log(`state file unreadable, starting fresh (${err.message})`)
    return {}
  }
}

async function main(args) {
  const dry = args.includes('--dry-run')
  const unknown = args.filter((a) => !['--auto', '--quick', '--dry-run', '--all-images', '--all'].includes(a))
  if (unknown.length) throw new Error(`Unknown option ${unknown.join(' ')}`)

  const state = await readState()
  // Scheduled runs are often late or skipped, so the daily check can't depend on one exact start time.
  const today = new Date().toISOString().slice(0, 10)
  const quick = args.includes('--quick') || (args.includes('--auto') && state.fullDay === today)
  let fullDay = state.fullDay
  const problems = []
  const looked = new Set(['site', 'catalogue'])
  let settled = new Set()
  let count = state.count
  const items = await checkSites(problems)
  if (items) {
    count = checkCount(items, state, problems)
    log(`${items.length} items`)
    if (!quick) {
      checkRows(items, problems)
      for (const k of ['price', 'rate', 'category', 'noimage', 'date', 'aff', 'copy', 'stale', 'imagehost']) looked.add(k)
      const trending = await readTrending()
      if (trending.length) {
        looked.add('lost')
        checkLost(trending, items, problems)
      }
      const all = args.includes('--all')
      const first = new Set(trending.map((t) => t.key))
      const [sale, images] = await Promise.all([
        checkWeidian(trending, items, all, problems),
        checkImages(items, { all: all || args.includes('--all-images'), first }, problems),
      ])
      settled = new Set([...sale, ...images])
      fullDay = today
    }
  }

  const { next, fresh, fixed } = compare(state.problems || {}, problems, {
    looked, settled, keys: items ? new Set(items.map((p) => p.key)) : null,
  })
  const open = Object.values(next)
  log(`${fresh.length} new, ${fixed.length} fixed, ${open.length} open`)
  for (const p of fresh) console.log(`  NEW   ${p.row ? `row ${p.row}  ` : ''}${p.text}`)
  for (const p of fixed) console.log(`  FIXED ${p.row ? `row ${p.row}  ` : ''}${p.text}`)

  const webhook = process.env.SEA_WATCH_WEBHOOK
  if (fresh.length || fixed.length) {
    const post = buildPost({ fresh, fixed, open: open.length, count: items?.length })
    if (dry) console.log(JSON.stringify(post, null, 2))
    else if (webhook) await sendDiscord(webhook, post, toCsv(open))
    else log('SEA_WATCH_WEBHOOK is not set: nothing sent')
  }
  // Saved after sending: if Discord fails, the next run announces it again.
  if (!dry) {
    await writeFile(`${STATE_FILE}.tmp`, JSON.stringify({ count, fullDay, problems: next }))
    await rename(`${STATE_FILE}.tmp`, STATE_FILE)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(`sea-watch failed: ${err.message}`)
    process.exitCode = 1
  })
}
