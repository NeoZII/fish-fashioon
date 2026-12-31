import { builderPage, readFit } from '@/lib/fit-share'

/** A shared fit: the builder with that fit open, and a link preview that shows it. */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  return new Response(await builderPage(code, await readFit(code)), {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=86400, stale-while-revalidate=604800',
      'X-Robots-Tag': 'noindex',
    },
  })
}
