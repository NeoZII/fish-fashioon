'use client'

import { Check, ShoppingBag } from 'lucide-react'
import { addToHaul, HAUL_MAX, removeFromHaul, useHaul } from '@/lib/haul'
import { useT } from '@/lib/prefs'

/** Adds an item to My Haul or takes it out. `variant="card"` is the round icon on product cards. */
export function HaulButton({
  itemKey,
  title,
  variant = 'card',
  className = '',
}: {
  itemKey: string
  title: string
  variant?: 'card' | 'large'
  className?: string
}) {
  const haul = useHaul()
  const t = useT()
  const inHaul = haul.some((e) => e.k === itemKey)
  const full = !inHaul && haul.length >= HAUL_MAX
  const label = full ? t.haul.full(HAUL_MAX) : inHaul ? t.haul.removeAria(title) : t.haul.addAria(title)

  const onClick = () => (inHaul ? removeFromHaul([itemKey]) : addToHaul([itemKey]))

  if (variant === 'large') {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={full}
        aria-pressed={inHaul}
        aria-label={label}
        className={`flex min-h-[44px] items-center gap-2 border px-4 font-mono text-[11px] font-bold tracking-[0.25em] transition-colors disabled:opacity-40 ${
          inHaul
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-border bg-background/60 text-foreground hover:border-primary hover:text-primary'
        } ${className}`}
        style={{ transform: 'skewX(-8deg)' }}
      >
        {inHaul ? <Check className="size-4" aria-hidden /> : <ShoppingBag className="size-4" aria-hidden />}
        {inHaul ? t.haul.added : t.haul.add}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={full}
      aria-pressed={inHaul}
      aria-label={label}
      title={label}
      className={`flex size-9 items-center justify-center rounded-full backdrop-blur-sm transition-colors before:absolute before:-inset-1 before:content-[''] disabled:opacity-40 ${
        inHaul ? 'bg-primary text-primary-foreground' : 'bg-black/55 text-white hover:bg-black/75 hover:text-primary'
      } ${className}`}
    >
      {inHaul ? <Check className="size-[18px]" strokeWidth={3} aria-hidden /> : <ShoppingBag className="size-[18px]" aria-hidden />}
    </button>
  )
}
