/**
 * The checks that ask other servers. Each adds problems:
 *   { id, level: 'down' | 'warn', text, row?, slug?, taps?, paste?, mark? }
 * and returns which known problems it was able to look at again.
 */
import { get, log, sleep } from './net.mjs'
import { normalise, parseWeidian, priceDifference, isPlaceholder, priceText, rowOf, sheetPrice, weidianId } from './catalogue.mjs'

/** Pauses, in one place so the tests can shorten them. */
export const pace = { recheckMs: 45000, weidianMs: 1500, imageMs: 1500, trendingMs: 3000 }

const PER_HOST = 5
/** Every item is looked at about once in this many days; popular and new ones sooner. */
const ROUND_DAYS = 7
const MAX_FAILS_IN_A_ROW = 8

/** Twice, some time apart, before anything is called down: one hiccup is not an outage. */
async function twice(attempt) {
  try {
    return await attempt()
  } catch {
    await sleep(pace.recheckMs)
    return attempt()
  }
}

/** Every address loads, and the catalogue comes from the first one that has it. Resolves to the items or null. */
export async function checkSites(sites, problems) {
  const read = async (site) => {
    const { res, body } = await get(`${site}/api/catalogue`, { timeout: 45000, read: 'json' })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const items = normalise(body)
    if (!items.length) throw new Error('empty')
    return items
  }
  const answers = await Promise.all(sites.map(async (site, i) => {
    const name = new URL(site).hostname
    try {
      await twice(async () => {
        const { res, body } = await get(`${site}/`, { read: 'text' })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        if (!/<html/i.test(body)) throw new Error('not a web page')
      })
    } catch (err) {
      problems.push({ id: `site:${name}`, level: 'down', text: `${name} does not load (${err.message})` })
    }
    if (i > 0) return null
    try {
      return await twice(() => read(site))
    } catch (err) {
      problems.push({ id: `catalogue:${name}`, level: 'down', text: `The catalogue on ${name} does not load (${err.message})` })
      return null
    }
  }))
  if (answers[0]) return answers[0]
  for (const site of sites.slice(1)) {
    try {
      return await read(site)
    } catch (err) {
      const name = new URL(site).hostname
      problems.push({ id: `catalogue:${name}`, level: 'down', text: `The catalogue on ${name} does not load (${err.message})` })
    }
  }
  return null
}

/** Most tapped items of the week, [{ key, n }], or null when the site can't tell. */
export async function readTrending(sites) {
  // The site answers "enabled: false" for a moment whenever its database is slow, so one such answer means nothing.
  for (const [n, site] of [...sites, ...sites, ...sites].entries()) {
    if (n) await sleep(pace.trendingMs)
    try {
      const { res, body } = await get(`${site}/api/trending`, { read: 'json' })
      if (res.ok && body?.enabled && Array.isArray(body.items)) {
        return body.items.filter((t) => t && typeof t.key === 'string' && t.n > 0)
      }
    } catch { /* try the next address */ }
  }
  return null
}

/**
 * What to look at now: everything, or the urgent ones plus those not looked at
 * for the longest time. Going by the last look, not by the calendar, means a
 * skipped day delays a check by a day instead of by a week.
 */
export function pickDue(entries, { all, only, urgent, lastLook }) {
  const oldest = entries.toSorted((a, b) => lastLook(a) - lastLook(b))
  if (all) return oldest
  if (only) return oldest.filter(urgent)
  const share = Math.ceil(entries.length / ROUND_DAYS)
  return [...oldest.filter(urgent), ...oldest.filter((e) => !urgent(e)).slice(0, share)]
}

/** 'ok', 'dead' (the host says so, twice) or 'unsure' (blocked, slow: never reported). */
export async function imageVerdict(url) {
  if (!/^https?:\/\//i.test(url)) return 'unsure'
  for (let n = 0; n < 2; n++) {
    if (n) await sleep(pace.imageMs)
    try {
      // The first bytes are enough; GET because some hosts answer HEAD wrongly.
      const res = await get(url, { tries: 2, timeout: 15000, headers: { Range: 'bytes=0-1023', Accept: 'image/*' } })
      const type = res.headers.get('content-type') || ''
      await res.body?.cancel()
      if (res.ok && (!type || /^image\/|octet-stream/i.test(type))) return 'ok'
      const saysDead = res.status === 404 || res.status === 410 || (res.ok && /^text\/html/i.test(type))
      if (!saysDead) return 'unsure'
    } catch {
      return 'unsure'
    }
  }
  return 'dead'
}

const hostOf = (url) => {
  try { return new URL(url).hostname } catch { return '' }
}

/** onLook(key) is called for every item whose photo got a clear answer. */
export async function checkImages(items, { all, only, urgent, lastLook, onLook }, problems) {
  const byUrl = Map.groupBy(items.filter((p) => p.image), (p) => p.image)
  const due = pickDue([...byUrl], {
    all, only,
    urgent: ([, rows]) => rows.some((p) => urgent.has(p.key)),
    lastLook: ([, rows]) => Math.min(...rows.map((p) => lastLook(p.key))),
  })
  const byHost = Map.groupBy(due.map(([url]) => url), hostOf)
  const settled = new Set()
  const tally = { ok: 0, dead: 0, unsure: 0 }
  let done = 0
  await Promise.all([...byHost].map(async ([host, urls]) => {
    if (!host) { tally.unsure += urls.length; return }
    const dead = []
    let ok = 0
    let unsure = 0
    let next = 0
    await Promise.all(Array.from({ length: Math.min(PER_HOST, urls.length) }, async () => {
      while (next < urls.length) {
        // A host that never answers is not asked hundreds of times.
        if (!ok && !dead.length && unsure >= 10) return
        const url = urls[next++]
        const verdict = await imageVerdict(url)
        if (verdict === 'dead') dead.push(url)
        else if (verdict === 'ok') {
          ok++
          for (const p of byUrl.get(url)) { settled.add(`image:${p.key}`); onLook(p.key) }
        } else unsure++
        if (++done % 500 === 0) log(`photos: ${done}/${due.length}`)
      }
    }))
    tally.ok += ok
    tally.dead += dead.length
    tally.unsure += urls.length - ok - dead.length
    if (ok || dead.length) settled.add(`blind:${host}`)
    else if (urls.length >= 10) {
      problems.push({ id: `blind:${host}`, level: 'warn', text: `Photos on ${host} can't be checked: it refuses or doesn't answer Sea Watch` })
    }
    if (urls.length >= 20 && dead.length > urls.length * 0.5) {
      problems.push({ id: `imagehost:${host}`, level: 'warn', text: `${dead.length} of ${urls.length} photos on ${host} fail: the host itself may be down` })
      return
    }
    settled.add(`imagehost:${host}`)
    for (const url of dead) {
      for (const p of byUrl.get(url)) {
        onLook(p.key)
        problems.push({ id: `image:${p.key}`, level: 'warn', text: `Dead photo: ${p.title}`, row: rowOf(p), slug: p.key })
      }
    }
  }))
  log(`photos: ${tally.ok} fine, ${tally.dead} dead, ${tally.unsure} could not be read`)
  return settled
}

/**
 * Still for sale, and at the price in the sheet? One page at a time, the most
 * tapped items first. onLook(key) is called for every item that was read.
 */
export async function checkWeidian(items, { all, only, urgent, taps, lastLook, onLook, rate, deadline }, problems) {
  const byId = Map.groupBy(items.filter((p) => weidianId(p.link)), (p) => weidianId(p.link))
  const heat = ([, rows]) => Math.max(...rows.map((p) => taps.get(p.key) || 0))
  const due = pickDue([...byId], {
    all, only,
    urgent: ([, rows]) => rows.some((p) => urgent.has(p.key)),
    lastLook: ([, rows]) => Math.min(...rows.map((p) => lastLook(p.key))),
  }).sort((a, b) => heat(b) - heat(a)) // stable: equal heat keeps the oldest look first
  const settled = new Set()
  const tally = { yes: 0, no: 0, price: 0, unread: 0 }
  let fails = 0
  for (const [n, [id, rows]] of due.entries()) {
    if (fails >= MAX_FAILS_IN_A_ROW || Date.now() > deadline) {
      tally.unread += due.length - n
      log(fails ? 'Weidian stopped answering: the rest waits for the next run' : 'Out of time: the rest waits for the next run')
      break
    }
    let found = null
    try {
      const { res, body } = await get(`https://weidian.com/item.html?itemID=${id}`, { tries: 1, read: 'text' })
      if (res.ok) found = parseWeidian(body)
    } catch { /* counts as unread */ }
    fails = found ? 0 : fails + 1
    if (!found) tally.unread++
    else {
      tally[found.sellable ? 'yes' : 'no']++
      for (const p of rows) {
        const t = taps.get(p.key)
        const add = (kind, text, more) => problems.push({
          id: `${kind}:${p.key}`, level: 'warn', text: `${text}${t ? ` (${t} taps this week)` : ''}: ${p.title}`, row: rowOf(p), slug: p.key, taps: t, ...more,
        })
        onLook(p.key)
        settled.add(`sale:${p.key}`)
        if (!found.sellable) {
          add('sale', 'Not for sale on Weidian')
          continue
        }
        settled.add(`diff:${p.key}`)
        const gap = priceDifference(sheetPrice(p.price).cny, found)
        if (gap) {
          tally.price++
          add('diff', gap, { mark: found.low, range: { low: found.low, high: found.high }, ...(isPlaceholder(found.low) ? {} : { paste: priceText(found.low, rate) }) })
        }
      }
    }
    if ((n + 1) % 100 === 0) log(`Weidian: ${n + 1}/${due.length}`)
    if (n < due.length - 1) await sleep(pace.weidianMs * 2 ** Math.min(fails, 4))
  }
  const read = tally.yes + tally.no
  if (read) settled.add('blind:weidian')
  else if (tally.unread >= MAX_FAILS_IN_A_ROW) {
    problems.push({ id: 'blind:weidian', level: 'warn', text: 'Weidian pages can\'t be read, so prices and sold-out items are not being checked' })
  }
  log(`Weidian: ${tally.yes} for sale, ${tally.no} not, ${tally.unread} could not be read, ${tally.price} rows with another price`)
  return settled
}
