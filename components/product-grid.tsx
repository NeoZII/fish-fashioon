'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Check, Flag, Flame, Shuffle, X } from 'lucide-react'
import { memo, useEffect, useState } from 'react'
import { curtainCovers } from '@/lib/curtain-cover'
import type { Product } from '@/lib/data'
import { ProductImage } from '@/components/product-image'
import { PageLink } from '@/components/page-link'
import { Portal } from '@/components/portal'
import { brandName } from '@/lib/brand-path'
import { itemPath } from '@/lib/item-key'
import { onBuyClick } from '@/lib/buy-gate'
import { BADGE_TOP, useTrending } from '@/lib/trending'
import { FavouriteButton } from '@/components/favourite-button'
import { categoryLabel, type Messages } from '@/lib/i18n'
import { usePriceFormatter, useT } from '@/lib/prefs'

const BATCH_SIZE = 16
/** Cards per block the browser can skip as a whole (.product-group in globals.css). Fills whole rows of 2, 3 and 4. */
const GROUP_SIZE = 48

type Accent = 'primary' | 'secondary' | 'fav'
const ACCENT = {
  primary: {
    tag: 'bg-primary text-primary-foreground',
    price: 'text-primary',
    button: 'bg-primary text-primary-foreground hover:bg-foreground hover:text-background',
  },
  secondary: {
    tag: 'bg-secondary-fill text-secondary-foreground',
    price: 'text-secondary',
    button: 'bg-secondary-fill text-secondary-foreground hover:bg-foreground hover:text-background',
  },
  fav: {
    tag: 'bg-fav text-fav-foreground',
    price: 'text-fav',
    button: 'bg-fav text-fav-foreground hover:bg-foreground hover:text-background',
  },
} satisfies Record<Accent, { tag: string; price: string; button: string }>

const REPORT_ENDPOINT =
  'https://script.google.com/macros/s/AKfycbx9v3aqzotQmh3zlbD6oVh0xdwcoiDt6Z5qzzM7L1ZLABQSNUhAbWZgJooCnRG8hN5w/exec'

/** Sent to the report sheet as-is (English), whatever the visitor's language. */
type ReportReason = 'Dead link' | 'Out of stock'

const SHUFFLE_SEED_KEY = 'catalog-shuffle-seed'

/** True only if this page load was a voluntary browser refresh/reload. */
function isPageReload(): boolean {
  if (typeof window === 'undefined' || !window.performance) return false
  try {
    const [nav] = window.performance.getEntriesByType(
      'navigation',
    ) as PerformanceNavigationTiming[]
    return nav?.type === 'reload'
  } catch {
    return false
  }
}

// Regenerate the seed at most once per page load, so multiple grid mounts in
// the same load share one order instead of each making its own.
let reloadSeedApplied = false

/**
 * Get (or lazily create) a random seed for the catalog order.
 *
 * The seed lives in sessionStorage, so it survives in-session client-side
 * navigation — going into a product and back keeps the same order. A voluntary
 * browser refresh generates a NEW seed (detected via the Navigation Timing
 * API), and a new tab / restarted browser starts fresh as well.
 */
function getSessionSeed(): number {
  if (typeof window === 'undefined') return 1
  try {
    // On a voluntary refresh, mint a new seed once for this page load.
    if (!reloadSeedApplied && isPageReload()) {
      reloadSeedApplied = true
      const seed = Math.floor(Math.random() * 0x7fffffff)
      window.sessionStorage.setItem(SHUFFLE_SEED_KEY, String(seed))
      return seed
    }
    reloadSeedApplied = true

    const existing = window.sessionStorage.getItem(SHUFFLE_SEED_KEY)
    if (existing) return Number(existing)
    const seed = Math.floor(Math.random() * 0x7fffffff)
    window.sessionStorage.setItem(SHUFFLE_SEED_KEY, String(seed))
    return seed
  } catch {
    // sessionStorage unavailable (e.g. privacy mode) — fall back to a random
    // per-mount seed so the grid still renders in a shuffled order.
    return Math.floor(Math.random() * 0x7fffffff)
  }
}

/**
 * Deterministic hash of (seed + product id) mapped to [0, 1). The same seed
 * and id always yield the same rank, which is what makes the order stable
 * within a session.
 */
function seededRank(seed: number, id: string): number {
  let h = seed >>> 0
  for (let i = 0; i < id.length; i++) {
    h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0
  }
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d) >>> 0
  h ^= h >>> 13
  return (h >>> 0) / 0xffffffff
}

/**
 * Shuffle deterministically. Without an override, uses the stable session seed
 * so the order survives in-session navigation. Passing an `overrideSeed`
 * (from the SHUFFLE button) reorders instantly without touching the session
 * seed, so the base order is unaffected.
 */
function shuffle<T extends { id: string }>(input: T[], overrideSeed?: number): T[] {
  const seed = overrideSeed ?? getSessionSeed()
  return [...input].sort((a, b) => seededRank(seed, a.id) - seededRank(seed, b.id))
}

/** Moves the `lead` products that are in the list to its front, in lead order. */
function leadFirst(items: Product[], lead?: Product[]): Product[] {
  if (!lead?.length) return items
  const byId = new Map(items.map((item) => [item.id, item]))
  const first = lead.flatMap((item) => byId.get(item.id) ?? [])
  const taken = new Set(first.map((item) => item.id))
  return [...first, ...items.filter((item) => !taken.has(item.id))]
}

export function ProductGrid({
  items,
  accent = 'primary',
  shuffleItems = true,
  showShuffle = false,
  emptyMessage,
  instant = false,
  lead,
  cardHeading = 'h2',
}: {
  items: Product[]
  accent?: Accent
  /** When false, keep the incoming order (e.g. LATEST DROPS is date-sorted). */
  shuffleItems?: boolean
  /** Show the manual SHUFFLE button (Archive tab). */
  showShuffle?: boolean
  /** Message shown when there are no items to display (default: "nothing here yet"). */
  emptyMessage?: string
  /** Show the first batch without the entrance animation (server-rendered pages, see ViewShell). */
  instant?: boolean
  /**
   * Shuffled grids only: products already in the server HTML. They stay first,
   * so the cards on screen don't jump when the full list arrives. The SHUFFLE
   * button mixes them in with the rest.
   */
  lead?: Product[]
  /** Heading level of the item names: h3 where the grid sits under its own h2. */
  cardHeading?: 'h2' | 'h3'
}) {
  const t = useT()
  const { rank } = useTrending()
  // Shuffled order (only when shuffleItems). Unshuffled grids use `items` as
  // they are, so they render on the server too: week pages, shared lists and
  // the like ship their cards in the HTML for search engines and previews.
  const [shuffled, setShuffled] = useState<Product[] | null>(null)
  const [visible, setVisible] = useState(BATCH_SIZE)
  const [reportTarget, setReportTarget] = useState<Product | null>(null)
  const [showToast, setShowToast] = useState(false)
  // A manual override seed set by the SHUFFLE button, and a key that bumps on
  // each shuffle so the grid replays its staggered entrance animation.
  const [manualSeed, setManualSeed] = useState<number | null>(null)
  const [shuffleKey, setShuffleKey] = useState(0)
  const [spinning, setSpinning] = useState(false)

  const handleReported = () => {
    setReportTarget(null)
    setShowToast(true)
    window.setTimeout(() => setShowToast(false), 2000)
  }

  const handleShuffle = () => {
    const seed = Math.floor(Math.random() * 0x7fffffff)
    setManualSeed(seed)
    setShuffled(shuffle(items, seed))
    setVisible(BATCH_SIZE)
    setShuffleKey((k) => k + 1)
    setSpinning(true)
    window.setTimeout(() => setSpinning(false), 600)
  }

  // Re-order + reset pagination whenever the source list changes
  // (new fetch, category filter, seller switch, or a fresh page load).
  // A manual shuffle seed, if present, is preserved across filter changes.
  useEffect(() => {
    if (!shuffleItems) setShuffled(null)
    else if (manualSeed !== null) setShuffled(shuffle(items, manualSeed))
    else setShuffled(leadFirst(shuffle(items), lead))
    setVisible(BATCH_SIZE)
  }, [items, shuffleItems, manualSeed, lead])

  // A random order can't be decided on the server (it would differ in the
  // browser), so shuffled grids start with `lead`, if any, until the browser
  // has shuffled them.
  const ordered = shuffleItems ? (shuffled ?? lead ?? []) : items

  if (items.length === 0) {
    return (
      <div className="border border-dashed border-border py-24 text-center font-mono text-sm tracking-[0.25em] text-muted-foreground">
        {emptyMessage ?? t.common.emptyDrawer}
      </div>
    )
  }

  const shown = ordered.slice(0, visible)
  const hasMore = visible < ordered.length

  return (
    <div>
      {showShuffle && (
        <div className="mb-6 flex justify-end">
          <button
            type="button"
            onClick={handleShuffle}
            aria-label={t.grid.shuffleAria}
            className="group relative flex items-center gap-2.5 skew-x-[-8deg] overflow-hidden bg-secondary-fill px-6 py-3 font-mono text-xs font-bold tracking-[0.3em] text-secondary-foreground transition-all duration-300 hover:shadow-[0_0_28px_-4px_var(--color-secondary)] active:scale-95"
          >
            {/* sheen swipe on hover */}
            <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            <motion.span
              animate={spinning ? { rotate: 360 } : { rotate: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex skew-x-[8deg]"
            >
              <Shuffle className="size-4" />
            </motion.span>
            <span className="skew-x-[8deg]">{t.grid.shuffle}</span>
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3 md:gap-5">
        {Array.from({ length: Math.ceil(shown.length / GROUP_SIZE) }, (_, g) => (
          <div key={g} className="product-group grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-4">
            {shown.slice(g * GROUP_SIZE, (g + 1) * GROUP_SIZE).map((item, n) => {
              const i = g * GROUP_SIZE + n
              return (
                <ProductCard
                  key={`${shuffleKey}-${item.id}`}
                  product={item}
                  index={i % BATCH_SIZE}
                  instant={instant && i < BATCH_SIZE}
                  Heading={cardHeading}
                  accent={accent}
                  trendingRank={rank.get(item.key)}
                  onReport={setReportTarget}
                />
              )
            })}
          </div>
        ))}
      </div>

      <Portal>
        <ReportModal
          t={t}
          product={reportTarget}
          onClose={() => setReportTarget(null)}
          onReported={handleReported}
        />

        <AnimatePresence>
          {showToast && (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 24 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-0 bottom-20 z-[60] md:bottom-6 flex justify-center px-4"
              role="status"
              aria-live="polite"
            >
              <div className="flex items-center gap-2 skew-x-[-6deg] bg-foreground px-5 py-3 font-mono text-xs font-bold tracking-[0.2em] text-background shadow-lg">
                <Check className="size-4 shrink-0" />
                {t.grid.reported}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Portal>

      {hasMore && (
        <div className="mt-10 flex flex-col items-center gap-3">
          <span className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground">
            {String(Math.min(visible, ordered.length)).padStart(2, '0')} / {String(ordered.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => setVisible((v) => v + BATCH_SIZE)}
            className={`skew-x-[-8deg] px-8 py-3 font-mono text-xs font-bold tracking-[0.3em] transition-colors ${ACCENT[accent].button}`}
          >
            {t.grid.loadMore}
          </button>
        </div>
      )}
    </div>
  )
}

/** The card leans towards a moving mouse. Straight on the element: no React work, nothing running at rest. */
function tilt(e: React.PointerEvent<HTMLElement>) {
  // Scrolling moves cards under a still mouse; only a moving one counts.
  if (e.pointerType !== 'mouse' || (!e.movementX && !e.movementY)) return
  const el = e.currentTarget
  const rect = el.getBoundingClientRect()
  const px = (e.clientX - rect.left) / rect.width - 0.5
  const py = (e.clientY - rect.top) / rect.height - 0.5
  el.style.transform = `perspective(1000px) rotateX(${(-py * 8).toFixed(1)}deg) rotateY(${(px * 8).toFixed(1)}deg)`
}
function untilt(e: React.PointerEvent<HTMLElement>) {
  e.currentTarget.style.transform = ''
}

/** Remembered (memo): "Load more" draws the new cards only, not the ones already there. */
const ProductCard = memo(function ProductCard({
  product,
  index,
  accent,
  trendingRank,
  instant,
  Heading,
  onReport,
}: {
  product: Product
  index: number
  accent: Accent
  /** 1-based rank in Trending (shown as a flame badge for the top ones). */
  trendingRank?: number
  instant: boolean
  Heading: 'h2' | 'h3'
  onReport: (product: Product) => void
}) {
  const t = useT()
  const price = usePriceFormatter()(product.price)
  const [underCurtain] = useState(curtainCovers)

  const tagClass = ACCENT[accent].tag
  const priceClass = ACCENT[accent].price
  const mainPrice = price.main ?? (price.cny ? null : price.raw)

  return (
    // Flat on purpose: with 3D layers inside the card (preserve-3d,
    // translateZ), Chrome misses taps on BUY further down the page.
    <div
      onPointerMove={tilt}
      onPointerLeave={untilt}
      className={`product-card group flex h-full flex-col overflow-hidden rounded-md border border-border bg-card ${instant || underCurtain ? '' : 'product-card-in'}`}
      style={{ animationDelay: `${Math.min(index, 8) * 25}ms` }}
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        <PageLink
          href={itemPath(product)}
          aria-label={t.grid.viewAria(product.title)}
          className="absolute inset-0 z-0"
        />
        <ProductImage
          src={product.image}
          alt={product.title}
          // First row loads immediately; the rest only as they scroll into view.
          loading={index < 4 ? 'eager' : 'lazy'}
          // Already in the HTML: fetch the photos on screen before the scripts.
          fetchPriority={instant && index < 2 ? 'high' : undefined}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-black/60 to-transparent" />
        <span
          className={`pointer-events-none absolute left-2 top-2 skew-x-[-8deg] px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.2em] ${tagClass}`}
        >
          {categoryLabel(t, product.category)}
        </span>
        {trendingRank !== undefined && trendingRank <= BADGE_TOP && (
          <span
            className="pointer-events-none absolute left-2 top-8 flex skew-x-[-8deg] items-center gap-1 bg-orange-500 px-2 py-0.5 font-mono text-[9px] font-bold tracking-[0.15em] text-black"
            title={t.trending.hot}
          >
            <Flame className="size-3" fill="currentColor" strokeWidth={0} aria-hidden />#{trendingRank}
            <span className="sr-only"> {t.trending.hot}</span>
          </span>
        )}
        <FavouriteButton itemKey={product.key} title={product.title} className="absolute right-2 top-2 z-10" />
        <button
          type="button"
          onClick={() => onReport(product)}
          aria-label={t.grid.reportAria(product.title)}
          title={t.grid.reportTitle}
          className="absolute right-3 top-12 z-10 flex size-7 items-center justify-center rounded-full bg-black/55 text-white/70 transition-colors before:absolute before:-inset-x-2 before:-bottom-3 before:-top-1 before:content-[''] hover:bg-black/75 hover:text-white"
        >
          <Flag className="size-3.5" />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          {brandName(product)}
        </span>
        <Heading className="font-display text-base italic leading-tight tracking-wide text-foreground text-balance">
          <PageLink href={itemPath(product)} className="hover:text-primary">
            {product.title}
          </PageLink>
        </Heading>
        {/* Phones/small tablets: price line, then a full-width BUY (prices in €
            and longer BUY labels don't fit side by side in a half-width card). */}
        <div className="mt-auto flex flex-col gap-2.5 pt-3 md:flex-row md:items-end md:justify-between md:gap-2">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 leading-none md:flex-1 md:flex-col md:items-start md:gap-0">
            {mainPrice && (
              <span className={`font-mono text-sm font-semibold tabular-nums md:truncate md:text-base ${priceClass}`}>
                {mainPrice}
              </span>
            )}
            {price.cny && (
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground md:mt-1 md:max-w-full md:truncate">
                {price.cny}
              </span>
            )}
          </div>
          <a
            href={product.link || '#'}
            target="_blank"
            rel="noopener noreferrer sponsored"
            onClick={(e) => onBuyClick(e, product)}
            className="flex min-h-[40px] skew-x-[-8deg] items-center justify-center gap-1 bg-foreground px-4 py-2 font-mono text-[11px] font-bold tracking-[0.2em] text-background transition-colors hover:bg-primary hover:text-primary-foreground md:shrink-0"
            aria-label={t.grid.buyAria(product.title)}
          >
            {t.common.buy}
            <ArrowUpRight className="size-3.5" />
          </a>
        </div>
      </div>
    </div>
  )
})

function ReportModal({
  t,
  product,
  onClose,
  onReported,
}: {
  t: Messages
  product: Product | null
  onClose: () => void
  onReported: () => void
}) {
  const [reason, setReason] = useState<ReportReason | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Reset selection each time a new product is opened.
  useEffect(() => {
    if (product) {
      setReason(null)
      setSubmitting(false)
    }
  }, [product])

  const open = product !== null
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
    // onClose is a new function on every render of the grid.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const handleSubmit = async () => {
    if (!product || !reason || submitting) return
    setSubmitting(true)
    try {
      await fetch(REPORT_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: product.title,
          reason,
          productUrl: product.link || '',
        }),
      })
    } catch (err) {
      console.log('[v0] report submit error:', err)
    }
    onReported()
  }

  const reasons: ReportReason[] = ['Dead link', 'Out of stock']

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/70 p-4 backdrop-blur-sm sm:items-center"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={t.grid.reportDialog}
        >
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-md border border-border bg-card p-5"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground">
                  {t.grid.reportItem}
                </span>
                <h3 className="mt-1 font-display text-lg italic leading-tight tracking-wide text-foreground text-balance">
                  {product.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.common.close}
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {reasons.map((r) => {
                const active = reason === r
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    aria-pressed={active}
                    className={`skew-x-[-6deg] px-3 py-3 font-mono text-[11px] font-bold tracking-[0.15em] transition-colors ${
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border bg-transparent text-foreground hover:border-primary'
                    }`}
                  >
                    {r === 'Dead link' ? t.grid.deadLink : t.grid.outOfStock}
                  </button>
                )
              })}
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!reason || submitting}
              className="mt-5 w-full skew-x-[-6deg] bg-foreground px-4 py-3 font-mono text-xs font-bold tracking-[0.3em] text-background transition-colors hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? t.grid.sending : t.grid.submit}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/**
 * Placeholder cards shown while the catalogue downloads, so a grid page shows
 * its title, filters and layout at once instead of a full-screen spinner.
 * Plain CSS (no animation library), same card shape as ProductCard.
 */
export function GridSkeleton({ count = 8 }: { count?: number }) {
  const t = useT()
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{t.common.loadingSr}</span>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-4" aria-hidden>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex flex-col overflow-hidden rounded-md border border-border bg-card">
            <div className="aspect-[4/5] animate-pulse bg-muted" />
            <div className="flex flex-col gap-2 p-3">
              <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
