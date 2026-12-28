import { inBrand, type Product } from './data'
import { itemPath } from './item-key'
import { parsePrice } from './price'
import { linkUrl } from './site'
import { brusselsDay } from './weeks'

/** Items listed in one post; the rest is behind the "See all" link. */
const LISTED = 20
/** Roles pinged in one post, so the message stays under Discord's 2,000 characters. */
const MAX_ROLES = 40

/**
 * Brand → Discord role, from the DROP_ALERT_ROLES environment variable:
 * "RICK OWENS=123456789012345678, CHROME HEARTS=234567890123456789".
 * Brands are written like the site's Brand chips; "ALL" is pinged for every drop.
 */
export function parseRoles(value: string | undefined): Map<string, string> {
  const roles = new Map<string, string>()
  for (const part of (value ?? '').split(/[,\n]/)) {
    const m = /^\s*(.+?)\s*=\s*(\d{17,20})\s*$/.exec(part)
    if (m) roles.set(m[1].toUpperCase(), m[2])
  }
  return roles
}

/** The Brussels calendar day before `now`, "YYYY-MM-DD". */
export function dayBefore(now: Date): string {
  const noon = new Date(`${brusselsDay(now)}T12:00:00Z`)
  return new Date(noon.getTime() - 86400000).toISOString().slice(0, 10)
}

/** Items added on a Brussels calendar day. */
export function addedOn(items: Product[], day: string): Product[] {
  return items.filter((p) => {
    const ts = new Date(p.date_added)
    return !Number.isNaN(ts.getTime()) && brusselsDay(ts) === day
  })
}

/** Discord markdown: keep titles from breaking the [title](link) syntax. */
export function cleanTitle(text: string, max = 70): string {
  const t = text.replace(/[\[\]()*_`~|>]/g, ' ').replace(/\s+/g, ' ').trim()
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`
}

function line(p: Product): string {
  const { usd, cny } = parsePrice(p.price)
  const price = [/\d/.test(usd) ? usd : '', cny ?? ''].filter(Boolean).join(' / ')
  return `[${cleanTitle(p.title)}](${linkUrl(itemPath(p))})${price ? ` · ${price}` : ''}`
}

/** The Discord post for a day's new items, pinging only the roles of brands that are in it. */
export function buildDropPost(items: Product[], roles: Map<string, string>) {
  const hits = [...roles].filter(([brand]) => items.some((p) => inBrand(p, brand))).slice(0, MAX_ROLES)
  const ids = [...new Set(hits.map(([, id]) => id))]
  // Brands with a role come first, so whoever is pinged sees their item in the list.
  const pinged = (p: Product) => hits.some(([brand]) => brand !== 'ALL' && inBrand(p, brand))
  const ordered = [...items.filter(pinged), ...items.filter((p) => !pinged(p))]

  let description = ''
  for (const p of ordered.slice(0, LISTED)) {
    const next = `${description}• ${line(p)}\n`
    if (next.length > 3800) break // Discord allows 4,096
    description = next
  }
  description += `\n👉 **[See all new finds](${linkUrl('/latest')})**`

  const headline = `**${items.length} new ${items.length === 1 ? 'find' : 'finds'} on the site** 🌊`
  return {
    username: 'Fashion Sea',
    avatar_url: linkUrl('/icon.png'),
    content: [...ids.map((id) => `<@&${id}>`), headline].join(' '),
    // Only these roles can be pinged: never @everyone/@here or anyone named in a title.
    allowed_mentions: { parse: [] as string[], roles: ids },
    embeds: [{ title: 'NEW DROPS', url: linkUrl('/latest'), color: 0x51c0e3, description }],
  }
}
