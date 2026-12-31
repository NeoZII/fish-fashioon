import type { Product } from './data'
import { EXACT_TITLES, spellOutLabel } from './title-labels'
import { TITLE_WORDS } from './title-words'

/**
 * Tidier item names, for display only. The sheet is not changed, and an
 * item's key is made from the sheet's own title BEFORE this runs (see
 * normalizeCatalogue), so shared links, favourites and Trending keep working.
 *
 * It fixes how a name is written, never what it says: words such as
 * "inspired" or "1:1" must stay, because the Discord drop alerts filter on them.
 */

/** Spelling mistakes seen in the sheet. Keys are lower case, whole words. */
const TYPOS: Record<string, string> = {
  accessorie: 'Accessory',
  airjordan: 'Air Jordan',
  airmax: 'Air Max',
  assymetrical: 'Asymmetrical',
  attachements: 'Attachments',
  betls: 'Belts',
  earings: 'Earrings',
  embroidied: 'Embroidered',
  gabanna: 'Gabbana',
  irresistable: 'Irresistible',
  leaopard: 'Leopard',
  lightblue: 'Light Blue',
  longlseeve: 'Longsleeve',
  navyblue: 'Navy Blue',
  offce: 'Office',
  realtrree: 'Realtree',
  rubgy: 'Rugby',
  starexceedened: 'STAREXCEEDEND',
  startexceedend: 'STAREXCEEDEND',
  tshirt: 'T-Shirt',
  voct: 'VOTC',
  zipup: 'Zip-Up',
}

/** Small words that stay lower case inside a name that was typed in capitals. */
const SMALL = new Set(['a', 'an', 'and', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'or', 'the', 'to', 'with'])

/** Notes typed in front of the name; they move behind it, so the item comes first. */
const FRONT_NOTE =
  /^(?:[[(]\s*(best|budget|mid|chinese|english|official release|pre-?sale|restock)\s*[\])]|(best batch|budget|pre-?sale)(?=\s))\s*[-–:]?\s*/i

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
const known = (word: string) => {
  const w = word.toLowerCase().replace(/’/g, "'")
  return TITLE_WORDS.has(w) || TITLE_WORDS.has(w.replace(/'(s|re|m|t)$/, ''))
}
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** "BLACK LEATHER JACKET" → "Black Leather Jacket"; names and codes it doesn't know are left alone. */
function calmCapitals(title: string, label: string): string {
  // A label's name is never half changed: "NO E MOSEN" stays whole unless every word is ordinary.
  const words = label.split(/\s+/).filter(Boolean)
  const keep = words.length && !words.every(known) ? new RegExp(escape(label), 'i').exec(title) : null
  const from = keep?.index ?? -1
  const to = keep ? from + keep[0].length : -1

  return title.replace(/(?<![\p{L}\p{N}.&$'’])\p{Lu}[\p{Lu}'’]+(?![\p{L}\p{N}&$]|\.\p{L})/gu, (word: string, at: number) => {
    if (keep && at >= from && at < to) return word
    if (!known(word)) return word
    const lower = word.toLowerCase()
    const inside = at > 0 && /[\p{L}\p{N},)'’"”] $/u.test(title.slice(0, at)) && at + word.length < title.length
    return inside && SMALL.has(lower) ? lower : capital(word)
  })
}

/** Close a bracket that was left open, and drop one that was never opened. */
function balance(title: string): string {
  let open = 0
  let out = ''
  for (const c of title) {
    if (c === '(') open++
    if (c === ')') {
      if (!open) continue
      open--
    }
    out += c
  }
  return out + ')'.repeat(open)
}

export function tidyTitle(raw: string, label = ''): string {
  if (Object.hasOwn(EXACT_TITLES, raw)) return EXACT_TITLES[raw]

  let t = raw
    .replace(/[（【]/g, ' (')
    .replace(/[）】]/g, ') ')
    .replace(/^!BEST=BEST\]!/i, '[BEST]')
    .replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F]/gu, '')
    // The sheet's "no brand" group pasted in front of the name.
    .replace(/^OTHER (?!COLORWAYS)(?=\S)/, '')
    // First or last letter lost while typing.
    .replace(/^ld Skool/, 'Old Skool')
    .replace(/\briginals\b/, 'Originals')
    .replace(/\bOG Samb$/, 'OG Samba')
    .replace(/\bZOO MALPHAFLY\b/i, 'Zoom Alphafly')
    .replace(/\s*\bNOTE SIZE IN ORDER!?/i, '')
    // Old prices: the real one is shown under the name.
    .replace(/\s*\(\$\d+(?:\.\d+)?\)/g, '')
    .trim()

  // "Bulldozer Boots Low)" → "Bulldozer Boots (Low)"
  if (!t.includes('(')) t = t.replace(/ (\S+)\)$/, ' ($1)')

  const note = FRONT_NOTE.exec(t)
  if (note && t.length > note[0].length) {
    const text = (note[1] ?? note[2]).split(' ').map(capital).join(' ')
    t = t.slice(note[0].length)
    if (!new RegExp(`\\b${escape(text)}\\b`, 'i').test(t)) t = `${t.trim()} (${text})`
  }

  t = t
    .replace(/\[/g, '(')
    .replace(/\]/g, ')')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/(?<=[\p{L}\p{N}"”])\((?=[\p{L}\p{N}]{2})/gu, ' (')
    // "(N)ine" is how that label writes its name.
    .replace(/\(N\)ine\b/gi, '(N)ine')
    .replace(/\)(?!ine\b)(?=[\p{L}\p{N}])/gu, ') ')
    .replace(/”(?=\p{L})/gu, '” ')
    .replace(/(?<=[a-z])(?=\d{2}(?:ss|aw|fw)\b)/gi, ' ')

  // A name typed without a single capital: "dior 03 lusters by hedi".
  if (t === t.toLowerCase()) t = t.replace(/[a-z']+/g, (w, at: number) => (known(w) && !(at && SMALL.has(w)) ? capital(w) : w))
  // Typed in capitals from start to end: a lone "A" is the word "a".
  if (t === t.toUpperCase()) t = t.replace(/(?<=[A-Z] )A(?= [A-Z]{2})/g, 'a')

  t = calmCapitals(t, label)
    .replace(/[A-Za-z]+/g, (w) => (Object.hasOwn(TYPOS, w.toLowerCase()) ? TYPOS[w.toLowerCase()] : w))
    .replace(/\b(?:T|t)[ -](?:S|s)hirt(s?)\b/g, 'T-Shirt$1')
    .replace(/\bZip[ -]?[Uu]p\b/g, 'Zip-Up')
    // "Zip-Up hoodie" → "Zip-Up Hoodie"
    .replace(/(?<=[A-Z][\p{L}-]* )(hoodie|sweatpants|beanie)$/u, capital)
    // Season codes: "Fw05" → "FW05", "21Aw" → "21AW"
    .replace(/\b(?:(?:ss|aw|fw)\d{2}|\d{2}(?:ss|aw|fw))\b/gi, (s) => s.toUpperCase())
    .replace(/\b(\d+)(ST|ND|RD|TH)\b/g, (_, n: string, end: string) => n + end.toLowerCase())
    .replace(/\bTrompe L[ '’]?OEIL\b/i, "Trompe l'Oeil")
    .replace(/\bBetween US\b/, 'Between Us')
    .replace(/(?<=\S) X (?=\S)/g, ' x ')
    .replace(/\((best|budget|top) batch\)/gi, (_, w: string) => `(${capital(w)} Batch)`)

  t = balance(t)
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[\s/,;:\-–]+$/, '')
    .trim()
  return spellOutLabel(t || raw)
}

/** Last step on the server, once every item has its key, brand and style. */
export function tidyTitles(items: Product[]): Product[] {
  return items.map((p) => ({ ...p, title: tidyTitle(p.title, p.label) }))
}
