'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Product, ViewId } from '@/lib/data'
import { VIEW_PATHS, viewFromPath } from '@/lib/sections'
import { useGlobalItems } from '@/hooks/use-global-items'
import { P3Menu } from '@/components/p3-menu'
import { PromoModal, promoWillShow } from '@/components/promo-modal'
import { WhatsNew, type GuideTab } from '@/components/whats-new'
import { hasSeenRelease, isReturningVisitor, markReleaseSeen, PROMO_CLOSED_EVENT } from '@/lib/whats-new'
import { modalOpen } from '@/lib/modal-open'
import { LoadingScreen } from '@/components/loading-screen'
import { TransitionCurtain } from '@/components/transition-curtain'
import { LatestDrops } from '@/components/views/latest-drops'
import { TheArchive, type BrandInfo } from '@/components/views/the-archive'
import { Sellers } from '@/components/views/sellers'
import { Manifesto } from '@/components/views/manifesto'
import { Socials } from '@/components/views/socials'
import { Countdown } from '@/components/views/countdown'
import { Favourites } from '@/components/views/favourites'
import { Trending } from '@/components/views/trending'
import { NavContext } from '@/components/nav-context'
import { OPEN_SECTION_EVENT } from '@/components/section-link'
import { useT } from '@/lib/prefs'
import { useSeason } from '@/lib/use-season'

// Loaded on demand: most visits never open the Community Hub.
const CommunityHub = dynamic(() => import('@/components/views/community').then((m) => m.CommunityHub))

export function Experience({
  initialView = 'menu',
  initialBrand,
  starter,
  starterInfo,
}: {
  initialView?: ViewId
  /** Brand pre-selected in All Items (brand pages). */
  initialBrand?: string
  /** First products of `initialView`, already in the page's HTML: shown until the catalogue lands. */
  starter?: Product[]
  /** Item count (and a brand's top categories), for the intro shown with `starter`. */
  starterInfo?: BrandInfo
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
  const [curtain, setCurtain] = useState(false)
  const lock = useRef(false)
  const viewRef = useRef(view)
  viewRef.current = view

  /** Curtain transition to another view; `push` adds a browser history entry. */
  const transition = useCallback((target: ViewId, push: boolean) => {
    if (target === viewRef.current) return
    if (push) window.history.pushState(null, '', VIEW_PATHS[target])
    if (lock.current) {
      // Mid-animation (e.g. rapid Back presses): switch without a second curtain.
      setView(target)
      return
    }
    lock.current = true
    setCurtain(true)
    // swap the view while the screen is fully covered
    window.setTimeout(() => {
      setView(target)
      window.scrollTo({ top: 0 })
    }, 440)
    // lift the curtain
    window.setTimeout(() => {
      setCurtain(false)
      lock.current = false
    }, 980)
  }, [])

  const navigate = useCallback((target: ViewId) => transition(target, true), [transition])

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
    const onPop = () => {
      const path = window.location.pathname
      // A brand page is All Items with that brand picked.
      transition(viewFromPath(path) ?? (path.startsWith('/brand/') ? 'archive' : 'menu'), false)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [transition])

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
      setGuideOpen(true)
    }
  }, [guidePending, view, curtain])

  const closeGuide = useCallback(() => {
    markReleaseSeen()
    setGuideUnseen(false)
    setGuidePending(false)
    setGuideOpen(false)
  }, [])

  const openGuide = useCallback(() => setGuideOpen(true), [])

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
      <WhatsNew open={guideOpen} initialTab={guideTab} onClose={closeGuide} onOpen={openFromGuide} />
      <TransitionCurtain show={curtain} />
      <div key={view}>
        {view === 'menu' && (
          <P3Menu onNavigate={navigate} items={globalItems} onWhatsNew={openGuide} whatsNewUnseen={guideUnseen} />
        )}
        {view === 'drops' && (
          <LatestDrops
            items={globalItems}
            loading={loading}
            onBack={back}
            starter={initialView === 'drops' ? starter : undefined}
          />
        )}
        {view === 'trending' && (
          <Trending
            items={globalItems}
            loading={loading}
            onBack={back}
            starter={initialView === 'trending' ? starter : undefined}
          />
        )}
        {view === 'archive' && (
          <TheArchive
            items={globalItems}
            loading={loading}
            onBack={back}
            initialBrand={initialBrand}
            starter={initialView === 'archive' ? starter : undefined}
            starterInfo={starterInfo}
            onBrandChange={setArchiveBrand}
          />
        )}
        {view === 'sellers' && (loading ? <LoadingScreen /> : <Sellers items={globalItems} onBack={back} />)}
        {view === 'manifesto' && <Manifesto onBack={back} />}
        {view === 'socials' && <Socials onBack={back} />}
        {view === 'countdown' && <Countdown onBack={back} />}
        {view === 'community' && <CommunityHub onBack={back} />}
        {view === 'favourites' && (
          <Favourites items={globalItems} loading={loading} onBack={back} onNavigate={navigate} />
        )}
      </div>
    </div>
    </NavContext.Provider>
  )
}
