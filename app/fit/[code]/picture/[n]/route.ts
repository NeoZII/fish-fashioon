import { fitPicture, readFits } from '@/lib/fit-share'

/** One fit of a link as a plain picture: /fit/<code>/picture/0 */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string; n: string }> }) {
  const { code, n } = await params
  const fit = /^\d{1,2}$/.test(n) ? (await readFits(code))[Number(n)] : undefined
  if (!fit) return new Response('Not found', { status: 404 })
  return new Response(new Uint8Array(await fitPicture(fit)), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=86400, s-maxage=31536000, immutable' },
  })
}
