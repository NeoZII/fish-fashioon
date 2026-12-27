'use client'

import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Play, Sparkles, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ProductImage } from '@/components/product-image'
import { SectionLink } from '@/components/section-link'
import {
  BUY_GATE_EVENT,
  dueOnReturn,
  markReminded,
  onSignupClick,
  rememberAccount,
  SIGNUP_URL,
  stopAwaiting,
  type GateItem,
  type GateRequest,
} from '@/lib/buy-gate'
import { modalOpen } from '@/lib/modal-open'
import { usePriceFormatter, useT } from '@/lib/prefs'

const PRIMARY =
  'flex min-h-[52px] w-full items-center justify-between gap-3 bg-primary px-5 py-2 text-left text-primary-foreground transition-[filter] hover:brightness-110'
const SECONDARY =
  'flex min-h-[48px] w-full items-center justify-between gap-3 border border-border px-5 py-2 text-left text-foreground transition-colors hover:border-foreground'

/** Lets the page settle before a pop-up opens by itself. */
const RETURN_DELAY_MS = 600

/** Photo, name and price of the picked item. */
function PickedItem({ item, className = '' }: { item: GateItem; className?: string }) {
  const price = usePriceFormatter()(item.price)
  return (
    <div className={`flex items-center gap-3 border border-border bg-background p-2 ${className}`}>
      <ProductImage src={item.image} alt="" loading="eager" className="size-[72px] shrink-0 object-cover" />
      <div className="min-w-0">
        <p className="line-clamp-2 font-mono text-xs leading-relaxed text-foreground">{item.title}</p>
        <p className="mt-1 font-mono text-sm font-bold tabular-nums text-primary">{price.main ?? price.cny ?? price.raw}</p>
      </div>
    </div>
  )
}

/**
 * The Kakobuy sign-up gate (see lib/buy-gate.ts): the sheet any BUY link opens
 * through a window event, and the reminder for people who never finished.
 * Mounted once in the root layout. All choices are real links
 * (target=_blank), which in-app browsers like TikTok's handle better than
 * window.open.
 */
export function BuyGate() {
  const t = useT()
  const onItemPage = usePathname().startsWith('/item/')
  const [request, setRequest] = useState<GateRequest | null>(null)
  const [reminder, setReminder] = useState<GateItem | null>(null)
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onOpen = (e: Event) => {
      setReminder(null)
      setRequest((e as CustomEvent<GateRequest>).detail)
    }
    window.addEventListener(BUY_GATE_EVENT, onOpen)
    return () => window.removeEventListener(BUY_GATE_EVENT, onOpen)
  }, [])

  // Someone who left to sign up is back: a new visit, a reload, the browser's
  // Back button, or this tab coming to the front again.
  useEffect(() => {
    let timer: number | undefined
    const check = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        if (document.visibilityState !== 'visible' || modalOpen()) return
        const due = dueOnReturn()
        if (!due) return
        if (due.show === 'question') {
          setReminder(null)
          setRequest({ item: due.item, step: 'returned' })
        } else {
          markReminded()
          setReminder(due.item)
        }
      }, RETURN_DELAY_MS)
    }
    check()
    document.addEventListener('visibilitychange', check)
    window.addEventListener('pageshow', check)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('pageshow', check)
    }
  }, [])

  const close = useCallback(() => {
    stopAwaiting()
    setRequest(null)
  }, [])

  const open = request !== null
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    sheetRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, close])

  /** New tab to the sign-up page; the question is waiting here when they return. */
  const startSignup = (item: GateItem) => {
    onSignupClick('gate', item)
    setReminder(null)
    setRequest({ item, step: 'returned' })
  }

  const openItem = (account: 'confirmed' | 'existing') => {
    rememberAccount(account)
    setReminder(null)
    setRequest(null)
  }

  return (
    <>
      <AnimatePresence>
        {request && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[110] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-labelledby="buy-gate-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              ref={sheetRef}
              tabIndex={-1}
              className="relative max-h-[94dvh] w-full max-w-md overflow-y-auto border border-border bg-card pb-[env(safe-area-inset-bottom)] outline-none"
            >
              <div className="h-1.5 w-full bg-primary" />
              <button
                type="button"
                onClick={close}
                aria-label={t.common.close}
                className="absolute right-3 top-4 flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-5" />
              </button>

              {request.step === 'ask' ? (
                <div className="px-5 pb-5 pt-6 sm:px-7">
                  <p className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.3em] text-primary">
                    <Sparkles className="size-4" aria-hidden />
                    {t.gate.kicker}
                  </p>
                  <h2 id="buy-gate-title" className="mt-2 pr-10 font-display text-4xl italic leading-[0.95] tracking-wide text-foreground">
                    {t.gate.title}
                  </h2>
                  <PickedItem item={request.item} className="mt-4" />
                  <p className="mt-3 font-mono text-xs leading-relaxed text-muted-foreground">{t.gate.body}</p>

                  <div className="mt-5 flex flex-col gap-3">
                    <a
                      href={SIGNUP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => startSignup(request.item)}
                      className={PRIMARY}
                    >
                      <span className="flex flex-col gap-0.5">
                        <span className="font-mono text-sm font-bold tracking-[0.15em]">{t.gate.newHere}</span>
                        <span className="font-mono text-[11px] tracking-[0.05em] opacity-90">{t.gate.newHereSub}</span>
                      </span>
                      <ArrowUpRight className="size-5 shrink-0" aria-hidden />
                    </a>
                    <a
                      href={request.item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => openItem('existing')}
                      className={SECONDARY}
                    >
                      <span className="font-mono text-xs font-bold tracking-[0.15em]">{t.gate.haveAccount}</span>
                      <ArrowUpRight className="size-4 shrink-0" aria-hidden />
                    </a>
                  </div>

                  <SectionLink
                    view="manifesto"
                    onClick={close}
                    className="mt-4 flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.2em] text-muted-foreground hover:text-primary"
                  >
                    <Play className="size-3.5" aria-hidden />
                    {t.gate.howItWorks}
                  </SectionLink>
                </div>
              ) : (
                <div className="px-5 pb-5 pt-6 sm:px-7">
                  <p className="font-mono text-[11px] font-bold tracking-[0.3em] text-primary">{t.gate.kickerDone}</p>
                  <h2
                    id="buy-gate-title"
                    className="mt-2 line-clamp-4 pr-10 font-display text-2xl uppercase italic leading-tight tracking-wide text-foreground min-[380px]:text-3xl"
                  >
                    {t.gate.titleDone(request.item.title)}
                  </h2>
                  <ProductImage
                    src={request.item.image}
                    alt=""
                    loading="eager"
                    className="mt-4 h-[min(240px,22dvh)] w-full border border-border bg-background object-contain"
                  />
                  <p className="mt-3 font-mono text-xs leading-relaxed text-muted-foreground">{t.gate.bodyDone}</p>
                  <div className="mt-5 flex flex-col gap-3">
                    <a
                      href={request.item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => openItem('confirmed')}
                      className={PRIMARY}
                    >
                      <span className="line-clamp-2 font-mono text-sm font-bold uppercase tracking-[0.1em]">
                        {t.gate.yesOpen(request.item.title)}
                      </span>
                      <ArrowUpRight className="size-5 shrink-0" aria-hidden />
                    </a>
                    <a
                      href={SIGNUP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => startSignup(request.item)}
                      className={SECONDARY}
                    >
                      <span className="font-mono text-xs font-bold tracking-[0.15em]">{t.gate.notYet}</span>
                      <ArrowUpRight className="size-4 shrink-0" aria-hidden />
                    </a>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reminder: floats over the page so nothing jumps. Item pages keep their BUY bar visible. */}
      {reminder && !request && (
        <aside
          aria-labelledby="signup-reminder-title"
          className={`fixed inset-x-3 z-[75] border-2 border-primary bg-card p-3 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300 sm:left-auto sm:right-6 sm:w-[380px] ${
            onItemPage ? 'bottom-24 md:bottom-6' : 'bottom-3 sm:bottom-6'
          }`}
        >
          <h2
            id="signup-reminder-title"
            className="pr-10 font-display text-2xl italic leading-tight tracking-wide text-foreground"
          >
            {t.gate.savedTitle}
          </h2>
          <button
            type="button"
            onClick={() => setReminder(null)}
            aria-label={t.common.close}
            className="absolute right-1 top-1 flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="size-5" />
          </button>
          <PickedItem item={reminder} className="mt-2" />
          <a
            href={SIGNUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => startSignup(reminder)}
            className={`${PRIMARY} mt-3`}
          >
            <span className="font-mono text-sm font-bold tracking-[0.15em]">{t.gate.finishSignup}</span>
            <ArrowUpRight className="size-5 shrink-0" aria-hidden />
          </a>
          <a
            href={reminder.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => openItem('confirmed')}
            className="mt-1 flex min-h-[44px] items-center justify-center font-mono text-[11px] font-bold tracking-[0.15em] text-muted-foreground underline underline-offset-4 hover:text-foreground"
          >
            {t.gate.signedUp}
          </a>
        </aside>
      )}
    </>
  )
}
