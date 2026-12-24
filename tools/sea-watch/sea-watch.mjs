#!/usr/bin/env node
/**
 * Fashion Sea · Sea Watch
 * =======================
 * Watches the site and the catalogue, and posts to a private Discord channel
 * when something breaks or gets fixed, plus one summary a week. Node 22+, no
 * packages. README.md explains what it checks and how to set it up.
 *
 *   node sea-watch.mjs --auto         the first run of each day (UTC) is a full one, later ones are quick
 *   node sea-watch.mjs --quick        site, every row, and the shop page and photo of new or broken items
 *   node sea-watch.mjs                also photos and Weidian pages: popular items, and a seventh of the rest
 *   node sea-watch.mjs --all-images   same, with every photo now
 *   node sea-watch.mjs --all          every photo and every Weidian page now (about 1.5 hours)
 *   add --dry-run                     print the Discord posts, send and save nothing
 *
 * Environment: see .env.example.
 */
import { realpathSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { log } from './lib/net.mjs'
import { ROW_KINDS, checkLost, checkRows, priceDifference, sheetPrice, sheetRate } from './lib/catalogue.mjs'
import { checkImages, checkSites, checkWeidian, readTrending } from './lib/checks.mjs'
import { buildDigest, buildPost, compare, sendDiscord, toCsv, webhookUrl } from './lib/report.mjs'
import { readState, rememberItems, writeState } from './lib/state.mjs'

const OPTIONS = ['--auto', '--quick', '--dry-run', '--all-images', '--all']
const DAY_MS = 86400000
/** A catalogue that loses more than this share of its items at once is treated as broken... */
const MAX_DROP = 0.03
/** ...until it has stayed that size for this long. */
const ACCEPT_DROP_MS = DAY_MS
/** A quick run looks at this many new items at most; the rest waits for the full one. */
const MAX_NEW = 60
/** GitHub stops the job at 150 minutes and would lose the results. */
const TIME_BUDGET_MS = 120 * 60000

/**
 * A sudden drop usually means a half-loaded sheet. Returns true while the
 * catalogue is not to be trusted; `problems` then says so.
 */
export function checkDrop(count, state, problems, now = Date.now()) {
  const before = state.count || 0
  if (!before || count >= before * (1 - MAX_DROP)) return false
  const since = Date.parse(state.problems.count?.since)
  if (now - since >= ACCEPT_DROP_MS) return false
  problems.push({ id: 'count', level: 'down', text: `The catalogue fell from ${before} to ${count} items` })
  return true
}

/** The Monday of that week, "2026-12-21". */
export const weekOf = (date) => new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY_MS).toISOString().slice(0, 10)

export async function main(args, env = process.env, now = new Date()) {
  const unknown = args.filter((a) => !OPTIONS.includes(a))
  if (unknown.length) throw new Error(`Unknown option ${unknown.join(' ')}`)
  const dry = args.includes('--dry-run')
  const all = args.includes('--all')
  const sites = (env.SITES || 'https://www.fashionsea.online,https://v0-fashionsea.vercel.app')
    .split(',').map((s) => s.trim().replace(/\/+$/, '')).filter(Boolean)
  const file = env.STATE_FILE || 'sea-watch-state.json'
  const webhook = env.SEA_WATCH_WEBHOOK
  const sheetId = /^[\w-]+$/.test(env.SHEET_ID || '') ? env.SHEET_ID : ''
  if (webhook) webhookUrl(webhook) // a wrong address should fail now, not after the checks

  const state = await readState(file)
  const today = now.toISOString().slice(0, 10)
  const day = Math.floor(now.getTime() / DAY_MS)
  // Scheduled runs are often late or skipped, so the full check can't depend on one exact start time.
  const quick = args.includes('--quick') || (args.includes('--auto') && state.fullDay === today)
  let items = null
  let byKey = new Map()

  const send = async (post) => {
    if (dry) console.log(JSON.stringify(post, null, 2))
    else if (webhook) await sendDiscord(webhook, post, toCsv(Object.values(state.problems), byKey, sites[0]))
    else log('SEA_WATCH_WEBHOOK is not set: nothing sent')
  }
  /** Announces what changed, then saves. In that order: if Discord fails, the next run announces it again. */
  const report = async (problems, looked, settled = new Set(), added = new Set()) => {
    const { next, fresh, fixed } = compare(state.problems, problems, { looked: new Set(looked), settled, added, keys: items && new Set(byKey.keys()) })
    state.problems = next
    const open = Object.keys(next).length
    log(`${fresh.length} new, ${fixed.length} fixed, ${open} open`)
    for (const p of fresh) console.log(`  NEW   ${p.row ? `row ${p.row}  ` : ''}${p.text}`)
    for (const p of fixed) console.log(`  FIXED ${p.row ? `row ${p.row}  ` : ''}${p.text}`)
    if (fresh.length || fixed.length) await send(buildPost({ fresh, fixed, open, count: items?.length, sheetId }))
    if (!dry) await writeState(file, state)
  }

  // 1. Is the site up? Told straight away: the slow checks below can take an hour.
  const siteProblems = []
  const read = await checkSites(sites, siteProblems)
  const broken = !read || checkDrop(read.length, state, siteProblems)
  // The smaller size was accepted: that alert ends without being called fixed.
  if (read && !broken && read.length < (state.count || 0) * (1 - MAX_DROP)) delete state.problems.count
  await report(siteProblems, read ? ['site', 'catalogue', 'count'] : ['site', 'catalogue'])
  if (broken) return

  // 2. Every row, and what people tap.
  items = read
  byKey = new Map(items.map((p) => [p.key, p]))
  log(`${items.length} items`)
  const past = state.items
  const problems = []
  const looked = [...ROW_KINDS]
  const settled = new Set()
  checkRows(items, problems)
  const trending = await readTrending(sites)
  if (trending) {
    settled.add('blind:trending')
    looked.push('lost')
    checkLost(trending, items, past, problems)
  } else {
    problems.push({ id: 'blind:trending', level: 'warn', text: 'Trending gives no answer, so the site hides it and popular items are not checked first' })
  }

  // A price corrected in the sheet is confirmed from the shop's last known price, without asking the shop again.
  for (const [id, p] of Object.entries(state.problems)) {
    const item = p.range && byKey.get(p.slug)
    if (item && !priceDifference(sheetPrice(item.price).cny, p.range)) settled.add(id)
  }

  // 3. Shop pages and photos: new items, sold-out items and dead photos on every run, the rest on the full one.
  const taps = new Map((trending || []).map((t) => [t.key, t.n]))
  const added = Object.keys(past).length ? items.filter((p) => !past[p.key]).map((p) => p.key) : []
  if (added.length) log(`${added.length} new or renamed items`)
  const open = Object.entries(state.problems).filter(([id, p]) => /^(sale|image):/.test(id) && byKey.has(p.slug)).map(([, p]) => p.slug)
  state.items = rememberItems(past, items, day)
  const looking = (slot) => ({
    only: quick,
    urgent: new Set(quick ? [...open, ...added.slice(0, MAX_NEW)] : [...open, ...added, ...taps.keys()]),
    lastLook: (key) => state.items[key][slot],
    onLook: (key) => { state.items[key][slot] = day },
  })
  const [sale, images] = await Promise.all([
    checkWeidian(items, { ...looking(2), all, taps, rate: sheetRate(items), deadline: Date.now() + TIME_BUDGET_MS }, problems),
    checkImages(items, { ...looking(3), all: all || args.includes('--all-images') }, problems),
  ])
  for (const id of [...sale, ...images]) settled.add(id)
  for (const p of problems) p.taps ??= taps.get(p.slug)
  state.count = items.length
  if (!quick) state.fullDay = today
  await report(problems, looked, settled, new Set(added))

  // 4. Once a week, what is still open. The first week only starts the count.
  const week = weekOf(now)
  if (quick || state.digest?.week === week) return
  const left = Object.values(state.problems)
  if (state.digest) await send(buildDigest({ open: left, count: items.length, before: state.digest.open, sheetId }))
  state.digest = { week, open: left.length }
  if (!dry) await writeState(file, state)
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(`sea-watch failed: ${err.message}`)
    process.exitCode = 1
  })
}
