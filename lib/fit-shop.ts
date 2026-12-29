import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { cache } from 'react'
import { getCatalogue } from './catalogue'
import type { Product } from './data'
import { insteadOf, matchPieces, type FitPiece } from './fit-match'
import { parsePriceNumbers } from './money'

/** The Fit Builder's own list of pieces (public/fit-builder/pieces.json). */
let list: Promise<FitPiece[]> | undefined
export const fitPieces = () =>
  (list ??= readFile(join(process.cwd(), 'public/fit-builder/pieces.json'), 'utf8').then((s) => JSON.parse(s) as FitPiece[]))

/** Every piece with its row in today's catalogue. Throws when there is no catalogue, so a hiccup is never cached as "all sold out". */
export const fitShop = cache(async (): Promise<{ catalogue: Product[]; rows: Map<string, Product | null> }> => {
  const [pieces, catalogue] = await Promise.all([fitPieces(), getCatalogue()])
  if (!catalogue.length) throw new Error('Catalogue temporarily unavailable')
  return { catalogue, rows: matchPieces(pieces, catalogue) }
})

/** What a visitor pays for a row, in US dollars. */
export const priceOf = (row: Product | null | undefined) => (row ? parsePriceNumbers(row.price).usd : null)

export type BuyLine = { id: string; title: string; row: Product | null; instead: Product[] }

/** The pieces of a fit, dressed from the outside in, ready for the "Buy this fit" page. */
export async function buyLines(ids: string[]): Promise<BuyLine[]> {
  const [{ catalogue, rows }, pieces] = await Promise.all([fitShop(), fitPieces()])
  const order = ['outer', 'top', 'bottom', 'shoes', 'head', 'extra']
  const byId = new Map(pieces.map((p) => [p.id, p]))
  return [...new Set(ids)]
    .map((id) => byId.get(id))
    .filter((p): p is FitPiece => Boolean(p))
    .sort((a, b) => order.indexOf(a.s) - order.indexOf(b.s))
    .map((p) => {
      const row = rows.get(p.id) ?? null
      return { id: p.id, title: row?.title ?? p.t, row, instead: row ? [] : insteadOf(p, catalogue) }
    })
}
