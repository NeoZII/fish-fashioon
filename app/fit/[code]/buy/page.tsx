import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BuyFit } from '@/components/buy-fit'
import { fitText, readFits } from '@/lib/fit-share'
import { buyLines } from '@/lib/fit-shop'
import { getRates } from '@/lib/fx'
import { linkUrl, SITE_NAME, SITE_URL } from '@/lib/site'

// "Buy this fit": every piece of a shared fit with today's price. Built on
// first visit and refreshed every 5 minutes, like item pages.
export const revalidate = 300
export const dynamicParams = true
export function generateStaticParams() {
  return []
}

type Props = { params: Promise<{ code: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params
  const fit = (await readFits(code))[0]
  if (!fit) return { title: `Fit not found · ${SITE_NAME}`, robots: { index: false } }
  const text = fitText(fit)
  const title = `Buy this fit: ${text.title}`
  const description = `${text.line}. Every piece with today's price.`
  const images = [{ url: linkUrl(`/fit/${code}/og`), width: 1200, height: 630 }]
  return {
    title,
    description,
    robots: { index: false, follow: true },
    openGraph: { type: 'website', url: linkUrl(`/fit/${code}/buy`), siteName: SITE_NAME, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

export default async function BuyPage({ params }: Props) {
  const { code } = await params
  const fits = await readFits(code)
  if (!fits.length) notFound()
  const [rates, blocks] = await Promise.all([
    getRates(),
    Promise.all(fits.map(async (fit, n) => ({ name: fit.name, picture: `/fit/${code}/picture/${n}`, lines: await buyLines(fit.items.map((i) => i.id)) }))),
  ])
  return <BuyFit fits={blocks.filter((b) => b.lines.length)} change={`/fit/${code}`} shareUrl={`${SITE_URL}/fit/${code}/buy`} rates={rates} />
}
