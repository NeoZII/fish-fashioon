'use client'

import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { ViewShell } from '@/components/view-shell'
import { onSignupClick, SIGNUP_URL } from '@/lib/buy-gate'
import { HowToBuyVideo } from '@/components/how-to-buy-video'
import { CouponCodes } from '@/components/coupon-codes'
import { useT } from '@/lib/prefs'


export function Manifesto({ onBack }: { onBack: () => void }) {
  const t = useT()
  return (
    <ViewShell index="04" title={t.section.manifesto} subtitle="THE TUTORIAL" accent="primary" onBack={onBack}>
      <div className="mb-10 max-w-xl text-pretty font-mono text-sm leading-relaxed text-muted-foreground">
        {t.manifesto.intro}
      </div>

      {/* Phones: CTA, video, steps. Desktop: video + codes in a sticky left column. */}
      <div className="grid grid-cols-1 gap-x-14 lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <motion.a
        href={SIGNUP_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onSignupClick('howtobuy')}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="mb-12 flex min-h-[52px] w-full items-center justify-between gap-4 self-start bg-primary px-6 py-4 text-primary-foreground transition-colors hover:bg-foreground hover:text-background sm:w-auto sm:justify-self-start lg:col-start-2 lg:row-start-1"
      >
        <span className="flex flex-col gap-1 text-left">
          <span className="font-mono text-sm font-bold uppercase tracking-[0.2em]">
            {t.manifesto.cta}
          </span>
          <span className="font-mono text-[11px] font-medium normal-case tracking-[0.08em] opacity-90">
            {t.manifesto.ctaSub}
          </span>
        </span>
        <ArrowUpRight className="size-5 shrink-0" />
      </motion.a>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="mb-12 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mb-0"
      >
        <div className="lg:sticky lg:top-28">
          <HowToBuyVideo />
          <CouponCodes />
        </div>
      </motion.div>

      <div className="flex flex-col gap-px self-start border-y border-border bg-border lg:col-start-2 lg:row-start-2">
        {t.manifesto.steps.map((s, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.2 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-3 bg-background py-6 sm:flex-row sm:gap-6"
          >
            <span className="font-display text-3xl italic leading-none text-primary sm:text-4xl">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-display text-lg italic tracking-wide text-foreground sm:text-xl">
                {s.title}
              </h3>
              <p className="max-w-xl text-pretty font-mono text-sm leading-relaxed text-muted-foreground">
                {s.body}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
      </div>

      <nav className="mt-14 grid gap-3 sm:grid-cols-3" aria-label={t.section.manifesto}>
        {[
          { href: '/shipping', label: t.haul.shippingCard },
          { href: '/haul', label: t.haul.planCard },
          { href: '/faq', label: t.haul.faqCard },
        ].map((c) => (
          <Link
            key={c.href}
            href={c.href}
            prefetch={false}
            className="group flex min-h-[72px] items-center justify-between gap-4 border border-border bg-card px-5 py-4 font-display text-xl italic leading-tight tracking-wide text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            {c.label}
            <ArrowRight className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" aria-hidden />
          </Link>
        ))}
      </nav>
    </ViewShell>
  )
}
