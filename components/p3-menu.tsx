'use client'

import { Flame, Heart, Sparkles, Truck, type LucideIcon } from 'lucide-react'
import dynamic from 'next/dynamic'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { MENU_WORDS, recentItems, type Product, type ViewId } from '@/lib/data'
import { GiftPile, VoteCards } from '@/components/hub-art'
import { IntentLink } from '@/components/intent-link'
import { MenuPhoto } from '@/components/menu-photo'
import { NewHere } from '@/components/new-here'
import { OFFER_LOOK } from '@/components/offer-look'
import { PrefsSwitch } from '@/components/prefs-switch'
import { useIsDesktop } from '@/hooks/use-is-desktop'
import { useFavourites } from '@/lib/favourites'
import { modalOpen } from '@/lib/modal-open'
import { useT } from '@/lib/prefs'
import { useSeason } from '@/lib/use-season'
import { useWishlistEvent } from '@/lib/wishlist-event'

// Computers only: phones don't download its code.
const ProductSlideshow = dynamic(() => import('@/components/product-slideshow').then((m) => m.ProductSlideshow), { ssr: false })

/** Entrance in CSS, so the menu shows before the scripts have loaded. */
const ENTER = 'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-8 motion-safe:duration-500 motion-safe:fill-mode-backwards'
/** The amount inside the banner text, as each language writes it: "$450+", "450 $". */
const AMOUNT = /(\$\d+\+?|\d+\s\$)/
const FOCUS = 'outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'

export function P3Menu({
  onNavigate,
  items = [],
  photos,
  onWhatsNew,
  whatsNewUnseen = false,
}: {
  onNavigate: (id: Exclude<ViewId, 'menu'>) => void
  items?: Product[]
  /** Products of the phone photo, already in the HTML of the home page. */
  photos?: Product[]
  /** Opens the "What's new" guide. */
  onWhatsNew?: () => void
  /** Pulse the button until this release's guide has been read. */
  whatsNewUnseen?: boolean
}) {
  const [active, setActive] = useState(0)
  // Live "NEW" counter for Latest Drops; appears once the catalogue has loaded.
  const newCount = useMemo(() => recentItems(items).length, [items])
  const { count: favCount } = useFavourites()
  const t = useT()
  const season = useSeason()
  const look = OFFER_LOOK[season]
  const eventOn = useWishlistEvent()
  const rootRef = useRef<HTMLElement>(null)
  const isDesktop = useIsDesktop(1024)

  // Arrow keys move through everything marked data-menu; Enter then opens it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown' && e.key !== 'Enter') return
      // Not while a pop-up covers the menu, or an item opened from it is showing.
      if (modalOpen() || !rootRef.current?.offsetParent) return
      const stops = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('[data-menu]') ?? [])
      const at = stops.indexOf(document.activeElement as HTMLElement)
      if (e.key === 'Enter') {
        // Nothing focused yet: open the highlighted word. Otherwise the browser does it.
        if (document.activeElement === document.body) onNavigate(MENU_WORDS[active].id)
        return
      }
      e.preventDefault()
      const from = at >= 0 ? at : active
      stops[Math.min(stops.length - 1, Math.max(0, from + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, onNavigate])

  // Working in another window: the menu's endless animations wait (see data-away in globals.css).
  useEffect(() => {
    const root = document.documentElement
    const away = () => root.setAttribute('data-away', '')
    const here = () => root.removeAttribute('data-away')
    window.addEventListener('blur', away)
    window.addEventListener('focus', here)
    return () => {
      window.removeEventListener('blur', away)
      window.removeEventListener('focus', here)
      here()
    }
  }, [])

  const hubText = eventOn ? t.menu.hubEvent : t.menu.hubVote

  return (
    <main
      ref={rootRef}
      className="relative flex min-h-dvh w-full flex-col overflow-hidden pb-2 pl-5 pr-6 pt-4 md:px-14 md:pb-5 md:pt-6 short:pb-2 short:pt-4"
    >
      {/* soft glow (phones) and moving stripes */}
      <div className="menu-glow pointer-events-none absolute inset-0 md:hidden" />
      <div className="p3-stripes p3-stripes-moving pointer-events-none opacity-70" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-[5px] bg-primary md:w-[6px]" />

      {isDesktop && <ProductSlideshow items={items} onOpenArchive={() => onNavigate('archive')} />}

      <header className="relative z-30 flex items-center gap-3.5 md:grid md:grid-cols-[1fr_minmax(0,24rem)_1fr] md:gap-6 lg:grid-cols-[1fr_minmax(0,34rem)_1fr]">
        <span aria-hidden className="hidden whitespace-nowrap font-display text-[26px] tracking-wide md:block">
          FASHION SEA
        </span>
        {/* Offer banner (opens /burberry); its icons and text follow the season */}
        <button
          type="button"
          onClick={() => onNavigate('countdown')}
          aria-label={t.offer[season].aria}
          className={`menu-offer group relative flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2.5 overflow-hidden px-5 py-2 transition-transform duration-300 hover:scale-[1.02] active:scale-[0.98] md:min-h-13 md:px-8`}
          style={{ clipPath: 'polygon(3% 0, 100% 0, 97% 100%, 0 100%)' }}
        >
          {look.dust && <span className="menu-offer-dust pointer-events-none absolute" aria-hidden />}
          <span className="menu-offer-shine pointer-events-none absolute" aria-hidden />
          <look.Left className="menu-offer-twinkle relative size-4 shrink-0 md:size-5" aria-hidden />
          <span className="relative text-balance font-display text-[15px] leading-tight tracking-wide md:text-xl">
            {t.offer[season].banner.split(AMOUNT).map((part, i) =>
              // split() puts the captured amount at the odd places
              i % 2 ? (
                <span key={i} className="menu-offer-amount mx-0.5 inline-block whitespace-nowrap bg-background px-1.5 text-foreground">
                  {part}
                </span>
              ) : (
                part
              ),
            )}
          </span>
          <look.Right className="menu-offer-pop relative size-4 shrink-0 md:size-5" aria-hidden />
        </button>
        <div className="flex items-center justify-end gap-2">
          <PrefsSwitch />
          {onWhatsNew && (
            <button
              type="button"
              onClick={onWhatsNew}
              className={`relative hidden min-h-[44px] items-center gap-1.5 border border-border bg-background/60 px-3 font-mono text-[11px] font-bold tracking-[0.2em] text-foreground transition-colors hover:border-primary hover:text-primary md:flex ${FOCUS}`}
              style={{ transform: 'skewX(-8deg)' }}
            >
              <span className="flex items-center gap-1.5 whitespace-nowrap" style={{ transform: 'skewX(8deg)' }}>
                <Sparkles className={`size-4 ${whatsNewUnseen ? 'text-primary' : ''}`} aria-hidden />
                {t.whatsNew.button}
              </span>
              {whatsNewUnseen && <UnseenDot className="-right-1.5 -top-1.5" />}
            </button>
          )}
        </div>
      </header>

      <div className="relative z-20 flex flex-1 flex-col gap-[clamp(1rem,2.6svh,1.5rem)] pt-3 md:max-w-[640px] md:justify-center md:gap-[clamp(1.25rem,2.4svh,2rem)] md:py-4 short:gap-5 short:py-2">
        <NewHere onNavigate={onNavigate} />
        <div className="relative flex flex-1 flex-col justify-center py-2 md:block md:flex-none md:py-0">
          <MenuPhoto items={items} photos={photos} className="absolute right-2 top-[calc(50%-2.25rem)]" />
          {/* pointer-events: the empty space beside the words belongs to the photo */}
          <nav aria-label={t.menu.mainMenu} className="pointer-events-none relative flex flex-col gap-[clamp(0.5rem,1.9svh,1.25rem)] md:gap-[clamp(0.25rem,0.9svh,1.25rem)] short:gap-2.5">
            {MENU_WORDS.map((word, i) => {
              const isActive = i === active
              const label = t.section[word.id]
              // The one slanted word: it stands out, and the rest stays easy to read.
              const isDrops = word.id === 'drops'
              const isNew = isDrops && newCount > 0
              return (
                <div key={word.id} className="pointer-events-auto relative w-fit">
                  <button
                    type="button"
                    data-menu
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={() => onNavigate(word.id)}
                    aria-label={isNew ? t.menu.ariaNew(label, newCount) : label}
                    className={`relative flex min-h-[52px] items-center gap-3 text-left outline-none short:min-h-11 ${ENTER}`}
                    style={{ animationDelay: `${i * 70}ms` }}
                  >
                    <span
                      className="relative block px-2.5 py-1 text-[clamp(1.9rem,11vw,2.75rem)] max-md:[&:lang(pl)]:text-[clamp(1.6rem,8.8vw,2.5rem)] max-md:[&:lang(ru)]:text-[clamp(1.6rem,9vw,2.3rem)] md:px-3.5 md:text-[clamp(2.4rem,min(4.7vw,8vh),4.5rem)] short:py-0 short:text-[clamp(2.1rem,5.5vh,2.8rem)]"
                      style={isDrops ? { transform: 'skewX(-7deg) skewY(-1.5deg)' } : undefined}
                    >
                      <span
                        aria-hidden
                        className={`absolute inset-0 origin-left bg-foreground transition-transform duration-300 ${isActive ? 'scale-x-100' : 'scale-x-0'}`}
                        style={{ clipPath: 'polygon(0 0, 100% 0, 96% 100%, 2% 100%)' }}
                      />
                      <span
                        className={`relative flex items-center gap-[0.2em] whitespace-nowrap font-display leading-[1.1] transition-colors duration-150 ${isDrops ? 'italic' : ''} ${
                          isActive ? 'text-background' : word.id === 'archive' ? 'text-primary' : 'text-foreground'
                        }`}
                      >
                        {word.id === 'trending' && (
                          <Flame
                            aria-hidden
                            className={`size-[0.62em] shrink-0 ${isActive ? 'text-destructive' : 'text-primary'}`}
                            fill="currentColor"
                            strokeWidth={0}
                          />
                        )}
                        {label}
                      </span>
                    </span>
                    {isNew && (
                      <span
                        aria-hidden
                        className="absolute left-full top-1/2 -ml-1 -translate-y-1/2 -rotate-6 whitespace-nowrap bg-destructive px-1.5 py-1 font-mono text-[11px] font-bold text-destructive-foreground md:ml-2 md:text-xs"
                      >
                        {t.menu.newBadge(newCount)}
                      </span>
                    )}
                  </button>
                </div>
              )
            })}
          </nav>
        </div>

        {/* Community Hub: the biggest block, with pictures */}
        <button
          type="button"
          data-menu
          onClick={() => onNavigate('community')}
          aria-label={`${t.section.community}: ${eventOn ? `${t.menu.eventAria}. ` : ''}${hubText}`}
          data-wishlist-event={eventOn ? '' : undefined}
          className={`group order-1 flex min-h-[122px] w-full items-center justify-between gap-3 overflow-hidden border-2 border-primary bg-[#06212a] px-4 py-4 short:py-2 text-left text-primary transition-colors hover:bg-[#0a3442] md:order-2 md:min-h-[clamp(140px,20vh,180px)] short:min-h-[124px] md:px-6 ${FOCUS}`}
        >
          <span className="flex min-w-0 flex-col items-start gap-2.5 md:gap-3.5 short:gap-2">
            {eventOn && (
              <span className="flex items-center gap-1.5 whitespace-nowrap bg-destructive px-2 py-1 font-mono text-[11px] font-bold leading-none tracking-wide text-white">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full rounded-full bg-white opacity-75 menu-ping" />
                  <span className="relative inline-flex size-2 rounded-full bg-white" />
                </span>
                {t.menu.live}
              </span>
            )}
            <span
              className="font-display text-[clamp(1.3rem,7.2vw,1.75rem)] leading-[1.06] md:text-[clamp(2.2rem,6vh,3.4rem)] md:tracking-wide"
            >
              {t.section.community}
            </span>
            <span className="text-pretty font-mono text-xs font-bold leading-snug text-foreground md:text-sm">{hubText}</span>
          </span>
          {eventOn ? <GiftPile /> : <VoteCards />}
        </button>

        <div className="order-2 flex gap-3 px-0.5 md:order-1 md:gap-6">
          <Tile
            Icon={Heart}
            title={t.section.favourites}
            sub={favCount > 0 ? t.menu.savedCount(favCount) : t.menu.savedNone}
            onClick={() => onNavigate('favourites')}
          />
          <Tile
            Icon={Truck}
            title={t.menu.shipping}
            sub={t.menu.shippingSub}
            href="/shipping"
          />
        </div>
      </div>

      <nav
        aria-label={t.menu.more}
        className="relative z-20 mt-3 flex flex-wrap justify-between gap-x-3 md:mt-0 md:justify-start md:gap-x-10"
      >
        <TextLink onClick={() => onNavigate('manifesto')}>{t.tab.manifesto}</TextLink>
        <TextLink href="/faq">FAQ</TextLink>
        <TextLink onClick={() => onNavigate('socials')}>{t.tab.socials}</TextLink>
        {onWhatsNew && (
          <TextLink onClick={onWhatsNew} className="md:hidden">
            {t.menu.whatsNew}
            {whatsNewUnseen && <UnseenDot className="-right-2 top-2.5" />}
          </TextLink>
        )}
      </nav>
    </main>
  )
}

function UnseenDot({ className }: { className: string }) {
  return (
    <span className={`absolute flex size-2.5 ${className}`} aria-hidden>
      <span className="absolute inline-flex size-full rounded-full bg-primary opacity-75 menu-ping" />
      <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
    </span>
  )
}

/** Opens a page of its own (href) or a section of the app (onClick). */
function Go({ href, onClick, className, children }: { href?: string; onClick?: () => void; className: string; children: ReactNode }) {
  return href ? (
    <IntentLink href={href} data-menu className={className}>
      {children}
    </IntentLink>
  ) : (
    <button type="button" data-menu onClick={onClick} className={className}>
      {children}
    </button>
  )
}

function Tile({
  Icon,
  title,
  sub,
  ...go
}: {
  Icon: LucideIcon
  title: string
  sub: string
  href?: string
  onClick?: () => void
}) {
  return (
    <Go
      {...go}
      className={`flex min-h-[60px] min-w-0 flex-1 basis-0 items-center gap-2.5 px-3 py-2.5 border border-primary/45 bg-[#06212a] text-left text-foreground transition-colors [transform:skewX(-5deg)] hover:border-primary hover:bg-[#0a3442] md:min-h-[76px] md:gap-4 short:min-h-[60px] md:px-5 ${FOCUS}`}
    >
      <Icon className="size-5 shrink-0 text-primary [transform:skewX(5deg)] md:size-6" aria-hidden />
      <span className="flex min-w-0 flex-col gap-1 [transform:skewX(5deg)]">
        <span className="font-display text-[17px] leading-[1.15] tracking-wide md:text-2xl">{title}</span>
        <span className="font-mono text-xs font-bold leading-snug text-foreground/75">{sub}</span>
      </span>
    </Go>
  )
}

function TextLink({ className = '', children, ...go }: { href?: string; onClick?: () => void; className?: string; children: ReactNode }) {
  return (
    <Go
      {...go}
      className={`relative flex min-h-12 items-center whitespace-nowrap font-mono text-[13px] font-bold text-foreground/85 transition-colors hover:text-primary ${FOCUS} ${className}`}
    >
      {children}
    </Go>
  )
}
