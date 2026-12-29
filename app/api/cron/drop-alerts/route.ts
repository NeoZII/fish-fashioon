import { getCatalogue } from '@/lib/catalogue'
import { claimOnce, releaseOnce } from '@/lib/clicks'
import { addedOn, buildDropPost, buildSheetsPost, dayBefore, parseRole, promotable } from '@/lib/drop-alerts'
import { drawDrop, type Picture } from '@/lib/drop-pictures'

/**
 * Daily Discord post with the pieces from independent labels added yesterday:
 * a ping for the NEW DROPS role (DROP_ALERT_ROLES="ALL=<role id>"), a poster,
 * the list, and on a big day a second message with pictures of every item.
 * Called by Vercel Cron (vercel.json) every morning.
 *
 * Does nothing until DROP_ALERTS_WEBHOOK_URL is set. Safe to be public: it
 * posts once per day (claimed in the database, one command a day) and only to
 * that webhook. ?dry=1 shows the post without drawing or sending it. Outside
 * production, ?dry=1&day=2026-12-27 picks a day and &picture=0 shows a picture
 * (0 is the poster, then the sheets).
 */
export const dynamic = 'force-dynamic'
export const maxDuration = 60

/** Send one message with its pictures. */
async function send(webhook: string, post: object, pictures: Picture[]): Promise<void> {
  const form = new FormData()
  form.append('payload_json', JSON.stringify({ ...post, attachments: pictures.map((p, id) => ({ id, filename: p.name })) }))
  pictures.forEach((p, i) => form.append(`files[${i}]`, new Blob([new Uint8Array(p.data)], { type: 'image/jpeg' }), p.name))
  const res = await fetch(`${webhook}?wait=true`, { method: 'POST', body: form, signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`Discord answered ${res.status}: ${(await res.text()).slice(0, 200)}`)
}

export async function GET(req: Request) {
  // With CRON_SECRET set in Vercel, only Vercel Cron (which sends it) may call this.
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ ok: false, reason: 'unauthorized' }, { status: 401 })
  }
  const params = new URL(req.url).searchParams
  const dry = params.get('dry') === '1'
  const production = process.env.VERCEL_ENV === 'production'
  const webhook = process.env.DROP_ALERTS_WEBHOOK_URL
  if (!dry) {
    // Previews share the database with production: only the live site may post.
    if (!production) {
      return Response.json({ ok: false, reason: 'posts only from the production site (use ?dry=1 to preview)' })
    }
    if (!webhook) return Response.json({ ok: false, reason: 'DROP_ALERTS_WEBHOOK_URL is not set' })
  }

  const catalogue = await getCatalogue()
  if (!catalogue.length) return Response.json({ ok: false, reason: 'catalogue unavailable' }, { status: 503 })
  const asked = params.get('day') ?? ''
  const day = dry && !production && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : dayBefore(new Date())
  const added = addedOn(catalogue, day)
  const items = promotable(added)
  if (!items.length) return Response.json({ ok: true, day, items: 0, leftOut: added.length })
  const role = parseRole(process.env.DROP_ALERT_ROLES)

  if (dry || !webhook) {
    const picture = params.get('picture')
    if (picture !== null && !production) {
      const { poster, sheets } = await drawDrop(items)
      const file = [poster, ...sheets][Number(picture)]
      if (!file) return Response.json({ ok: false, reason: 'no such picture' }, { status: 404 })
      return new Response(new Uint8Array(file.data), { headers: { 'Content-Type': 'image/jpeg' } })
    }
    // Drawing is slow, so the public preview leaves it out: here the first items stand in for the poster's.
    const post = buildDropPost(items.length, items.slice(0, 8), role, 'new-drops.jpg')
    return Response.json({ ok: true, dry: true, day, items: items.length, leftOut: added.length - items.length, post })
  }

  const claimId = `discord-drops:${day}`
  const claimed = await claimOnce(claimId, 3 * 24 * 3600).catch((err) => {
    console.log('[drop-alerts] database refused:', err)
    return false
  })
  if (!claimed) {
    return Response.json({ ok: false, reason: 'already posted today (or the database is not connected)' })
  }
  let sheets: Picture[] = []
  try {
    // A drawing problem must not cost the alert: fall back to the list alone.
    const drawn = await drawDrop(items).catch((err) => {
      console.log('[drop-alerts] pictures failed:', err)
      return { featured: items.slice(0, 8), poster: null, sheets: [] as Picture[] }
    })
    sheets = drawn.sheets
    const post = buildDropPost(items.length, drawn.featured, role, drawn.poster?.name ?? null)
    await send(webhook, post, drawn.poster ? [drawn.poster] : [])
  } catch (err) {
    await releaseOnce(claimId).catch(() => {}) // let the next call retry
    console.log('[drop-alerts] failed:', err)
    return Response.json({ ok: false, reason: 'Discord did not accept the post (see the logs)' }, { status: 502 })
  }
  // The ping is out: from here on nothing may release the claim, or members get pinged twice.
  if (sheets.length) {
    await send(webhook, buildSheetsPost(items.length), sheets).catch((err) => console.log('[drop-alerts] sheets failed:', err))
  }
  return Response.json({ ok: true, day, items: items.length, pictures: sheets.length })
}
