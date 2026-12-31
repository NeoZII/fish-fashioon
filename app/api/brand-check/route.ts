import { brandName } from '@/lib/brand-path'
import { getCatalogue } from '@/lib/catalogue'

/**
 * Brand check for the sheet owner: every item as CSV, the ones the site could
 * not give a brand first. For a row that is empty or wrong, put the brand in
 * column F of the sheet (when F holds no style group) or in the title, or add
 * it to BRANDS in lib/brands.ts. Column J is the link checker's status.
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
    .filter((i) => all || !brandName(i))
    .sort((a, b) => Number(Boolean(brandName(a))) - Number(Boolean(brandName(b))) || Number(a.id) - Number(b.id))
    .map((i) => [i.id, i.title, i.style, brandName(i)].map(cell).join(','))

  const missing = items.filter((i) => !brandName(i)).length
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
