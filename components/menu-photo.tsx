'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { PageLink } from '@/components/page-link'
import { useIsDesktop } from '@/hooks/use-is-desktop'
import { pickMenuPhotos, type Product } from '@/lib/data'
import { thumbUrl } from '@/lib/image'
import { itemPath } from '@/lib/item-key'
import { usePriceFormatter } from '@/lib/prefs'

const ADVANCE_MS = 3800
/** Shown instead of the photo on computers, so they don't download it before the scripts start. */
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

/** Phones: one tilted product photo beside the menu words, changing every few seconds. */
export function MenuPhoto({
  items,
  photos,
  className = '',
}: {
  items: Product[]
  /** Already picked by the server, so the first photo doesn't wait for the catalogue. */
  photos?: Product[]
  className?: string
}) {
  const isDesktop = useIsDesktop()
  const formatPrice = usePriceFormatter()
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set())

  const slides = useMemo(() => (photos?.length ? photos : pickMenuPhotos(items)), [photos, items])
  const shown = slides.filter((s) => !failed.has(s.key))
  const next = shown.length > 1 ? shown[(index + 1) % shown.length] : undefined

  useEffect(() => {
    if (isDesktop || !next || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let current = true
    const id = window.setInterval(() => {
      if (document.hidden) return
      // Change only once the next photo has arrived, so the frame is never empty.
      const img = new Image()
      img.referrerPolicy = 'no-referrer'
      img.onload = () => current && setIndex(index + 1)
      img.onerror = () => current && setFailed((f) => new Set(f).add(next.key))
      img.src = thumbUrl(next.image, 320)
    }, ADVANCE_MS)
    return () => {
      current = false
      window.clearInterval(id)
    }
  }, [isDesktop, next, index])

  const item = shown.length ? shown[index % shown.length] : undefined
  const key = item?.key

  // A photo in the server HTML can fail before this script runs, and that error
  // event is never seen: check once on arrival.
  const img = useRef<HTMLImageElement>(null)
  useEffect(() => {
    if (key && img.current?.complete && img.current.naturalWidth === 0) setFailed((f) => new Set(f).add(key))
  }, [key])

  if (isDesktop || !item) return null
  const price = formatPrice(item.price)

  return (
    <PageLink
      href={itemPath(item)}
      aria-label={item.title}
      className={`block w-[clamp(84px,29vw,122px)] rotate-[7deg] outline-none motion-safe:animate-in motion-safe:fade-in motion-safe:duration-700 focus-visible:ring-2 focus-visible:ring-ring md:hidden ${className}`}
    >
      <span className="absolute -inset-[7px] border border-primary/60" aria-hidden />
      <span className="relative block overflow-hidden bg-card">
        <picture key={item.key}>
          <source media="(min-width: 768px)" srcSet={BLANK} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={img}
            src={thumbUrl(item.image, 320)}
            alt=""
            width={244}
            height={305}
            referrerPolicy="no-referrer"
            decoding="async"
            onError={() => setFailed((f) => new Set(f).add(item.key))}
            className={`block aspect-[4/5] h-auto w-full object-cover ${index > 0 ? 'motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500' : ''}`}
          />
        </picture>
        <span className="block truncate px-2 py-1.5 font-mono text-xs font-bold text-primary">{price.main || price.cny || price.raw}</span>
      </span>
    </PageLink>
  )
}
