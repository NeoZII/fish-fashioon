'use client'

import { ArrowUpRight, Check, Link2, Shirt } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { isLandingPage } from '@/components/landing-tracker'
import { ProductImage } from '@/components/product-image'
import { ViewShell } from '@/components/view-shell'
import { onBuyClick } from '@/lib/buy-gate'
import type { BuyLine } from '@/lib/fit-shop'
import { itemPath } from '@/lib/item-key'
import { formatMoney, type Currency, type FxRates } from '@/lib/money'
import { setRates, usePrefs, usePriceFormatter, useT } from '@/lib/prefs'
import { linkUrl } from '@/lib/site'

type Block = { name: string; picture: string; lines: BuyLine[] }

const OUTLINE =
  'flex min-h-[48px] items-center gap-2 border border-border px-5 font-mono text-xs font-bold tracking-[0.18em] text-foreground transition-colors hover:border-primary hover:text-primary'

/** Every piece of a shared fit on one page, each with today's price and a BUY button. */
export function BuyFit({ fits, change, shareUrl, rates }: { fits: Block[]; change: string; shareUrl: string; rates: FxRates | null }) {
  const t = useT()
  const router = useRouter()
  const { currency } = usePrefs()
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setRates(rates)
  }, [rates])

  // Arrived from a shared link: Back goes to the menu instead of leaving the site.
  const goBack = () => {
    if (isLandingPage()) router.push('/')
    else router.back()
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(linkUrl(shareUrl))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      window.prompt(t.common.copyLink, linkUrl(shareUrl))
    }
  }

  return (
    <ViewShell
      title={fits.length > 1 ? t.buyFit.titleMany(fits.length) : t.buyFit.title}
      titleClassName="text-[13vw] md:text-[6vw]"
      onBack={goBack}
      shareUrl={shareUrl}
      instant
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-16">
        {fits.map((fit, n) => (
          <FitBlock key={fit.picture} fit={fit} name={fit.name || (fits.length > 1 ? t.buyFit.fitN(n + 1) : t.buyFit.unnamed)} first={n === 0} />
        ))}

        <div>
          <p className="max-w-xl font-mono text-xs leading-relaxed text-muted-foreground">
            {t.item.note}
            {currency === 'EUR' ? ` ${t.item.eurNote}` : ''}{' '}
            <Link href="/how-to-buy" className="underline underline-offset-4 hover:text-foreground">
              {t.item.howToBuy}
            </Link>
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            {/* A plain link: the builder is its own page, not part of this app. */}
            <a href={change} className={OUTLINE} style={{ transform: 'skewX(-8deg)' }}>
              <Shirt className="size-4" aria-hidden />
              {t.buyFit.change}
            </a>
            <button type="button" onClick={copy} className={OUTLINE} style={{ transform: 'skewX(-8deg)' }}>
              {copied ? <Check className="size-4 text-primary" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
              <span role="status">{copied ? t.common.copied : t.common.copyLink}</span>
            </button>
          </div>
        </div>
      </div>
    </ViewShell>
  )
}

function FitBlock({ fit, name, first }: { fit: Block; name: string; first: boolean }) {
  const t = useT()
  const { lang, currency, rates } = usePrefs()
  const formatPrice = usePriceFormatter()
  const here = fit.lines.filter((l) => l.row)
  // Added up as shown (rounded per piece), so the list and the total always agree.
  const total = (c: Currency) =>
    here.reduce((sum, l) => sum + Math.round((formatPrice(l.row!.price).usd ?? 0) * (c === 'EUR' ? rates.EUR : 1) * 100) / 100, 0) / (c === 'EUR' ? rates.EUR : 1)
  const other: Currency = currency === 'EUR' ? 'USD' : 'EUR'
  const gone = fit.lines.length - here.length

  return (
    <section className="grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-10">
      <div className="mx-auto w-full max-w-[240px] md:sticky md:top-28 md:max-w-none md:self-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={fit.picture} alt={name} width={880} height={1100} loading={first ? 'eager' : 'lazy'} className="block h-auto w-full border border-border bg-card" />
      </div>

      <div className="min-w-0">
        <h2 className="font-display text-4xl italic leading-[0.95] tracking-wide text-foreground [overflow-wrap:anywhere] md:text-5xl">{name}</h2>
        <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono tabular-nums">
          <span className="text-3xl font-bold text-primary md:text-4xl">{formatMoney(total(currency), currency, lang, rates)}</span>
          <span className="text-base text-muted-foreground">{formatMoney(total(other), other, lang, rates)}</span>
        </p>
        <p className="mt-1 font-mono text-xs leading-relaxed text-muted-foreground">
          {t.buyFit.pieces(here.length)}. {t.buyFit.noShipping}
          {gone > 0 && ` ${t.buyFit.gone(gone)}`}
        </p>

        <ul className="mt-5 border-t border-border">
          {fit.lines.map((line) => (
            <Line key={line.id} line={line} />
          ))}
        </ul>
      </div>
    </section>
  )
}

function Line({ line }: { line: BuyLine }) {
  const t = useT()
  const formatPrice = usePriceFormatter()
  const { row, instead } = line
  if (!row)
    return (
      <li className="border-b border-border py-4">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/fit-builder/t/${line.id}.webp`} alt="" loading="lazy" className="h-20 w-16 shrink-0 bg-white object-contain p-1 opacity-50" />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 font-mono text-sm leading-snug text-muted-foreground">{line.title}</p>
            <p className="mt-1 font-mono text-xs text-foreground">{t.buyFit.unavailable}</p>
          </div>
        </div>
        {instead.length > 0 && (
          <div className="mt-3">
            <p className="font-mono text-xs text-muted-foreground">{t.buyFit.instead}</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {instead.map((p) => (
                <Link key={p.key} href={itemPath(p)} className="group min-w-0 border border-border bg-card">
                  <ProductImage src={p.image} alt={p.title} className="aspect-square w-full object-cover" />
                  <span className="block truncate px-2 pt-1.5 font-mono text-xs text-foreground group-hover:text-primary">{p.title}</span>
                  <span className="block px-2 pb-1.5 font-mono text-xs tabular-nums text-muted-foreground">{formatPrice(p.price).main}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </li>
    )

  const price = formatPrice(row.price)
  return (
    <li className="flex items-center gap-4 border-b border-border py-4">
      <Link href={itemPath(row)} className="shrink-0" aria-hidden tabIndex={-1}>
        {/* The cut-out from the fit itself: always there, also when the shop's own photo is not. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/fit-builder/t/${line.id}.webp`} alt="" loading="lazy" className="h-20 w-16 bg-white object-contain p-1" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={itemPath(row)} className="line-clamp-2 font-mono text-sm leading-snug text-foreground hover:text-primary">
          {row.title}
        </Link>
        <p className="mt-1 font-mono text-sm font-bold tabular-nums text-primary">
          {price.main ?? price.cny ?? price.raw}
          {price.main && price.cny && <span className="ml-2 text-xs font-normal text-muted-foreground">{price.cny}</span>}
        </p>
      </div>
      <a
        href={row.link}
        target="_blank"
        rel="noopener noreferrer sponsored"
        onClick={(e) => onBuyClick(e, row)}
        aria-label={`${t.common.buy}: ${row.title}`}
        className="flex min-h-[48px] shrink-0 items-center gap-1.5 bg-foreground px-4 font-mono text-xs font-bold tracking-[0.18em] text-background transition-colors hover:bg-primary hover:text-primary-foreground"
        style={{ transform: 'skewX(-8deg)' }}
      >
        {t.common.buy}
        <ArrowUpRight className="size-4" aria-hidden />
      </a>
    </li>
  )
}
