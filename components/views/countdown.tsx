'use client'

import { motion } from 'framer-motion'
import { ArrowUpRight } from 'lucide-react'
import { useState } from 'react'
import { CouponCodes } from '@/components/coupon-codes'
import { ViewShell } from '@/components/view-shell'
import { onSignupClick, SIGNUP_URL } from '@/lib/buy-gate'
import { useT } from '@/lib/prefs'

// ---- Edit the page here ----------------------------------------------------
// The red banner on the home menu opens this page (/burberry). Its title and
// texts are section.countdown and countdown.* in lib/i18n.ts.
const DROP = {
  // Upload your photo to /public/drops/countdown.jpg (falls back to a placeholder)
  image: '/drops/countdown.png',
  // `colour` picks the translated label (see countdown.* in lib/i18n.ts).
  links: [
    { colour: 'black', href: 'https://ikako.vip/muh3c' },
    { colour: 'white', href: 'https://ikako.vip/xchep' },
    { colour: 'purple', href: 'https://ikako.vip/nxpbx' },
  ] as { colour: 'black' | 'white' | 'purple'; href: string }[],
}
// ---------------------------------------------------------------------------

export function Countdown({ onBack }: { onBack: () => void }) {
  const [img, setImg] = useState(DROP.image)
  const m = useT()

  return (
    <ViewShell title={m.section.countdown} accent="primary" onBack={onBack}>
      {/* Christmas offer: sign-up link (same as How to Buy) + shipping codes. */}
      <div className="mb-12 grid gap-6 md:grid-cols-2 md:items-start">
        <div className="flex flex-col gap-5">
          <p className="max-w-xl text-pretty font-mono text-sm leading-relaxed text-muted-foreground">{m.countdown.intro}</p>
          <motion.a
            href={SIGNUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onSignupClick('christmas')}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="flex min-h-[64px] items-center justify-between gap-4 border-2 border-destructive bg-destructive px-6 py-4 text-destructive-foreground shadow-[0_0_32px_-8px_var(--color-destructive)] transition-colors hover:bg-foreground hover:text-background"
          >
            <span className="flex flex-col gap-1 text-left">
              <span className="font-mono text-sm font-bold uppercase tracking-[0.2em]">{m.countdown.signup}</span>
              <span className="font-mono text-[11px] font-medium tracking-[0.08em] opacity-90">{m.countdown.signupSub}</span>
            </span>
            <ArrowUpRight className="size-5 shrink-0" />
          </motion.a>
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
          <CouponCodes className="mt-0 max-w-none md:mx-0" />
        </motion.div>
      </div>

      <h2 className="mb-4 font-mono text-xs font-bold tracking-[0.25em] text-foreground">{m.countdown.caption}</h2>
      {/* Burberry puffer links */}
      <div className="mb-8 grid gap-3 md:grid-cols-3">
        {DROP.links.map((link, i) => (
          <motion.a
            key={link.colour}
            href={link.href}
            target={link.href !== '#' ? '_blank' : undefined}
            rel={link.href !== '#' ? 'noopener noreferrer' : undefined}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.35 + i * 0.08 }}
            className="group relative flex min-h-[82px] items-center justify-between gap-4 overflow-hidden bg-primary px-5 py-5 text-primary-foreground shadow-[0_12px_32px_-18px_var(--color-primary)] transition-all duration-300 hover:bg-foreground hover:text-background md:min-h-[96px] md:px-6"
          >
            <span className="absolute -right-10 -top-10 size-28 rounded-full border border-current/20" aria-hidden />
            <span className="relative max-w-[15rem] font-mono text-xs font-bold uppercase leading-[1.8] tracking-[0.15em]">
              {m.countdown[link.colour]}
            </span>
            <ArrowUpRight className="relative size-6 shrink-0 transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
          </motion.a>
        ))}
      </div>

      <div className="grid gap-8 md:grid-cols-2 md:items-start">
        {/* product image */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="group relative aspect-[4/5] w-full overflow-hidden border-2 border-destructive/50 bg-white shadow-[0_0_44px_-12px_var(--color-destructive)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img}
            alt={m.countdown.caption}
            onError={() => setImg('/placeholder.jpg')}
            className="h-full w-full object-contain p-2 transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent px-5 pb-5 pt-16">
            <p className="font-mono text-xs font-bold tracking-[0.3em] text-white">{m.countdown.caption}</p>
          </div>
        </motion.div>

      </div>
    </ViewShell>
  )
}
