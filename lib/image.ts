/**
 * Right-sized product image URLs.
 *
 * The sheet links to original photos (often 2000–4000 px, 150–400 KB) that are
 * shown at ~170–300 px. The big hosts can resize on the fly, so we ask them for
 * a thumbnail instead. Tested against the live catalogue:
 *   - Alibaba CDN (img./cbu01./gw./g-search*.alicdn.com): "_580x580q75.jpg_.webp"
 *     suffix → e.g. 179 KB → 6 KB, aspect ratio kept.
 *   - Weidian (si.geilicdn.com): ?w=&h=&q= query params.
 *   - Google (lh3.googleusercontent.com/d/<id>): "=w<size>-rw" suffix (WebP, ~28% lighter).
 * Every other host is returned unchanged. Components fall back to the original
 * URL if a thumbnail fails to load (see components/product-image.tsx).
 */

export type ThumbSize = 200 | 320 | 400 | 580 | 800

const ALICDN = /(^|\.)alicdn\.com$/i
const ALICDN_SIZED = /_\d+x\d+/ // already has a size suffix
const GEILICDN = /(^|\.)geilicdn\.com$/i
const GOOGLE = /^lh\d\.googleusercontent\.com$/i

export function thumbUrl(src: string, size: ThumbSize = 580): string {
  if (!src) return src
  let url: URL
  try {
    url = new URL(src)
  } catch {
    return src
  }

  if (ALICDN.test(url.hostname)) {
    if (ALICDN_SIZED.test(url.pathname)) return src
    // These are ~9 KB at 580 already, and the limit is on the longest side: less only blurs them.
    const box = size === 320 || size === 400 ? 580 : size
    return `${url.origin}${url.pathname}_${box}x${box}q75.jpg_.webp`
  }

  if (GEILICDN.test(url.hostname)) {
    const current = Number(url.searchParams.get('w'))
    if (current && current <= size) return src
    url.searchParams.set('w', String(size))
    url.searchParams.set('h', String(size))
    url.searchParams.set('q', '75')
    return url.toString()
  }

  if (GOOGLE.test(url.hostname) && url.pathname.startsWith('/d/') && !url.pathname.includes('=')) {
    return `${src}=w${size}-rw`
  }

  return src
}

/**
 * Two sizes to choose from, for photos in a grid. Weidian only sends JPEG:
 * ~140 KB at 580 px, ~65 KB at 400 px, with no visible difference on a phone
 * card. Undefined for hosts where the smaller size saves nothing.
 */
export function gridSrcSet(src: string): string | undefined {
  const small = thumbUrl(src, 400)
  const large = thumbUrl(src, 580)
  return small === large ? undefined : `${small} 400w, ${large} 580w`
}

/**
 * Goes with gridSrcSet. Phones are told a card is narrower than it is, so
 * very sharp screens also take the 400 px file.
 */
export const GRID_SIZES = '(max-width: 767px) 130px, 300px'
