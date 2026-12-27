'use client'

import { motion } from 'framer-motion'
import { ArrowDown, ArrowUpRight, Bell, Gift, ImageIcon, Sparkles, Vote } from 'lucide-react'
import { ViewShell } from '@/components/view-shell'
import { SOCIALS } from '@/lib/data'
import { useT } from '@/lib/prefs'
import { useWishlistEvent, WISHLIST_TILE_ID } from '@/lib/wishlist-event'

/** Invite made from #🗳️┃interest-checks, so new members land in that channel. */
const IC_INVITE_URL = 'https://discord.gg/YePvMM7cgm'
const IC_ANCHOR = 'interest-checks'
const DISCORD_URL = SOCIALS.find((s) => s.label === 'DISCORD')?.href ?? '/socials'

/**
 * Community Hub (/community): tiles for each community section, then the
 * Interest Checks Vote tutorial. Texts: section.community and community.* in
 * lib/i18n.ts. Add a new section as a tile + its own block below.
 */
export function CommunityHub({ onBack }: { onBack: () => void }) {
  const t = useT()
  const c = t.community
  const wishlistOn = useWishlistEvent()

  const openIc = () => document.getElementById(IC_ANCHOR)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <ViewShell title={t.section.community} accent="primary" onBack={onBack}>
      <p className="mb-8 max-w-xl text-pretty font-mono text-sm leading-relaxed text-muted-foreground">{c.intro}</p>

      {/* Hub tiles */}
      <div className="mb-16 grid max-w-4xl gap-4 sm:grid-cols-2">
        {wishlistOn && (
          <motion.a
            id={WISHLIST_TILE_ID}
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="group relative flex min-h-[132px] flex-col justify-between gap-4 overflow-hidden bg-[#c8102e] p-6 text-left text-white transition-colors hover:bg-foreground hover:text-background"
            style={{ clipPath: 'polygon(0 0, 100% 0, 97% 100%, 0 100%)' }}
          >
            <Gift className="pointer-events-none absolute -right-4 -top-4 size-24 opacity-20" aria-hidden />
            <span className="pr-16 font-display text-2xl italic leading-tight tracking-wide md:text-3xl">{c.wishTile}</span>
            <span className="flex items-end justify-between gap-4">
              <span className="font-mono text-xs leading-relaxed">{c.wishTileSub}</span>
              <ArrowUpRight className="size-5 shrink-0" aria-hidden />
            </span>
          </motion.a>
        )}

        <motion.button
          type="button"
          onClick={openIc}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="group relative flex min-h-[132px] flex-col justify-between gap-4 overflow-hidden bg-primary p-6 text-left text-primary-foreground transition-colors hover:bg-foreground hover:text-background"
          style={{ clipPath: 'polygon(0 0, 100% 0, 97% 100%, 0 100%)' }}
        >
          <Vote className="pointer-events-none absolute -right-4 -top-4 size-24 opacity-15" aria-hidden />
          <span className="pr-16 font-display text-2xl italic leading-tight tracking-wide md:text-3xl">{c.icTile}</span>
          <span className="flex items-end justify-between gap-4">
            <span className="font-mono text-xs leading-relaxed opacity-90">{c.icTileSub}</span>
            <ArrowDown className="size-5 shrink-0 transition-transform duration-300 group-hover:translate-y-1" aria-hidden />
          </span>
        </motion.button>

        {/* The event takes this place while it runs. */}
        {!wishlistOn && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.18 }}
            className="relative flex min-h-[132px] flex-col justify-between gap-4 border border-dashed border-border p-6 text-muted-foreground"
            style={{ clipPath: 'polygon(0 0, 100% 0, 97% 100%, 0 100%)' }}
            aria-disabled
          >
            <span className="font-display text-2xl italic leading-tight tracking-wide md:text-3xl">{c.soonTile}</span>
            <span className="flex items-end justify-between gap-4">
              <span className="font-mono text-xs leading-relaxed">{c.soonTileSub}</span>
              <Sparkles className="size-5 shrink-0" aria-hidden />
            </span>
          </motion.div>
        )}
      </div>

      {/* Interest Checks Vote */}
      <section id={IC_ANCHOR} className="scroll-mt-28 max-w-4xl" aria-labelledby="ic-title">
        <h2 id="ic-title" className="mb-4 font-display text-3xl italic tracking-wide text-foreground md:text-5xl">
          {c.icTitle}
        </h2>
        <p className="mb-8 max-w-xl text-pretty font-mono text-sm leading-relaxed text-muted-foreground">{c.icIntro}</p>

        <a
          href={IC_INVITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mb-12 flex min-h-[52px] w-full items-center justify-between gap-4 bg-secondary px-6 py-4 text-secondary-foreground transition-colors hover:bg-foreground hover:text-background sm:w-auto sm:max-w-md"
        >
          <span className="flex flex-col gap-1 text-left">
            <span className="font-mono text-sm font-bold uppercase tracking-[0.2em]">{c.join}</span>
            <span className="font-mono text-[11px] font-medium tracking-[0.08em] opacity-90">{c.joinSub}</span>
          </span>
          <ArrowUpRight className="size-5 shrink-0" aria-hidden />
        </a>

        <ol className="flex flex-col gap-px border-y border-border bg-border">
          {c.steps.map((s, i) => (
            <motion.li
              key={i}
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col gap-3 bg-background py-6 sm:flex-row sm:gap-6"
            >
              <span className="font-display text-3xl italic leading-none text-primary sm:text-4xl">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <h3 className="flex items-center gap-2 font-display text-lg italic tracking-wide text-foreground sm:text-xl">
                  {i === c.steps.length - 1 && <Bell className="size-4 shrink-0 text-primary" aria-hidden />}
                  {s.title}
                </h3>
                <p className="max-w-xl text-pretty font-mono text-sm leading-relaxed text-muted-foreground">{s.body}</p>

                {/* Step 2: what a card looks like */}
                {i === 1 && <ExampleCard label={c.exampleLabel} />}

                {/* Step 4: the two ways to vote */}
                {i === 3 && (
                  <div className="mt-4 grid gap-3 md:grid-cols-2" aria-label={c.waysTitle}>
                    {c.ways.map((w) => (
                      <div key={w.tag} className="flex gap-4 border border-border bg-card p-5">
                        <span
                          className="flex size-9 shrink-0 items-center justify-center bg-primary font-display text-lg italic text-primary-foreground"
                          style={{ clipPath: 'polygon(10% 0, 100% 0, 90% 100%, 0 100%)' }}
                          aria-hidden
                        >
                          {w.tag}
                        </span>
                        <div className="flex flex-col gap-1.5">
                          <h4 className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-foreground">
                            {w.title}
                          </h4>
                          <p className="text-pretty font-mono text-[13px] leading-relaxed text-muted-foreground">
                            {w.body}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.li>
          ))}
        </ol>

        <p className="mt-8 max-w-xl border-l-2 border-primary pl-4 text-pretty font-mono text-sm leading-relaxed text-foreground">
          {c.tip}
        </p>
      </section>
    </ViewShell>
  )
}

/**
 * Static look-alike of the cards in #interest-checks (see the Sapphire
 * "ic forward" template): seller line, item, fields and the three buttons,
 * with the A / B markers from the "two ways to vote" step. Discord's own
 * labels stay in English, as they are in the server.
 */
function ExampleCard({ label }: { label: string }) {
  const marker = (tag: string) => (
    <span
      className="absolute -right-2 -top-2.5 flex size-5 items-center justify-center bg-primary font-display text-xs italic text-primary-foreground"
      style={{ clipPath: 'polygon(10% 0, 100% 0, 90% 100%, 0 100%)' }}
      aria-hidden
    >
      {tag}
    </span>
  )
  return (
    <figure className="mt-4 max-w-md">
      <figcaption className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">{label}</figcaption>
      <div className="rounded-md bg-[#2b2d31] p-3 font-sans text-[13px] text-[#dbdee1] shadow-lg" aria-hidden>
        <p className="mb-2">
          🗳️ <strong className="text-white">New interest check from Seller</strong>
        </p>
        <div className="flex gap-3 rounded border-l-4 border-[#18a7d9] bg-[#232428] p-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <span className="size-5 rounded-full bg-[#5865f2]" />
              Seller · INTEREST CHECK
            </span>
            <span className="font-semibold text-[#00a8fc]">Your grail here</span>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <span>
                <b className="block text-white">🏷️ Seller</b>Seller
              </span>
              <span>
                <b className="block text-white">📊 Votes</b>128
              </span>
              <span>
                <b className="block text-white">📅 Posted</b>2 hours ago
              </span>
            </div>
            <div className="mt-1 flex aspect-[3/1] items-center justify-center rounded bg-[#1e1f22] text-[#4e5058]">
              <ImageIcon className="size-8" />
            </div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-white">
          <span className="relative rounded bg-[#4e5058] px-3 py-1.5">Join{marker('B')}</span>
          <span className="relative rounded bg-[#248046] px-3 py-1.5">Vote{marker('A')}</span>
          <span className="relative flex items-center gap-1 rounded bg-[#4e5058] px-3 py-1.5">
            <Bell className="size-3" /> Get pinged for new checks
          </span>
        </div>
      </div>
    </figure>
  )
}
