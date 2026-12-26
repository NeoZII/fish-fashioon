import { redis } from '@/lib/clicks'
import { getRanking } from '@/lib/trending-ranking'

/**
 * Most-tapped items of the last 7 days: { enabled, items: [{ key, n }] }.
 * The ranking is read from the database about 6 times an hour however many
 * people open the site, and the last good one is kept when a read fails (see
 * lib/trending-ranking.ts).
 */
export const dynamic = 'force-dynamic'

export async function GET() {
  if (!redis) {
    return Response.json({ enabled: false, items: [] }, { headers: { 'Cache-Control': 'public, s-maxage=600' } })
  }
  try {
    const items = await getRanking()
    return Response.json(
      { enabled: true, items },
      { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600' } },
    )
  } catch (err) {
    console.log('[trending] failed:', err)
    return Response.json({ enabled: false, items: [] }, { headers: { 'Cache-Control': 'no-store' } })
  }
}
