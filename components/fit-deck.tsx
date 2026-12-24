'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { COMMUNITY_FITS, fitImage, fitUrl } from '@/lib/community-fits'
import { useT } from '@/lib/prefs'

const DEAL_MS = 3200
const EASE = [0.22, 1, 0.36, 1] as const
/** Front card first; the card that was just dealt waits behind the pile. */
const SPOT = [
  { x: '0%', y: '0%', rotate: -3, scale: 1, opacity: 1 },
  { x: '26%', y: '-2%', rotate: 5, scale: 0.92, opacity: 1 },
  { x: '49%', y: '-1%', rotate: 12, scale: 0.84, opacity: 1 },
  { x: '62%', y: '2%', rotate: 18, scale: 0.76, opacity: 0 },
]

/**
 * Pile of real fits that deals itself. Every card opens the Fit Builder with
 * that exact fit, ready to change. Stands still while someone points at it or
 * tabs into it, and for visitors who asked for less motion.
 */
export function FitDeck() {
  const t = useT()
  const still = useReducedMotion()
  const [front, setFront] = useState(0)
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (still || held) return
    const id = window.setInterval(() => {
      if (!document.hidden) setFront((n) => (n + 1) % COMMUNITY_FITS.length)
    }, DEAL_MS)
    return () => window.clearInterval(id)
  }, [still, held])

  return (
    <div
      className="relative grid w-[52%] max-w-[380px] sm:w-[46%] lg:w-[64%]"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {COMMUNITY_FITS.map((fit, i) => {
        const place = (i - front + COMMUNITY_FITS.length) % COMMUNITY_FITS.length
        const dealt = place === COMMUNITY_FITS.length - 1
        const shown = place < 3
        // Only the pile, the next card and the one leaving are on the page.
        if (place > 3 && !dealt) return null
        return (
          <motion.a
            key={fit.id}
            href={fitUrl(fit)}
            aria-label={t.community.openFit(fit.name)}
            aria-hidden={!shown}
            tabIndex={place === 0 ? 0 : -1}
            initial={dealt ? false : { ...SPOT[Math.min(place, 3)], opacity: 0 }}
            animate={dealt ? { x: '-70%', y: '6%', rotate: -20, scale: 0.96, opacity: 0 } : SPOT[place]}
            whileHover={shown ? { y: '-4%' } : undefined}
            transition={{ duration: 0.6, ease: EASE }}
            className="group col-start-1 row-start-1 block origin-bottom overflow-hidden rounded-md bg-white shadow-[0_24px_60px_-12px_rgb(0_0_0/0.8)] outline-none focus-visible:ring-4 focus-visible:ring-primary"
            style={{ zIndex: dealt ? 20 : 10 - place, pointerEvents: shown ? 'auto' : 'none' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fitImage(fit)} alt="" width={640} height={800} decoding="async" className="block h-auto w-full" />
            <span className="flex min-h-11 items-center justify-between gap-2 bg-[#0c1a1f] px-3 font-display text-base italic tracking-wide text-white transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:text-lg">
              {fit.name}
              <ArrowUpRight className="size-4 shrink-0" aria-hidden />
            </span>
          </motion.a>
        )
      })}
    </div>
  )
}

/** Three small fits next to the Community Hub entry in the menu. */
export function FitPeek({ open }: { open: boolean }) {
  return (
    <span aria-hidden className="relative -my-3 block h-[46px] w-[74px] shrink-0 md:ml-4 md:h-[70px] md:w-[116px]">
      {COMMUNITY_FITS.slice(0, 3).map((fit, i) => (
        <motion.img
          key={fit.id}
          src={fitImage(fit, true)}
          alt=""
          width={128}
          height={160}
          decoding="async"
          initial={{ opacity: 0, x: 0, rotate: 0 }}
          animate={{ opacity: 1, x: `${i * (open ? 66 : 46)}%`, y: open ? '-6%' : '0%', rotate: (i - 1) * (open ? 11 : 7) - 2, scale: open ? 1.14 : 1 }}
          transition={{ duration: 0.4, delay: open ? i * 0.04 : 0, ease: EASE }}
          className="absolute left-0 top-0 h-full w-auto rounded-[3px] bg-white shadow-[0_4px_14px_rgb(0_0_0/0.7)]"
          style={{ zIndex: 3 - i }}
        />
      ))}
    </span>
  )
}
