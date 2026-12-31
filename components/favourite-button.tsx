'use client'

import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import { toggleFavourite, useIsFavourite } from '@/lib/favourites'
import { useT } from '@/lib/prefs'

/** Heart toggle for one item. `variant="card"` is the round icon on product cards. */
export function FavouriteButton({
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
  const t = useT()
  const saved = useIsFavourite(itemKey)

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    toggleFavourite(itemKey)
  }

  const label = saved ? t.fav.removeAria(title) : t.fav.addAria(title)

  if (variant === 'large') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        aria-label={label}
        className={`flex min-h-[44px] items-center gap-2 border px-4 font-mono text-[11px] font-bold tracking-[0.25em] transition-colors ${
          saved
            ? 'border-fav bg-fav text-fav-foreground'
            : 'border-border bg-background/60 text-foreground hover:border-fav hover:text-fav'
        } ${className}`}
        style={{ transform: 'skewX(-8deg)' }}
      >
        <motion.span key={String(saved)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} className="inline-flex">
          <Heart className="size-4" fill={saved ? 'currentColor' : 'none'} aria-hidden />
        </motion.span>
        {saved ? t.fav.saved : t.fav.save}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={label}
      title={saved ? t.fav.savedTip : t.fav.saveTip}
      className={`flex size-9 items-center justify-center rounded-full transition-colors ${
        saved
          ? 'bg-fav text-white shadow-[0_0_16px_-2px_var(--color-fav)]'
          : 'bg-black/55 text-white hover:bg-black/75 hover:text-fav'
      } ${className}`}
    >
      <span
        key={String(saved)}
        className={`inline-flex ${saved ? 'motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.34,1.8,0.64,1)]' : ''}`}
      >
        <Heart className="size-[18px]" fill={saved ? 'currentColor' : 'none'} aria-hidden />
      </span>
    </button>
  )
}
