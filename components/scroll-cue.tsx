'use client'

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronsDown } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useT } from '@/lib/prefs'

const KEY = 'fs:scrolled'

function scrolledPages(): string[] {
  try {
    return JSON.parse(window.sessionStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}

/**
 * Phones only: a bouncing "scroll for more" button at the bottom of the
 * screen. A tap scrolls down most of a screen. It leaves at the first scroll,
 * once per page and visit, and never shows on a page that already fits.
 */
export function ScrollCue({ aboveBar = false }: { /** The page has its own bar fixed to the bottom. */ aboveBar?: boolean }) {
  const t = useT()
  const still = useReducedMotion()
  const [shown, setShown] = useState(false)

  useEffect(() => {
    // Once per kind of page: seeing it on one item is enough for all items.
    const page = window.location.pathname.split('/')[1]
    if (scrolledPages().includes(page)) return

    const check = () =>
      setShown(window.scrollY < 40 && document.documentElement.scrollHeight > window.innerHeight + 120)
    // Pages grow when the catalogue arrives, so keep looking.
    const sizes = new ResizeObserver(check)
    // After the page transition, which also puts the page back at the top.
    const timer = window.setTimeout(() => sizes.observe(document.body), 1100)
    const stop = () => {
      window.clearTimeout(timer)
      sizes.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
    const onScroll = () => {
      if (window.scrollY < 40) return
      stop()
      setShown(false)
      try {
        window.sessionStorage.setItem(KEY, JSON.stringify([...scrolledPages(), page]))
      } catch {
        // Private mode: it simply shows again next time.
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return stop
  }, [])

  return (
    <AnimatePresence>
      {shown && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.3 }}
          className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center bg-gradient-to-t from-background to-transparent pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-6 md:hidden ${aboveBar ? 'bottom-[4.5rem]' : 'bottom-0'}`}
        >
          <motion.button
            type="button"
            onClick={() => window.scrollBy({ top: window.innerHeight * 0.75, behavior: still ? 'auto' : 'smooth' })}
            animate={still ? undefined : { y: [0, 7, 0] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-auto flex min-h-12 items-center gap-3 rounded-full bg-foreground px-6 font-display text-lg italic tracking-wide text-background shadow-[0_8px_30px_rgb(0_0_0/0.8)]"
          >
            {t.common.scroll}
            <ChevronsDown className="size-6 shrink-0" aria-hidden />
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
