/** What changed since the last run, and the Discord posts about it. */
import { get } from './net.mjs'
import { innerUrl } from './catalogue.mjs'

/** Problems of these kinds are only looked at item by item (or host by host), so "absent" doesn't mean "fixed". */
const ONE_BY_ONE = new Set(['image', 'imagehost', 'sale', 'diff', 'blind'])
/** Ends by itself (a week passes): nobody fixed anything, so nothing is announced. */
const ENDS_QUIETLY = new Set(['lost'])
/** A known price difference is news again once the shop's price moved by this share. */
const PRICE_MOVED = 0.1

export const kindOf = (id) => id.split(':')[0]

/**
 * What is new, what is fixed, and what to remember.
 *   looked   kinds that were checked completely
 *   added    keys of the items that were not there last time
 *   settled  ids of one-by-one problems that got a clear answer
 *   keys     keys of all items, or null when the catalogue wasn't read
 * A known problem that this run could not look at again stays known instead of
 * being announced as fixed.
 */
export function compare(known, problems, { looked, keys, settled, added = new Set() }) {
  const now = new Map(problems.map((p) => [p.id, p]))
  const next = {}
  const fresh = []
  const fixed = []
  const moved = new Map() // same kind of problem on the same row, under a new item key
  for (const [id, p] of Object.entries(known)) {
    if (now.has(id)) continue
    const kind = kindOf(id)
    const gone = p.slug && keys && !keys.has(p.slug)
    if (gone) moved.set(`${kind}:${p.row}`, p)
    else if (!(ONE_BY_ONE.has(kind) ? settled.has(id) : looked.has(kind))) next[id] = p
    else if (!ENDS_QUIETLY.has(kind)) fixed.push(p)
  }
  for (const p of now.values()) {
    const twin = added.has(p.slug) ? `${kindOf(p.id)}:${p.row}` : ''
    // Editing a title gives the item a new key: that is the same problem, not a fixed one and a new one.
    const before = known[p.id] || moved.get(twin)
    if (!known[p.id]) moved.delete(twin)
    const jumped = before?.mark && p.mark && Math.abs(p.mark / before.mark - 1) >= PRICE_MOVED
    if (!before) fresh.push(p)
    else if (jumped) fresh.push({ ...p, text: `Price moved again, was ￥${before.mark}. ${p.text}` })
    next[p.id] = { ...p, since: before?.since || new Date().toISOString() }
    // Measured from the last announcement, so a price that creeps up a little every day is noticed too.
    if (before?.mark && p.mark && !jumped) next[p.id].mark = before.mark
  }
  for (const p of moved.values()) fixed.push({ ...p, text: `Row removed or replaced. ${p.text}` })
  return { next, fresh, fixed }
}

const clean = (t) => t.replace(/[\[\]*_`~|<>@\\]/g, ' ').replace(/:\/\//g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150)

const byUrgency = (a, b) => (b.level === 'down') - (a.level === 'down') || (b.taps || 0) - (a.taps || 0)

function bullet(p, sheetId) {
  const link = p.row && sheetId ? ` · [row ${p.row}](https://docs.google.com/spreadsheets/d/${sheetId}/edit#range=B${p.row})` : ''
  return `• ${clean(p.text)}${link || (p.row ? ` · row ${p.row}` : '')}`
}

function list(title, rows, max, sheetId) {
  if (!rows.length) return ''
  let out = `**${title} (${rows.length})**`
  let shown = 0
  for (const p of rows) {
    const line = bullet(p, sheetId)
    if (shown === 15 || out.length + line.length > max) break
    out += `\n${line}`
    shown++
  }
  return out + (shown < rows.length ? `\n…and ${rows.length - shown} more` : '')
}

const message = (title, color, description, footer) => ({
  username: 'Sea Watch',
  allowed_mentions: { parse: [] },
  embeds: [{ title, color, description, footer: { text: footer } }],
})

const openText = (open, count) => `${count ? `${count} items · ` : ''}${open} open problem${open === 1 ? '' : 's'}`

export function buildPost({ fresh, fixed, open, count, sheetId }) {
  const down = fresh.some((p) => p.level === 'down')
  const [title, color] = down ? ['🔴 Something is down', 0xe5484d] : fresh.length ? ['🟠 New problems', 0xf5a524] : ['🟢 Fixed', 0x30a46c]
  const text = [list('New', fresh.toSorted(byUrgency), 2600, sheetId), list('Fixed', fixed, 900, sheetId)].filter(Boolean).join('\n\n')
  return message(title, color, text, openText(open, count))
}

const KIND_NAMES = {
  diff: 'price differs from Weidian', sale: 'not for sale on Weidian', image: 'dead photo', price: 'no price', rate: 'yuan and dollars don\'t match',
  category: 'no category', noimage: 'no photo', date: 'no date', copy: 'exact copy', lost: 'popular item without a page',
}

/** Once a week: what is still open, the most tapped first. Also shows that Sea Watch is alive. */
export function buildDigest({ open, count, before, sheetId }) {
  const kinds = Map.groupBy(open, (p) => KIND_NAMES[kindOf(p.id)] || 'other')
  const totals = [...kinds].sort((a, b) => b[1].length - a[1].length).map(([name, rows]) => `${rows.length} ${name}`).join('\n')
  const change = before === undefined ? '' : open.length === before ? ', same as last week' : `, ${Math.abs(open.length - before)} ${open.length < before ? 'fewer' : 'more'} than last week`
  const top = open.filter((p) => p.taps).toSorted(byUrgency)
  const text = open.length
    ? [`**${open.length} open${change}**\n${totals}`, list('Fix these first, people tap BUY on them', top, 2400, sheetId)].filter(Boolean).join('\n\n')
    : 'Nothing is wrong.'
  return message('📋 Weekly summary', 0x3e63dd, text, openText(open.length, count))
}

const csvCell = (v) => {
  const s = String(v ?? '')
  // A leading = + - @ or tab would run as a formula when the file is opened in a spreadsheet.
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`
}

/** Everything open, most tapped first, with what is needed to fix it: the new price cell and both pages. */
export function toCsv(open, items = new Map(), site = '') {
  const rows = open.toSorted(byUrgency).map((p) => {
    const item = items.get(p.slug)
    return [p.row || '', p.text, p.taps || '', p.paste || '', item ? innerUrl(item.link) : '', item && site ? `${site}/item/item-${item.key}` : '', (p.since || '').slice(0, 10)]
  })
  const head = ['row', 'problem', 'taps this week', 'new price for column G', 'shop page', 'page on our site', 'since']
  return '\ufeff' + [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
}

/** The webhook with ?wait=true, so Discord confirms the message. Never puts the address in an error. */
export function webhookUrl(webhook) {
  let url
  try { url = new URL(webhook.trim()) } catch { throw new Error('SEA_WATCH_WEBHOOK is not a web address') }
  const local = ['127.0.0.1', 'localhost'].includes(url.hostname)
  const discord = url.protocol === 'https:' && /^(\w+\.)?discord(app)?\.com$/.test(url.hostname) && url.pathname.startsWith('/api/')
  if (!local && !discord) throw new Error('SEA_WATCH_WEBHOOK is not a Discord webhook address')
  url.searchParams.set('wait', 'true')
  return url.href
}

export async function sendDiscord(webhook, post, csv) {
  const form = new FormData()
  form.set('payload_json', JSON.stringify(post))
  if (csv) form.set('files[0]', new Blob([csv], { type: 'text/csv' }), 'open-problems.csv')
  const { res, body } = await get(webhookUrl(webhook), { method: 'POST', body: form, tries: 4, read: 'text' })
  if (!res.ok) throw new Error(`Discord answered ${res.status}: ${body.slice(0, 200)}`)
}
