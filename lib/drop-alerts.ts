import { ASIAN_BRANDS, namesBigBrand } from './brands'
import { brandPath } from './brand-path'
import type { Product } from './data'
import { itemPath } from './item-key'
import { parsePrice } from './price'
import { linkUrl } from './site'
import { brusselsDay } from './weeks'

/** Items drawn on the poster and listed under it. */
export const FEATURED = 8

/**
 * The role pinged with every drop, from the DROP_ALERT_ROLES environment
 * variable: "ALL=123456789012345678".
 */
export function parseRole(value: string | undefined): string | null {
  return /(?:^|[,\n])\s*ALL\s*=\s*(\d{17,20})\s*(?:$|[,\n])/i.exec(value ?? '')?.[1] ?? null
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

/** Labels under the ASIAN BRANDS chip that are not small shops selling their own designs. */
const NOT_INDEPENDENT = new Set(['THUG CLUB', 'COVERNAT', 'SMOKEDOPE2016'])

/** Titles that point at someone else's design, and things that don't belong in a public post. */
const LEAVE_OUT = new RegExp(
  `\\b(${[
    'replica', 'reps?', 'inspired', 'lookalike', 'dupe', '1:1',
    'taxi driver', 'sonic', 'disney', 'marvel', 'hello kitty', 'sanrio', 'pokemon', 'anime', 'asuka', 'chainsaw', 'kitty', 'che',
    'boxers?', 'briefs', 'underwear', 'fuck\\w*', 'bitch\\w*', 'nude', 'porn\\w*',
  ].join('|')})\\b`,
  'i',
)

/**
 * Items that may be promoted on Discord: only small independent labels that
 * sell their own designs (the ASIAN BRANDS chip). Discord bans servers that
 * promote counterfeits, so anything naming a designer or big brand stays out
 * of the picture, the list and the count.
 */
export function promotable(items: Product[]): Product[] {
  return items.filter(
    (p) =>
      p.brand === ASIAN_BRANDS &&
      p.style === 'ASIAN BRANDS' &&
      !NOT_INDEPENDENT.has(p.label ?? '') &&
      !namesBigBrand(p.title) &&
      !LEAVE_OUT.test(p.title),
  )
}

/** Discord markdown: keep titles from breaking the [title](link) syntax. */
export function cleanTitle(text: string, max = 70): string {
  const t = text.replace(/[\[\]()*_`~|>]/g, ' ').replace(/\s+/g, ' ').trim()
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`
}

/** "$108", or '' when the sheet has no dollar price. */
export function dollars(p: Product): string {
  const n = Number(/\$\s*([\d.]+)/.exec(parsePrice(p.price).usd)?.[1])
  return n > 0 ? `$${Math.round(n)}` : ''
}

const message = (content: string, roles: string[]) => ({
  username: 'Fashion Sea',
  avatar_url: linkUrl('/icon.png'),
  content,
  // Only this role can be pinged: never @everyone/@here or anyone named in a title.
  allowed_mentions: { parse: [] as string[], roles },
})

/**
 * The post: ping, poster, and the poster's items by number (`featured` is in
 * poster order). `poster` is the attached file's name, null without a picture.
 */
export function buildDropPost(total: number, featured: Product[], role: string | null, poster: string | null) {
  const headline = `**${total} new ${total === 1 ? 'find' : 'finds'} just landed** 🌊`
  const url = linkUrl(brandPath(ASIAN_BRANDS))
  const lines = featured.map((p, i) => {
    const price = dollars(p)
    return `**${i + 1}.** [${cleanTitle(p.title)}](${linkUrl(itemPath(p))})${price ? ` **${price}**` : ''}`
  })
  const more = total > featured.length ? `See all ${total} on the site` : 'See them on the site'
  return {
    ...message(role ? `<@&${role}> ${headline}` : headline, role ? [role] : []),
    embeds: [
      {
        title: 'NEW DROPS',
        url,
        color: 0x00c3e3,
        description: `${lines.join('\n')}\n\n👉 **[${more}](${url})**`,
        ...(poster ? { image: { url: `attachment://${poster}` } } : {}),
      },
    ],
  }
}

/** Second message of a big day, right under the first: the pictures of every item. Pings nobody. */
export function buildSheetsPost(total: number) {
  return message(`**All ${total}, with prices** (tap a picture to zoom in)`, [])
}
