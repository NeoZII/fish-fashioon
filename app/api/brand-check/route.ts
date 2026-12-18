import { getCatalogue } from '@/lib/catalogue'

/**
 * Brand check for the sheet owner: every item as CSV, the ones the site could
 * not give a brand first. Open it, then type the right brand in column J
 * (real_brand) of the sheet for any row that is empty or wrong.
 *
 * Not linked from the site. /api/brand-check?all=1 lists every item;
 * without it only the items that have no brand yet.
 */
export const dynamic = 'force-dynamic'

const cell = (value: string) => `"${value.replace(/"/g, '""')}"`

export async function GET(request: Request) {
  const all = new URL(request.url).searchParams.has('all')
  const items = await getCatalogue()
  if (!items.length) return new Response('Catalogue temporarily unavailable', { status: 503 })

  const rows = items
    .filter((i) => all || !i.brand)
    .sort((a, b) => Number(Boolean(a.brand)) - Number(Boolean(b.brand)) || Number(a.id) - Number(b.id))
    .map((i) => [i.id, i.title, i.style, i.brand].map(cell).join(','))

  const missing = items.filter((i) => !i.brand).length
  const csv = [`id (column A),title,style (column F),brand on the site`, ...rows].join('\n')
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `inline; filename="brand-check-${missing}-missing.csv"`,
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
