'use client'

import { ArrowLeft } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { ShareButton } from '@/components/share-button'
import { FavouritesLink } from '@/components/favourites-link'
import { ScrollCue } from '@/components/scroll-cue'
import { QuickBar } from '@/components/quick-bar'
import { PrefsSwitch } from '@/components/prefs-switch'
import { curtainCovers } from '@/lib/curtain-cover'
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
   * HTML, so it shows at once.
   */
  instant?: boolean
  /** Text of the back button (default: MENU). */
  backLabel?: string
}) {
  const t = useT()
  // Decided once: dropping `instant` later (the catalogue has landed) must not replay the entrance.
  const [still] = useState(instant)
  const [underCurtain] = useState(curtainCovers)
  const barClass = accent === 'fav' ? 'bg-fav' : accent === 'primary' ? 'bg-primary' : 'bg-secondary'

  return (
    <div className="relative min-h-dvh w-full overflow-hidden">
      <div className="p3-stripes pointer-events-none opacity-40" />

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
        <h1
          style={{ transform: 'skewX(-6deg)' }}
          className={cn(
            !still && 'motion-safe:animate-in motion-safe:slide-in-from-left-12 motion-safe:duration-500 motion-safe:ease-out',
            'font-display text-[15vw] italic leading-[0.8] tracking-tight text-foreground text-balance [overflow-wrap:anywhere] md:text-[9vw]',
            titleClassName,
          )}
        >
          {title}
        </h1>
        <div className={`mt-3 h-1 w-32 ${barClass}`} />
      </div>

      <main
        className={cn(
          'relative z-10 px-4 pb-28 pt-5 md:px-10 md:pb-24 md:pt-8',
          !still && !underCurtain && 'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-400',
        )}
      >
        {children}
      </main>
      <ScrollCue aboveBar />
      <QuickBar />
    </div>
  )
}
