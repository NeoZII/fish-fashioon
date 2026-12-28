'use client'

import { ArrowRight, CircleHelp, X } from 'lucide-react'
import { IntentLink } from '@/components/intent-link'
import { useEffect, useRef, useState } from 'react'
import type { ViewId } from '@/lib/data'
import { useT } from '@/lib/prefs'

const STEP_COLOR = ['bg-foreground', 'bg-[#8fdcf0]', 'bg-primary']
const ROW = 'group flex min-h-[64px] w-full items-center gap-3 bg-muted/60 pr-3 text-left transition-colors hover:bg-muted focus-visible:bg-muted'

/** Small "New here?" tab on the menu: opens how the site works in three steps. */
export function NewHere({ onNavigate }: { onNavigate: (id: Exclude<ViewId, 'menu'>) => void }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const tabRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      tabRef.current?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const targets: { view?: Exclude<ViewId, 'menu'>; href?: string }[] = [
    { view: 'drops' },
    { view: 'manifesto' },
    { href: '/shipping' },
  ]

  return (
    <div ref={rootRef} className="relative z-30 w-fit">
      <button
        ref={tabRef}
        type="button"
        data-menu
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="flex min-h-11 items-center gap-2 font-mono text-[13px] font-bold text-primary outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="block border border-current bg-background/60 px-2.5 py-1.5" style={{ transform: 'skewX(-8deg)' }}>
          <span className="flex items-center gap-2" style={{ transform: 'skewX(8deg)' }}>
            <CircleHelp className="size-4" aria-hidden />
            {t.menu.newHere}
          </span>
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t.menu.newHere}
          className="absolute left-0 top-full mt-1 w-[min(21rem,calc(100vw-3.25rem))] border border-border bg-card p-3 shadow-2xl shadow-black motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 motion-safe:duration-200 md:w-[26rem] md:p-4"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <p className="text-pretty pt-1 font-mono text-[13px] leading-relaxed text-foreground">{t.menu.newHereLead}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.common.close}
              className="-mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <ol className="flex flex-col gap-3">
            {t.menu.steps.map((step, i) => {
              const { view, href } = targets[i]
              const body = (
                <>
                  <span
                    aria-hidden
                    className={`grid w-12 shrink-0 place-items-center self-stretch font-display text-3xl text-black ${STEP_COLOR[i]}`}
                    style={{ clipPath: 'polygon(0 0, 100% 0, 84% 100%, 0 100%)' }}
                  >
                    {i + 1}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5 py-2">
                    <span className="font-display text-xl leading-tight tracking-wide text-foreground">{step.title}</span>
                    <span className="font-mono text-xs leading-snug text-foreground/75">{step.body}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
                </>
              )
              return (
                <li key={step.title}>
                  {href ? (
                    <IntentLink href={href} className={ROW}>
                      {body}
                    </IntentLink>
                  ) : (
                    <button type="button" onClick={() => view && onNavigate(view)} className={ROW}>
                      {body}
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      )}
    </div>
  )
}
