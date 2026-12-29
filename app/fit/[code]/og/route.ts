import { fitCard, fitText, readFit } from '@/lib/fit-share'

/** The picture in the link preview of a shared fit. Made again every day, because it shows a price. */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const fit = await readFit((await params).code)
  if (!fit) return Response.redirect(new URL('/fit-builder/og.jpg', req.url), 302)
  const { title, line } = fitText(fit)
  const jpeg = await fitCard(fit, title, line, 'Make it yours')
  return new Response(new Uint8Array(jpeg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800' },
  })
}
