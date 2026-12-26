'use client'

import { useEffect, useRef, useState } from 'react'
import { useT } from '@/lib/prefs'
import { PROMO_CLOSED_EVENT } from '@/lib/whats-new'
import { onSignupClick, SIGNUP_URL } from '@/lib/buy-gate'
import { modalOpen } from '@/lib/modal-open'

const STORAGE_KEY = 'fishfashion:promo-seen'
const REPEAT_MS = 24 * 60 * 60 * 1000
const OFFER_URL = SIGNUP_URL
const COUPON_CODE = 'Fashionsea'

/** True if the promo pop-up will appear on this page load (not seen in the last 24h). */
export function promoWillShow(): boolean {
  try {
    const last = Number(window.localStorage.getItem(STORAGE_KEY))
    // Re-show only after 24h have passed.
    return !(last && !Number.isNaN(last) && Date.now() - last < REPEAT_MS)
  } catch {
    // If storage is unavailable, still show once this load.
    return true
  }
}

/**
 * Promotional modal, at most once per 24h per visitor (localStorage).
 *
 * It doesn't greet people the moment they land: it waits until they show
 * interest, so it never covers the page someone came to see. It opens on the
 * first of:
 *  - a second section (they moved on from the one they landed on),
 *  - scrolling past about one screen on the landing section,
 *  - 25 seconds on the site.
 * Item pages don't render it at all.
 */
const IDLE_MS = 25_000
const AFTER_NAV_MS = 1200 // lets the section transition finish first

export function PromoModal({ view }: { view: string }) {
  const [eligible, setEligible] = useState(false)
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const landingView = useRef(view)
  const t = useT()

  useEffect(() => {
    setEligible(promoWillShow())
  }, [])

  useEffect(() => {
    if (!eligible || open) return
    let timer: number | undefined
    // Someone in the middle of another pop-up (e.g. the sign-up gate) isn't
    // interrupted: the offer waits for their next page load.
    const openOffer = () => (modalOpen() ? setEligible(false) : setOpen(true))
    const show = (delay: number) => {
      window.clearTimeout(timer)
      timer = window.setTimeout(openOffer, delay)
    }
    if (view !== landingView.current) {
      show(AFTER_NAV_MS)
      return () => window.clearTimeout(timer)
    }
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 0.9) show(300)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    const idle = window.setTimeout(openOffer, IDLE_MS)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.clearTimeout(idle)
      window.clearTimeout(timer)
    }
  }, [eligible, open, view])

  // Lock body scroll while open + allow Escape to close.
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function close() {
    setOpen(false)
    setEligible(false)
    try {
      window.localStorage.setItem(STORAGE_KEY, String(Date.now()))
    } catch {
      // Best-effort — nothing to do if storage is blocked.
    }
    window.dispatchEvent(new Event(PROMO_CLOSED_EVENT))
  }

  function copyCode() {
    navigator.clipboard?.writeText(COUPON_CODE).then(
      () => {
        setCopied(true)
        window.setTimeout(() => setCopied(false), 1600)
      },
      () => {},
    )
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={t.promo.dialogAria}
    >
      {/* Overlay — click outside to close */}
      <button
        type="button"
        aria-label={t.promo.closeOffer}
        onClick={close}
        className="absolute inset-0 h-full w-full cursor-default bg-black/80 backdrop-blur-sm animate-in fade-in duration-300"
      />

      {/* Modal card */}
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-lg border border-border bg-card shadow-2xl animate-in fade-in zoom-in-95 duration-300">
        {/* Close button */}
        <button
          type="button"
          onClick={close}
          aria-label={t.common.close}
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-lg leading-none text-foreground/80 transition hover:bg-black/70 hover:text-foreground"
        >
          <span aria-hidden="true">&times;</span>
        </button>

        {/* Flashy header banner */}
        <div className="promo-glow relative flex flex-col items-center gap-3 bg-primary px-6 py-8 text-center text-primary-foreground">
          <p className="font-display text-4xl uppercase leading-none tracking-tight sm:text-5xl text-balance">
            {t.promo.headline}
          </p>
          <button
            type="button"
            onClick={copyCode}
            className="promo-pulse inline-flex items-center gap-2 rounded-full border-2 border-dashed border-primary-foreground/80 bg-primary-foreground/10 px-5 py-2 font-mono text-sm font-semibold uppercase tracking-widest transition hover:bg-primary-foreground/20"
            aria-label={t.promo.copyAria(COUPON_CODE)}
          >
            <span>{COUPON_CODE}</span>
            <span className="text-xs opacity-80">{copied ? t.promo.copied : t.promo.tapToCopy}</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col items-center gap-5 px-6 py-7 text-center">
          <p className="text-pretty text-base leading-relaxed text-foreground">
            {t.promo.bodyBefore}
            <span className="font-semibold text-primary">{t.promo.highlight}</span>
            {t.promo.bodyAfter}
          </p>

          <a
            href={OFFER_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              onSignupClick('promo')
              close()
            }}
            className="group flex w-full items-center justify-center gap-2 rounded-md bg-primary px-6 py-4 font-display text-lg uppercase tracking-wide text-primary-foreground transition hover:brightness-110 active:scale-[0.98]"
          >
            {t.promo.claim}
            <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
              &rarr;
            </span>
          </a>

          <button
            type="button"
            onClick={close}
            className="text-xs uppercase tracking-widest text-muted-foreground transition hover:text-foreground"
          >
            {t.promo.noThanks}
          </button>
        </div>
      </div>
    </div>
  )
}
