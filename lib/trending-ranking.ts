import { unstable_cache } from 'next/cache'
import { lastDays, topItems } from './clicks'

type Ranking = { key: string; n: number }[]

/** How long a ranking is fresh before the database is read again. */
const RANKING_REVALIDATE = 600

/** Last ranking this server instance read, in case the shared copy is missing. */
let lastGood: Ranking | null = null

async function readRanking(): Promise<Ranking> {
  const items = await topItems(lastDays(7), 60)
  lastGood = items
  return items
}

/**
 * The shared copy, refreshed in the background every RANKING_REVALIDATE
 * seconds. If a refresh fails (throws), the previous copy keeps being served,
 * so a database hiccup can't turn Trending into Latest Drops.
 *
 * Next.js builds the cache key from the function's source text, which differs
 * per route and per build once minified. A bound function has no source text, so
 * the API, the Trending page and later deployments all share one copy.
 */
const cachedRanking = unstable_cache(readRanking.bind(null), ['trending-ranking-v2'], { revalidate: RANKING_REVALIDATE })

/**
 * The shared copy only, for pages built ahead of time: null when there is none
 * yet. Never asks the database outside the cache, so it can't slow a page down
 * or add database commands.
 */
export async function getSharedRanking(): Promise<Ranking | null> {
  try {
    return await cachedRanking()
  } catch {
    return null
  }
}

/**
 * Most-tapped items of the last 7 days, best first: the shared copy, else one
 * more try, else the last ranking this instance saw. Throws only if there has
 * never been a good read to fall back on.
 */
export async function getRanking(): Promise<Ranking> {
  try {
    return await cachedRanking()
  } catch (err) {
    console.log('[trending] read failed, retrying:', err)
  }
  try {
    return await readRanking()
  } catch (err) {
    if (!lastGood) throw err
    console.log('[trending] serving last good ranking:', err)
    return lastGood
  }
}
