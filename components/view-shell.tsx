'use client'

import { motion } from 'framer-motion'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { ShareButton } from '@/components/share-button'
import { FavouritesLink } from '@/components/favourites-link'
import { QuickBar } from '@/components/quick-bar'
import { PrefsSwitch } from '@/components/prefs-switch'
import { useT } from '@/lib/prefs'
import { cn } from '@/lib/utils'

export function ViewShell({
  title,
  titleClassName,
  accent = 'primary',
  onBack,
  toolbar,
  children,
  hideFavouritesLink = false,
  shareUrl,
  shareTitle,
  sharePreview,
  instant = false,
  backLabel,
}: {
  /** Menu position (e.g. "02"); accepted for compatibility, not rendered. */
  index?: string
  title: string
  /** Extra classes for the big title (e.g. a smaller size for long titles). */
  titleClassName?: string
  /** Menu sub-label (e.g. "THE GALLERY"); accepted for compatibility, not rendered. */
  subtitle?: string
  accent?: 'primary' | 'secondary' | 'fav'
  onBack: () => void
  toolbar?: ReactNode
  children: ReactNode
  /** Hide the header heart shortcut (on the Favourites page itself). */
  hideFavouritesLink?: boolean
  /** What the header Share button shares (defaults to this page). */
  shareUrl?: string
  shareTitle?: string
  /** Share-card image to warm up when Share is pressed. */
  sharePreview?: string
  /**
   * No entrance animation: for pages whose content is already in the server
   * HTML, so it shows at once instead of staying hidden until the script runs.
   */
  instant?: boolean
  /** Text of the back button (default: MENU). */
  backLabel?: string
}) {
  const t = useT()
  const barClass = accent === 'fav' ? 'bg-fav' : accent === 'primary' ? 'bg-primary' : 'bg-secondary'

  return (
    <div className="relative min-h-dvh w-full overflow-hidden">
      <div className="p3-stripes pointer-events-none absolute inset-0 opacity-40" />

      {/* sticky header + optional toolbar */}
      <div className="sticky top-0 z-30 border-b border-border bg-background/95">
        <header className="flex items-center justify-between gap-4 px-4 py-4 md:px-10">
          <button
            type="button"
            onClick={onBack}
            className="group -my-3 -ml-2 flex min-h-[44px] items-center gap-2 px-2 font-mono text-xs tracking-[0.25em] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
            {backLabel ?? t.common.menu}
          </button>
          <div className="flex items-center gap-2">
            <PrefsSwitch />
            {/* Favourites are per-browser, so that page has no shortcut or share. */}
            {!hideFavouritesLink && (
              // Phones have it in the bottom bar.
              <span className="hidden md:block">
                <FavouritesLink />
              </span>
            )}
            {!hideFavouritesLink && (
              <ShareButton
                url={shareUrl}
                title={shareTitle ?? `${title} · Fashion Sea`}
                previewImage={sharePreview}
                align="right"
                compact
              />
            )}
          </div>
        </header>
        {toolbar ? <div className="border-t border-border">{toolbar}</div> : null}
      </div>

      {/* big tilted title */}
      <div className="relative overflow-hidden px-4 pb-2 pt-6 md:px-10 md:pt-16">
        <motion.h1
          initial={instant ? false : { opacity: 0, x: -60, skewX: -8 }}
          animate={{ opacity: 1, x: 0, skewX: -6 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className={cn(
            'font-display text-[15vw] italic leading-[0.8] tracking-tight text-foreground text-balance [overflow-wrap:anywhere] md:text-[9vw]',
            titleClassName,
          )}
        >
          {title}
        </motion.h1>
        <div className={`mt-3 h-1 w-32 ${barClass}`} />
      </div>

      <motion.main
        initial={instant ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="relative z-10 px-4 pb-28 pt-5 md:px-10 md:pb-24 md:pt-8"
      >
        {children}
      </motion.main>
      <QuickBar />
    </div>
  )
}
