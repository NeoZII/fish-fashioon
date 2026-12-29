import type { Product } from './data'

/**
 * Finds the pieces of the Fit Builder in today's catalogue.
 *
 * pieces.json is a copy of the sheet with its own ids, and rows have moved
 * since, so ids can't be used. The product number in the shop link never
 * changes. Some numbers have several rows (one per design): there the name
 * decides. A piece whose link was replaced is still found by its exact name.
 */
export type FitPiece = { id: string; s: string; t: string; p: number; r: number; l: string }

/** "weidian:7693392307" for a Kakobuy link or a direct shop link, else null. */
export function productNumber(link: string): string | null {
  try {
    let url = new URL(link)
    const inner = url.searchParams.get('url')
    if (inner) url = new URL(inner)
    const shop = /(weidian|taobao|tmall|1688)\.com$/.exec(url.hostname)?.[1]
    const number =
      url.searchParams.get('itemID') ??
      url.searchParams.get('itemId') ??
      url.searchParams.get('id') ??
      /\/offer\/(\d+)/.exec(url.pathname)?.[1]
    return shop && number && /^\d+$/.test(number) ? `${shop}:${number}` : null
  } catch {
    return null
  }
}

const words = (title: string) => title.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
const plain = (title: string) => words(title).join('')

/** 0 to 1: how much two names have in common. */
export function sameName(a: string, b: string): number {
  const [x, y] = [new Set(words(a)), new Set(words(b))]
  if (!x.size || !y.size) return 0
  let shared = 0
  for (const w of x) if (y.has(w)) shared++
  return (2 * shared) / (x.size + y.size)
}

/** For each piece, its row in the catalogue, or null when the shop no longer has it. */
export function matchPieces(pieces: FitPiece[], catalogue: Product[]): Map<string, Product | null> {
  const byNumber = new Map<string, Product[]>()
  const byName = new Map<string, Product[]>()
  const add = (map: Map<string, Product[]>, key: string, p: Product) => {
    const list = map.get(key)
    if (list) list.push(p)
    else map.set(key, [p])
  }
  for (const p of catalogue) {
    const number = productNumber(p.link)
    if (number) add(byNumber, number, p)
    add(byName, plain(p.title), p)
  }
  const found = new Map<string, Product | null>()
  for (const piece of pieces) {
    const number = productNumber(piece.l)
    const rows = (number && byNumber.get(number)) || byName.get(plain(piece.t)) || []
    let best: Product | null = null
    let score = -1
    for (const row of rows) {
      const s = sameName(piece.t, row.title)
      if (s > score) [best, score] = [row, s]
    }
    found.set(piece.id, best)
  }
  return found
}

/** The catalogue sections that hold the same kind of clothes. */
const KIND: Record<string, string[]> = {
  outer: ['JACKETS', 'COATS', 'ZIP-UPS'],
  top: ['HOODIES', 'SWEATS', 'SWEATERS', 'T-SHIRTS', 'LONGSLEEVES', 'TANKTOPS', 'SHIRTS', 'JERSEYS', 'ZIP-UPS'],
  bottom: ['PANTS', 'SWEATPANTS', 'SHORTS'],
  shoes: ['SHOES', 'BOOTS', 'SLIDES'],
  head: ['CAPS', 'HATS'],
  extra: ['ACCESSORIES', 'BAGS', 'BACKPACKS', 'BELTS', 'GLOVES', 'SCARVES', 'JEWELLERY'],
}

/** What to look at instead of a piece the shop no longer has. */
export function insteadOf(piece: FitPiece, catalogue: Product[], limit = 3): Product[] {
  const kind = new Set(KIND[piece.s] ?? [])
  return catalogue
    .filter((p) => kind.has(p.category))
    .map((p) => ({ p, s: sameName(piece.t, p.title) }))
    .sort((a, b) => b.s - a.s || a.p.key.localeCompare(b.p.key))
    .slice(0, limit)
    .map(({ p }) => p)
}
