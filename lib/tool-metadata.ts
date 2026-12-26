import type { Metadata } from 'next'
import { linkUrl, SITE_NAME } from '@/lib/site'

/** Metadata shared by the stand-alone pages /haul, /shipping and /faq. */
export function toolMetadata(path: string, name: string, description: string, index = true): Metadata {
  const title = `${name} · ${SITE_NAME}`
  const image = '/opengraph-image.png'
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(index ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      url: linkUrl(path),
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  }
}
