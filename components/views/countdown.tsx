'use client'

import { motion } from 'framer-motion'
import { ArrowUpRight, Gift } from 'lucide-react'
import { CouponCodes } from '@/components/coupon-codes'
import { ViewShell } from '@/components/view-shell'
import { onSignupClick, SIGNUP_URL } from '@/lib/buy-gate'
import { useT } from '@/lib/prefs'
import { SEASON_PLACE } from '@/lib/season'
import { useSeason } from '@/lib/use-season'
import { OFFER_LOOK } from '@/components/offer-look'

/**
 * Offer page, opened by the banner on the home menu (/burberry, kept so links
 * people already shared still work). Look and texts follow the season
 * (lib/season.ts): offer.* in lib/i18n.ts, colours in components/offer-look.ts.
 */
export function Countdown({ onBack }: { onBack: () => void }) {
  const m = useT()
  const season = useSeason()
  const look = OFFER_LOOK[season]
  const text = m.offer[season]

  return (
    <ViewShell
      title={text.banner}
      accent="primary"
      onBack={onBack}
      // Longer than other section titles: smaller, and no mid-word breaks.
      titleClassName="text-[11vw] leading-[0.9] [overflow-wrap:normal] md:text-[6.5vw]"
    >
      <div className="grid max-w-5xl gap-8 md:grid-cols-2 md:items-start">
        <div className="flex flex-col gap-5">
          <p className="max-w-xl text-pretty font-mono text-sm leading-relaxed text-muted-foreground">{text.intro}</p>
          <motion.a
            href={SIGNUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onSignupClick(SEASON_PLACE[season])}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className={`${look.ribbon} group relative flex min-h-[72px] items-center justify-between gap-4 overflow-hidden px-6 py-5 transition-colors hover:bg-foreground hover:text-background`}
          >
            <look.Left className="pointer-events-none absolute -right-3 -top-3 size-16 opacity-15" aria-hidden />
            <span className="relative flex items-center gap-3">
              <Gift className="size-6 shrink-0" aria-hidden />
              <span className="flex flex-col gap-1 text-left">
                <span className="font-display text-xl italic tracking-wide md:text-2xl">{m.offerSignup}</span>
                <span className="font-mono text-[11px] font-medium tracking-[0.06em] opacity-90">{text.signupSub}</span>
              </span>
            </span>
            <ArrowUpRight className="relative size-6 shrink-0 transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
          </motion.a>
        </div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
          <CouponCodes className="mt-0 max-w-none" />
        </motion.div>
      </div>
    </ViewShell>
  )
}
