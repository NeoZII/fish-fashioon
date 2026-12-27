'use client'

import { useEffect, useState } from 'react'
import { clampWeight, ShippingEstimate, useShipCountry } from '@/components/shipping-estimate'
import { ViewShell } from '@/components/view-shell'
import { useGoBack } from '@/hooks/use-go-back'
import { categoryLabel } from '@/lib/i18n'
import type { FxRates } from '@/lib/money'
import { setRates, useT } from '@/lib/prefs'
import { hasCategoryWeight, parcelGrams } from '@/lib/shipping'
import { useToolsText } from '@/lib/tools-text'

/** Kinds of items offered as quick picks for guessing the weight. */
const PICKS = ['T-SHIRTS', 'HOODIES', 'PANTS', 'JACKETS', 'SHOES', 'BOOTS', 'BAGS', 'CAPS', 'JEWELLERY']
const PICK_MAX = 20
/** Parcel weight before anything is picked. */
const START_GRAMS = 2000

export function ShippingView({ rates }: { rates: FxRates | null }) {
  const t = useT()
  const x = useToolsText().shipping
  const goBack = useGoBack('/how-to-buy')
  const [country, setCountry] = useShipCountry()
  const [grams, setGrams] = useState(START_GRAMS)
  const [picks, setPicks] = useState<Record<string, number>>({})

  useEffect(() => {
    setRates(rates)
  }, [rates])

  const update = (next: Record<string, number>) => {
    setPicks(next)
    const items = Object.entries(next).map(([category, quantity]) => ({ category, quantity }))
    setGrams(items.length ? clampWeight(parcelGrams(items)) : START_GRAMS)
  }

  // Item pages link here with their category (?with=JACKETS): start with one of those.
  useEffect(() => {
    const category = new URLSearchParams(window.location.search).get('with')
    if (category && hasCategoryWeight(category)) update({ [category]: 1 })
  }, [])

  const picked = Object.keys(picks)
  const options = [...picked.filter((c) => !PICKS.includes(c)), ...PICKS]

  return (
    <ViewShell instant title={x.title} titleClassName="leading-[0.95] md:leading-[0.9]" accent="primary" onBack={goBack} backLabel={t.common.back}>
      <p className="mb-8 max-w-xl font-mono text-sm leading-relaxed text-muted-foreground">{x.intro}</p>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-20">
        <ShippingEstimate country={country} onCountry={setCountry} grams={grams} onGrams={setGrams}>
          <section aria-labelledby="parcel-contents">
            <div className="flex items-center justify-between gap-4">
              <h2 id="parcel-contents" className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                {x.contents}
              </h2>
              {picked.length > 0 && (
                <button
                  type="button"
                  onClick={() => update({})}
                  className="-my-3 min-h-[44px] font-mono text-xs text-foreground underline underline-offset-4 hover:text-primary"
                >
                  {x.startOver}
                </button>
              )}
            </div>
            <p className="mt-1 font-mono text-xs leading-relaxed text-muted-foreground">{x.contentsHow}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {options.map((c) => {
                const n = picks[c] ?? 0
                return (
                  <button
                    key={c}
                    type="button"
                    disabled={n >= PICK_MAX}
                    onClick={() => update({ ...picks, [c]: n + 1 })}
                    className={`flex min-h-[44px] items-center gap-2 border px-3.5 font-mono text-[11px] font-bold tracking-[0.1em] transition-colors ${
                      n ? 'border-primary bg-primary/15 text-primary' : 'border-border text-foreground hover:border-foreground'
                    }`}
                    style={{ transform: 'skewX(-8deg)' }}
                  >
                    {categoryLabel(t, c)}
                    {n > 0 && <span className="tabular-nums">× {n}</span>}
                  </button>
                )
              })}
            </div>
          </section>
        </ShippingEstimate>
        <section>
          <h2 className="font-display text-3xl italic tracking-wide text-foreground">{x.goodToKnow}</h2>
          <ul className="mt-4 flex list-disc flex-col gap-3 pl-5 text-[15px] leading-relaxed text-foreground/75 marker:text-primary">
            {[...x.tips, x.code].map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>
      </div>
    </ViewShell>
  )
}
