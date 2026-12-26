'use client'

import { ArrowUpRight, Check, ShoppingBag, Trash2, X } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ProductImage } from '@/components/product-image'
import { clampWeight, ShippingEstimate, useShipCountry } from '@/components/shipping-estimate'
import { Stepper } from '@/components/shipping-view'
import { ViewShell } from '@/components/view-shell'
import { useGlobalItems } from '@/hooks/use-global-items'
import { useGoBack } from '@/hooks/use-go-back'
import { onBuyClick } from '@/lib/buy-gate'
import type { Product } from '@/lib/data'
import { useFavourites } from '@/lib/favourites'
import {
  addToHaul,
  markHaulOpened,
  QUANTITY_MAX,
  removeFromHaul,
  resetHaulOpened,
  setHaulQuantity,
  useHaul,
} from '@/lib/haul'
import { itemPath } from '@/lib/item-key'
import { formatMoney, parsePriceNumbers } from '@/lib/money'
import { usePrefs, usePriceFormatter, useT } from '@/lib/prefs'
import { MAX_WEIGHT, parcelGrams, shippingQuotes } from '@/lib/shipping'
import { useToolsText } from '@/lib/tools-text'

type Row = { item: Product; quantity: number; opened: boolean }

/** My Haul: items to order together, their total with shipping, and one button that opens them one by one. */
export function HaulView() {
  const t = useT()
  const x = useToolsText().haul
  const goBack = useGoBack('/')
  const { lang, currency, rates } = usePrefs()
  const formatPrice = usePriceFormatter()
  const { globalItems, loading } = useGlobalItems()
  const haul = useHaul()
  const { list: favourites } = useFavourites()
  const [country, setCountry] = useShipCountry()
  /** Set once the visitor moves the slider; until then the weight follows the items. */
  const [ownGrams, setOwnGrams] = useState<number | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const byKey = useMemo(() => new Map(globalItems.map((p) => [p.key, p])), [globalItems])
  const rows = useMemo<Row[]>(
    () =>
      haul.flatMap((e) => {
        const item = byKey.get(e.k)
        return item ? [{ item, quantity: e.quantity, opened: e.opened }] : []
      }),
    [haul, byKey],
  )
  // Without a catalogue (still loading, or it failed) nothing can be called gone.
  const gone = globalItems.length ? haul.filter((e) => !byKey.has(e.k)).map((e) => e.k) : []

  const guess = parcelGrams(rows.map((r) => ({ category: r.item.category, quantity: r.quantity })))
  const grams = ownGrams ?? clampWeight(guess)
  let itemsUsd = 0
  let unpriced = 0
  for (const { item, quantity } of rows) {
    const { usd } = parsePriceNumbers(item.price, rates)
    if (usd) itemsUsd += usd * quantity
    else unpriced += 1
  }
  const shippingUsd = shippingQuotes(country, grams)[0]?.usd ?? 0
  const money = (usd: number) => formatMoney(usd, currency, lang, rates)

  const nextIndex = rows.findIndex((r) => !r.opened)
  const next = rows[nextIndex]

  const onClear = () => {
    if (!confirmClear) {
      setConfirmClear(true)
      window.setTimeout(() => setConfirmClear(false), 3000)
      return
    }
    removeFromHaul(haul.map((e) => e.k))
    setConfirmClear(false)
    setOwnGrams(null)
  }

  return (
    <ViewShell instant title={x.title} accent="primary" onBack={goBack} backLabel={t.common.back} hideHaul>
      <p className="mb-8 max-w-xl font-mono text-sm leading-relaxed text-muted-foreground">{x.intro}</p>

      {gone.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-dashed border-border px-4 py-2 font-mono text-xs text-muted-foreground">
          <span>{x.unavailable(gone.length)}</span>
          <button
            type="button"
            onClick={() => removeFromHaul(gone)}
            className="min-h-[44px] font-bold tracking-[0.2em] text-foreground hover:text-destructive"
          >
            {x.removeGone}
          </button>
        </div>
      )}

      {!rows.length ? (
        <div className="flex flex-col items-center gap-6 border border-dashed border-border px-6 py-16 text-center">
          {loading && haul.length ? (
            <p className="font-mono text-sm tracking-[0.25em] text-muted-foreground" role="status">
              {t.common.loading}
            </p>
          ) : haul.length && !globalItems.length ? (
            <p className="max-w-md font-mono text-sm leading-relaxed text-foreground" role="alert">
              {x.loadFailed}
            </p>
          ) : (
            <>
              <ShoppingBag className="size-10 text-primary" aria-hidden />
              <div className="flex flex-col gap-2">
                <p className="font-mono text-sm font-bold tracking-[0.2em] text-foreground">{x.empty}</p>
                <p className="font-mono text-sm leading-relaxed text-muted-foreground">{x.emptyHow}</p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                {favourites.length > 0 && (
                  <button
                    type="button"
                    onClick={() => addToHaul(favourites.map((f) => f.k))}
                    className="flex min-h-[48px] items-center bg-primary px-6 font-mono text-xs font-bold tracking-[0.2em] text-primary-foreground hover:bg-foreground hover:text-background"
                    style={{ transform: 'skewX(-8deg)' }}
                  >
                    {x.fromFavourites(favourites.length)}
                  </button>
                )}
                <Link
                  href="/all"
                  className="flex min-h-[48px] items-center border border-border px-6 font-mono text-xs font-bold tracking-[0.2em] text-foreground hover:border-primary hover:text-primary"
                  style={{ transform: 'skewX(-8deg)' }}
                >
                  {x.browse}
                </Link>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-16">
          <div>
            <ul className="divide-y divide-border border-y border-border">
              {rows.map(({ item, quantity, opened }) => {
                const price = formatPrice(item.price)
                return (
                  <li key={item.key} className="flex gap-4 py-4">
                    <Link href={itemPath(item)} prefetch={false} className="relative block h-28 w-[88px] shrink-0 overflow-hidden rounded-sm bg-card" tabIndex={-1} aria-hidden>
                      <ProductImage src={item.image} alt="" size={200} className="absolute inset-0 h-full w-full object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <Link href={itemPath(item)} prefetch={false} className="min-w-0 pt-1 font-display text-lg italic leading-tight tracking-wide text-foreground [overflow-wrap:anywhere] hover:text-primary">
                          {item.title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromHaul([item.key])}
                          aria-label={x.remove(item.title)}
                          className="-mr-2 -mt-1 flex size-11 shrink-0 items-center justify-center text-muted-foreground hover:text-destructive"
                        >
                          <X className="size-5" aria-hidden />
                        </button>
                      </div>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                        <Stepper
                          label={item.title}
                          value={quantity}
                          min={1}
                          max={QUANTITY_MAX}
                          onChange={(by) => setHaulQuantity(item.key, quantity + by)}
                        />
                        <span className="font-mono text-sm font-semibold tabular-nums text-primary">
                          {price.usd != null ? money(price.usd * quantity) : price.raw || '–'}
                        </span>
                      </div>
                      {opened && (
                        <span className="flex items-center gap-1.5 font-mono text-[11px] tracking-[0.15em] text-muted-foreground">
                          <Check className="size-3.5 text-primary" aria-hidden />
                          {x.opened}
                        </span>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
            <button
              type="button"
              onClick={onClear}
              className={`mt-3 flex min-h-[44px] items-center gap-2 font-mono text-[11px] tracking-[0.2em] ${
                confirmClear ? 'text-destructive' : 'text-muted-foreground hover:text-destructive'
              }`}
            >
              <Trash2 className="size-4" aria-hidden />
              {confirmClear ? x.clearSure : x.clear}
            </button>
          </div>

          <div className="flex flex-col gap-8">
            <div>
              <dl className="flex flex-col gap-2.5 font-mono text-sm text-muted-foreground">
                <div className="flex items-baseline justify-between gap-4">
                  <dt>
                    {x.items}
                    {unpriced > 0 && ` (${x.withoutPrice(unpriced)})`}
                  </dt>
                  <dd className="tabular-nums text-foreground">{money(itemsUsd)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt>{x.shipping}</dt>
                  <dd className="tabular-nums text-foreground">{money(shippingUsd)}</dd>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-border pt-3">
                  <dt className="font-bold text-foreground">{x.total}</dt>
                  <dd className="text-3xl font-bold tabular-nums text-primary">{money(itemsUsd + shippingUsd)}</dd>
                </div>
              </dl>

              <div className="mt-6">
                {next ? (
                  <>
                    <a
                      href={next.item.link}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      onClick={(e) => {
                        onBuyClick(e, next.item)
                        // The sign-up sheet may have stopped the link: then it isn't opened yet.
                        if (!e.defaultPrevented) markHaulOpened(next.item.key)
                      }}
                      className="flex min-h-[56px] items-center justify-between gap-3 bg-foreground px-5 py-3 font-mono text-xs font-bold leading-relaxed tracking-[0.12em] text-background transition-colors hover:bg-primary hover:text-primary-foreground"
                    >
                      {x.openNext(nextIndex + 1, rows.length)}
                      <ArrowUpRight className="size-5 shrink-0" aria-hidden />
                    </a>
                    <p className="mt-3 font-mono text-xs leading-relaxed text-muted-foreground">{x.openHow}</p>
                  </>
                ) : (
                  <>
                    <p className="flex items-start gap-2 font-mono text-sm leading-relaxed text-foreground" role="status">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                      {x.allOpened}
                    </p>
                    <button
                      type="button"
                      onClick={resetHaulOpened}
                      className="mt-4 flex min-h-[48px] items-center border border-border px-5 font-mono text-xs font-bold tracking-[0.15em] text-foreground hover:border-primary hover:text-primary"
                    >
                      {x.openAgain}
                    </button>
                  </>
                )}
              </div>
            </div>

            <ShippingEstimate country={country} onCountry={setCountry} grams={grams} onGrams={setOwnGrams} />
            <p className="font-mono text-xs leading-relaxed text-muted-foreground">
              {ownGrams === null ? (
                guess > MAX_WEIGHT ? x.tooHeavy : x.autoWeight
              ) : (
                <button
                  type="button"
                  onClick={() => setOwnGrams(null)}
                  className="min-h-[44px] text-foreground underline underline-offset-4 hover:text-primary"
                >
                  {x.resetWeight}
                </button>
              )}
            </p>
          </div>
        </div>
      )}
    </ViewShell>
  )
}
