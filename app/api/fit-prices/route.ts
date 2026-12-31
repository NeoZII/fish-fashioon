import { CATALOGUE_REVALIDATE } from '@/lib/catalogue'
import { fitShop, priceOf } from '@/lib/fit-shop'

/**
 * Today's price of every piece in the Fit Builder, in US dollars: { "23": 32.19, … }.
 * null means the shop no longer has it. Cached like /api/catalogue.
 */
export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const { rows } = await fitShop()
    const prices = Object.fromEntries([...rows].map(([id, row]) => { const p = priceOf(row); return [id, p === null ? null : Math.round(p * 100) / 100] }))
    return Response.json({ day: new Date().toISOString().slice(0, 10), prices }, {
      headers: { 'Cache-Control': `public, max-age=60, s-maxage=${CATALOGUE_REVALIDATE}, stale-while-revalidate=86400` },
    })
  } catch {
    return Response.json({ error: 'Prices temporarily unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
