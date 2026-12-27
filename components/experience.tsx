'use client'

import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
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
import type { BrandInfo } from '@/components/views/the-archive'
import { lazyView } from '@/lib/lazy-view'
import { useT } from '@/lib/prefs'
import type { SellerSummary } from '@/lib/sellers'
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
  // from an item page), trust the address bar over the route's default view.
  const [view, setView] = useState<ViewId>(() =>
    typeof window === 'undefined' ? initialView : (viewFromPath(window.location.pathname) ?? initialView),
  )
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

  /** Curtain transition to another view; `push` adds a browser history entry. */
  const transition = useCallback(async (target: ViewId, push: boolean) => {
    if (target === targetRef.current) return
    targetRef.current = target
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
      window.scrollTo({ top: 0 })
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
    const title =
      view === 'menu'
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
  }, [view, t, archiveBrand, season])

  // Browser Back/Forward between sections plays the same curtain transition.
  useEffect(() => {
    const onPop = () => transition(viewFromPath(window.location.pathname) ?? 'menu', false)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [transition])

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
    <div className="relative min-h-dvh bg-background">
      <PromoModal view={view} />
      {guideUsed && <WhatsNew open={guideOpen} initialTab={guideTab} onClose={closeGuide} onOpen={openFromGuide} />}
      <TransitionCurtain phase={curtain} />
      <div key={view}>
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
    </NavContext.Provider>
  )
}
