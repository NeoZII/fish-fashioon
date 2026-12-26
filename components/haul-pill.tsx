'use client'

import { ArrowRight, ShoppingBag } from 'lucide-react'
import Link from 'next/link'
import { useHaul } from '@/lib/haul'
import { useT } from '@/lib/prefs'

/** Floating shortcut to My Haul, only while there is something in it. */
export function HaulPill({ raised = false }: { /** Clear of the item page's bottom bar on phones. */ raised?: boolean }) {
  const count = useHaul().length
  const t = useT()
  if (!count) return null
  return (
    <Link
      href="/haul"
      prefetch={false}
      className={`fixed right-4 z-40 flex min-h-[48px] items-center gap-2.5 bg-primary px-5 font-mono text-xs font-bold tracking-[0.2em] text-primary-foreground shadow-lg shadow-black/60 transition-colors hover:bg-foreground hover:text-background md:right-10 ${
        raised ? 'bottom-24 md:bottom-6' : 'bottom-5 md:bottom-6'
      }`}
      style={{ transform: 'skewX(-8deg)' }}
    >
      <ShoppingBag className="size-4" aria-hidden />
      {t.haul.title}
      <span className="tabular-nums">{count}</span>
      <ArrowRight className="size-4" aria-hidden />
    </Link>
  )
}
