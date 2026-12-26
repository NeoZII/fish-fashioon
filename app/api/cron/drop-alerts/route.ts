import { getCatalogue } from '@/lib/catalogue'
import { claimOnce, releaseOnce } from '@/lib/clicks'
import { addedOn, buildDropPost, dayBefore, parseRoles } from '@/lib/drop-alerts'

/**
 * Daily Discord post with the items added yesterday, pinging the roles of the
 * brands in it (DROP_ALERT_ROLES, see lib/drop-alerts.ts). Called by Vercel
 * Cron (vercel.json) every morning.
 *
 * Does nothing until DROP_ALERTS_WEBHOOK_URL is set. Safe to be public: it
 * posts once per day (claimed in the database, one command a day) and only to
 * that webhook. ?dry=1 shows the post without sending it.
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(req: Request) {
  // With CRON_SECRET set in Vercel, only Vercel Cron (which sends it) may call this.
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ ok: false, reason: 'unauthorized' }, { status: 401 })
  }
  const dry = new URL(req.url).searchParams.get('dry') === '1'
  const webhook = process.env.DROP_ALERTS_WEBHOOK_URL
  if (!dry) {
    // Previews share the database with production: only the live site may post.
    if (process.env.VERCEL_ENV !== 'production') {
      return Response.json({ ok: false, reason: 'posts only from the production site (use ?dry=1 to preview)' })
    }
    if (!webhook) return Response.json({ ok: false, reason: 'DROP_ALERTS_WEBHOOK_URL is not set' })
  }

  const catalogue = await getCatalogue()
  if (!catalogue.length) return Response.json({ ok: false, reason: 'catalogue unavailable' }, { status: 503 })
  const day = dayBefore(new Date())
  const items = addedOn(catalogue, day)
  if (!items.length) return Response.json({ ok: true, day, items: 0 })
  const post = buildDropPost(items, parseRoles(process.env.DROP_ALERT_ROLES))
  if (dry || !webhook) return Response.json({ ok: true, dry: true, day, items: items.length, post })

  const claimId = `discord-drops:${day}`
  const claimed = await claimOnce(claimId, 3 * 24 * 3600).catch((err) => {
    console.log('[drop-alerts] database refused:', err)
    return false
  })
  if (!claimed) {
    return Response.json({ ok: false, reason: 'already posted today (or the database is not connected)' })
  }
  try {
    const res = await fetch(`${webhook}?wait=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(post),
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) throw new Error(`Discord answered ${res.status}: ${(await res.text()).slice(0, 200)}`)
    return Response.json({ ok: true, day, items: items.length })
  } catch (err) {
    await releaseOnce(claimId).catch(() => {}) // let the next call retry
    console.log('[drop-alerts] failed:', err)
    return Response.json({ ok: false, reason: 'Discord did not accept the post (see the logs)' }, { status: 502 })
  }
}
