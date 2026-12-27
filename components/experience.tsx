'use client'

import dynamic from 'next/dynamic'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Product, ViewId } from '@/lib/data'
import { VIEW_PATHS, viewFromPath } from '@/lib/sections'
import { useGlobalItems } from '@/hooks/use-global-items'
import { P3Menu } from '@/components/p3-menu'
import { PromoModal, promoWillShow } from '@/components/promo-modal'
import type { GuideTab } from '@/components/whats-new'
import { hasSeenRelease, isReturningVisitor, markReleaseSeen, PROMO_CLOSED_EVENT } from '@/lib/whats-new'
import { modalOpen } from '@/lib/modal-open'
import { CURTAIN_MS, TransitionCurtain, type CurtainPhase } from '@/components/transition-curtain'
import { NavContext } from '@/components/nav-context'
import { OPEN_SECTION_EVENT } from '@/components/section-link'
import type { BrandInfo } from '@/components/views/the-archive'
import { lazyView } from '@/lib/lazy-view'
import { OpenPageContext } from '@/components/page-link'
import { itemPath, keyFromSlug } from '@/lib/item-key'
import { useT } from '@/lib/prefs'
import { sellerItems, type SellerSummary } from '@/lib/sellers'
import { similarItems } from '@/lib/similar'
import { SITE_URL } from '@/lib/site'
import { useSeason } from '@/lib/use-season'

const WhatsNew = dynamic(() => import('@/components/whats-new').then((m) => m.WhatsNew), { ssr: false })

// Every section's code loads on demand, so the first page stays light. After it
// has loaded, the browser fetches the others in its spare time (see warmUp).
const LatestDrops = lazyView(
  dynamic(() => import('@/components/views/latest-drops').then((m) => m.LatestDrops)),
  () => import('@/components/views/latest-drops').then((m) => m.LatestDrops),
)
const Trending = lazyView(
  dynamic(() => import('@/components/views/trending').then((m) => m.Trending)),
  () => import('@/components/views/trending').then((m) => m.Trending),
)
const TheArchive = lazyView(
  dynamic(() => import('@/components/views/the-archive').then((m) => m.TheArchive)),
  () => import('@/components/views/the-archive').then((m) => m.TheArchive),
)
const Sellers = lazyView(
  dynamic(() => import('@/components/views/sellers').then((m) => m.Sellers)),
  () => import('@/components/views/sellers').then((m) => m.Sellers),
)
const CommunityHub = lazyView(
  dynamic(() => import('@/components/views/community').then((m) => m.CommunityHub)),
  () => import('@/components/views/community').then((m) => m.CommunityHub),
)
const Favourites = lazyView(
  dynamic(() => import('@/components/views/favourites').then((m) => m.Favourites)),
  () => import('@/components/views/favourites').then((m) => m.Favourites),
)
const Manifesto = lazyView(
  dynamic(() => import('@/components/views/manifesto').then((m) => m.Manifesto)),
  () => import('@/components/views/manifesto').then((m) => m.Manifesto),
)
const Socials = lazyView(
  dynamic(() => import('@/components/views/socials').then((m) => m.Socials)),
  () => import('@/components/views/socials').then((m) => m.Socials),
)
const Countdown = lazyView(
  dynamic(() => import('@/components/views/countdown').then((m) => m.Countdown)),
  () => import('@/components/views/countdown').then((m) => m.Countdown),
)

const ItemView = lazyView(
  dynamic(() => import('@/components/item-view').then((m) => m.ItemView)),
  () => import('@/components/item-view').then((m) => m.ItemView),
)
const SellerView = lazyView(
  dynamic(() => import('@/components/seller-view').then((m) => m.SellerView)),
  () => import('@/components/seller-view').then((m) => m.SellerView),
)

/** In the order people usually open them. */
const SECTIONS = {
  drops: LatestDrops,
  trending: Trending,
  archive: TheArchive,
  sellers: Sellers,
  community: CommunityHub,
  favourites: Favourites,
  manifesto: Manifesto,
  socials: Socials,
  countdown: Countdown,
} satisfies Record<Exclude<ViewId, 'menu'>, { load: () => Promise<void> }>

const loadSection = async (view: ViewId) => {
  if (view !== 'menu') await SECTIONS[view].load()
}

const sleep = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms))

/** Fetches the other sections once the page is up and idle; not on a data-saving connection. */
function warmUp(): () => void {
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  if (saving) return () => {}
  let stopped = false
  const run = async () => {
    for (const section of Object.values(SECTIONS)) {
      if (stopped) return
      await sleep(150)
      // Failing here is harmless: opening the section tries again.
      await section.load().catch(() => {})
    }
  }
  const timer = window.setTimeout(run, document.readyState === 'complete' ? 1000 : 2500)
  return () => {
    stopped = true
    window.clearTimeout(timer)
  }
}

/** An item or seller page shown over the section it was opened from. */
type InPlacePage =
  | { path: string; kind: 'item'; item: Product; similar: Product[] }
  | { path: string; kind: 'seller'; seller: string; items: Product[] }

/** The page for /item/… and /seller/…, made from the catalogue in the browser; null if it isn't one or isn't in there. */
function findPage(path: string, items: Product[]): InPlacePage | null {
  const [, kind, slug, extra] = path.split('/')
  if (!slug || extra) return null
  if (kind === 'item') {
    const item = items.find((i) => i.key === keyFromSlug(slug))
    return item ? { path, kind, item, similar: similarItems(items, item) } : null
  }
  if (kind === 'seller') {
    const own = sellerItems(items, slug)
    return own.length ? { path, kind, seller: own[0].seller, items: own } : null
  }
  return null
}

export function Experience({
  initialView = 'menu',
  initialBrand,
  starter,
  starterInfo,
  starterSellers,
}: {
  initialView?: ViewId
  /** Brand pre-selected in All Items (brand pages). */
  initialBrand?: string
  /** First products of `initialView`, already in the page's HTML: shown until the catalogue lands. The menu's are its phone photos. */
  starter?: Product[]
  /** Item count (and a brand's top categories), for the intro shown with `starter`. */
  starterInfo?: BrandInfo
  /** The seller directory, already in the HTML of /sellers. */
  starterSellers?: SellerSummary[]
}) {
  const { globalItems, loading } = useGlobalItems()
  const t = useT()
  const season = useSeason()
  // When this component remounts after a client-side navigation (e.g. Back
  // from an item page), trust the address over the route's default view. Not
  // window.location: during a link's navigation it still holds the old page.
  const pathname = usePathname()
  const [view, setView] = useState<ViewId>(() => viewFromPath(pathname) ?? initialView)
  const [archiveBrand, setArchiveBrand] = useState(initialBrand ?? 'ALL')
  const [curtain, setCurtain] = useState<CurtainPhase | null>(null)
  const lock = useRef(false)
  /** The section on screen, or the one on its way. */
  const targetRef = useRef(view)

  useEffect(warmUp, [])
  const router = useRouter()
  useEffect(() => {
    // Shipping is a page of its own; fetch it early like the sections above.
    const timer = window.setTimeout(() => router.prefetch('/shipping'), 3500)
    return () => window.clearTimeout(timer)
  }, [router])

  // Item and seller pages open over the section, which stays as it was (search,
  // filters, scroll position) for when the visitor comes back.
  const [page, setPage] = useState<InPlacePage | null>(() => findPage(pathname, globalItems))
  /** Item or seller page to show when a running curtain transition ends (Back pressed meanwhile). */
  const pageAfter = useRef<InPlacePage | null>(null)
  const pageRef = useRef(page)
  pageRef.current = page
  const scrolls = useRef(new Map<string, number>())
  /** Where to scroll once the new page is on screen. */
  const scrollTarget = useRef<number | null>(null)
  useLayoutEffect(() => {
    if (scrollTarget.current === null) return
    window.scrollTo({ top: scrollTarget.current, behavior: 'instant' })
    scrollTarget.current = null
  }, [page])

  const showPage = useCallback((next: InPlacePage | null, top: number) => {
    scrollTarget.current = top
    setPage(next)
  }, [])

  const openPage = useCallback(
    (href: string) => {
      if (href === window.location.pathname) return true
      const next = lock.current ? null : findPage(href, globalItems)
      if (!next) return false
      scrolls.current.set(window.location.pathname, window.scrollY)
      window.history.pushState(null, '', href)
      showPage(next, 0)
      return true
    },
    [globalItems, showPage],
  )
  const closePage = useCallback(() => window.history.back(), [])

  // Have the code of those pages ready before the first tap.
  useEffect(() => {
    if (loading) return
    const get = () => {
      // Failing here is harmless: the first tap tries again.
      void ItemView.load().catch(() => {})
      void SellerView.load().catch(() => {})
    }
    // Sections full of items need it at once; the menu can wait for a quiet moment.
    const id = window.setTimeout(get, targetRef.current === 'menu' ? 1500 : 300)
    return () => window.clearTimeout(id)
  }, [loading])

  /** Curtain transition to another view; `push` adds a browser history entry. */
  const transition = useCallback(async (target: ViewId, push: boolean) => {
    if (target === targetRef.current && (!pageRef.current || lock.current)) return
    targetRef.current = target
    pageAfter.current = null
    if (push) window.history.pushState(null, '', VIEW_PATHS[target])
    // Mid-animation (e.g. rapid Back presses): the running transition ends on the newest target.
    if (lock.current) return
    lock.current = true
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!still) setCurtain('cover')
    const covered = sleep(still ? 0 : CURTAIN_MS.cover)
    let shown: ViewId
    do {
      shown = targetRef.current
      try {
        await loadSection(shown)
      } catch {
        // The code can't be fetched any more (e.g. a new version went live): load the page itself.
        window.location.reload()
        return
      }
      await covered
      if (shown !== targetRef.current) continue
      // Swap the view while the screen is fully covered, then open the curtain on it.
      setView(shown)
      setPage(pageAfter.current)
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (still) continue
      setCurtain('open')
      await sleep(CURTAIN_MS.open)
    } while (shown !== targetRef.current)
    setCurtain(null)
    lock.current = false
  }, [])

  // A search carried from Sellers into All Items.
  const [archiveQuery, setArchiveQuery] = useState('')
  const navigate = useCallback(
    (target: ViewId) => {
      setArchiveQuery('')
      transition(target, true)
    },
    [transition],
  )
  const searchAll = useCallback(
    (query: string) => {
      setArchiveQuery(query)
      transition('archive', true)
    },
    [transition],
  )

  // Keep the browser tab title in sync with the section on screen, in the
  // visitor's language. Next.js writes the (English) metadata title into
  // <head> after the page starts, so re-apply ours whenever it gets replaced.
  useEffect(() => {
    const title = page
      ? `${page.kind === 'item' ? page.item.title : page.seller} · Fashion Sea`
      : view === 'menu'
        ? 'Fashion Sea'
        : view === 'archive' && archiveBrand !== 'ALL'
          ? `${archiveBrand} · Fashion Sea`
          : `${view === 'countdown' ? t.offer[season].tab : t.tab[view]} · Fashion Sea`
    const apply = () => {
      if (document.title !== title) document.title = title
    }
    apply()
    const observer = new MutationObserver(apply)
    observer.observe(document.head, { childList: true, subtree: true, characterData: true })
    return () => observer.disconnect()
  }, [view, page, t, archiveBrand, season])

  // Browser Back/Forward between sections plays the same curtain transition.
  useEffect(() => {
    const onPop = () => {
      const path = window.location.pathname
      const top = scrolls.current.get(path) ?? 0
      const next = findPage(path, globalItems)
      if (next) {
        if (lock.current) pageAfter.current = next
        showPage(next, top)
        return
      }
      const target = viewFromPath(path) ?? (path.startsWith('/brand/') ? 'archive' : null)
      if (!target) return // a page of its own: Next.js opens it
      // Back from an item or seller to the section under it.
      if (target === targetRef.current) {
        pageAfter.current = null
        showPage(null, top)
      } else transition(target, false)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [transition, showPage, globalItems])

  // Section links outside this component, e.g. in the BUY pop-up.
  useEffect(() => {
    const onOpen = (e: Event) => {
      e.preventDefault()
      navigate((e as CustomEvent<ViewId>).detail)
    }
    window.addEventListener(OPEN_SECTION_EVENT, onOpen)
    return () => window.removeEventListener(OPEN_SECTION_EVENT, onOpen)
  }, [navigate])

  const back = useCallback(() => navigate('menu'), [navigate])

  // "What's new" guide: once per release, after the promo pop-up, on the menu.
  const [guideOpen, setGuideOpen] = useState(false)
  /** Its code loads the first time it opens. */
  const [guideUsed, setGuideUsed] = useState(false)
  const [guideTab, setGuideTab] = useState<GuideTab>('back')
  const [guideUnseen, setGuideUnseen] = useState(false)
  const [guidePending, setGuidePending] = useState(false)

  useEffect(() => {
    setGuideTab(isReturningVisitor() ? 'back' : 'new')
    if (hasSeenRelease()) return
    setGuideUnseen(true)
    if (!promoWillShow()) {
      const timer = window.setTimeout(() => setGuidePending(true), 1400)
      return () => window.clearTimeout(timer)
    }
    const onPromoClosed = () => window.setTimeout(() => setGuidePending(true), 450)
    window.addEventListener(PROMO_CLOSED_EVENT, onPromoClosed, { once: true })
    return () => window.removeEventListener(PROMO_CLOSED_EVENT, onPromoClosed)
  }, [])

  // Don't cover a section someone came to see: wait until they're on the menu.
  useEffect(() => {
    if (guidePending && view === 'menu' && !curtain && !modalOpen()) {
      setGuidePending(false)
      setGuideUsed(true)
      setGuideOpen(true)
    }
  }, [guidePending, view, curtain])

  const closeGuide = useCallback(() => {
    markReleaseSeen()
    setGuideUnseen(false)
    setGuidePending(false)
    setGuideOpen(false)
  }, [])

  const openGuide = useCallback(() => {
    setGuideUsed(true)
    setGuideOpen(true)
  }, [])

  const openFromGuide = useCallback(
    (target: Exclude<ViewId, 'menu'>) => {
      closeGuide()
      navigate(target)
    },
    [closeGuide, navigate],
  )

  return (
    <NavContext.Provider value={navigate}>
    <OpenPageContext.Provider value={openPage}>
    <div className="relative min-h-dvh bg-background">
      <PromoModal view={view} />
      {guideUsed && <WhatsNew open={guideOpen} initialTab={guideTab} onClose={closeGuide} onOpen={openFromGuide} />}
      <TransitionCurtain phase={curtain} />
      {page?.kind === 'item' && (
        <ItemView.View
          key={page.path}
          item={page.item}
          similar={page.similar}
          shareUrl={`${SITE_URL}${itemPath(page.item)}`}
          onBack={closePage}
        />
      )}
      {page?.kind === 'seller' && (
        <SellerView.View key={page.path} seller={page.seller} items={page.items} onBack={closePage} />
      )}
      <div key={view} hidden={Boolean(page)}>
        {view === 'menu' && (
          <P3Menu
            onNavigate={navigate}
            items={globalItems}
            photos={initialView === 'menu' ? starter : undefined}
            onWhatsNew={openGuide}
            whatsNewUnseen={guideUnseen}
          />
        )}
        {view === 'drops' && (
          <LatestDrops.View
            items={globalItems}
            loading={loading}
            onBack={back}
            starter={initialView === 'drops' ? starter : undefined}
          />
        )}
        {view === 'trending' && (
          <Trending.View
            items={globalItems}
            loading={loading}
            onBack={back}
            starter={initialView === 'trending' ? starter : undefined}
          />
        )}
        {view === 'archive' && (
          <TheArchive.View
            items={globalItems}
            loading={loading}
            onBack={back}
            // A carried search covers every brand, also when the visit began on a brand page.
            initialBrand={archiveQuery ? undefined : initialBrand}
            starter={initialView === 'archive' && !archiveQuery ? starter : undefined}
            starterInfo={starterInfo}
            initialQuery={archiveQuery}
            onBrandChange={setArchiveBrand}
          />
        )}
        {view === 'sellers' && (
          <Sellers.View
            items={globalItems}
            loading={loading}
            onBack={back}
            onSearchAll={searchAll}
            starter={starterSellers}
          />
        )}
        {view === 'manifesto' && <Manifesto.View onBack={back} />}
        {view === 'socials' && <Socials.View onBack={back} />}
        {view === 'countdown' && <Countdown.View onBack={back} />}
        {view === 'community' && <CommunityHub.View onBack={back} />}
        {view === 'favourites' && (
          <Favourites.View items={globalItems} loading={loading} onBack={back} onNavigate={navigate} />
        )}
      </div>
    </div>
    </OpenPageContext.Provider>
    </NavContext.Provider>
  )
}
