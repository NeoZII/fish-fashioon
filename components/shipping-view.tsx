'use client'

import { useEffect, useState } from 'react'
import { clampWeight, ShippingEstimate, useShipCountry } from '@/components/shipping-estimate'
import { ViewShell } from '@/components/view-shell'
import { useGoBack } from '@/hooks/use-go-back'
import { categoryLabel } from '@/lib/i18n'
import type { FxRates } from '@/lib/money'
import { setRates, useT } from '@/lib/prefs'
import { parcelGrams } from '@/lib/shipping'
import { useToolsText } from '@/lib/tools-text'

/** Kinds of items offered as quick picks for guessing the weight. */
const PICKS = ['T-SHIRTS', 'HOODIES', 'PANTS', 'JACKETS', 'SHOES', 'BOOTS', 'BAGS', 'CAPS', 'JEWELLERY']
const PICK_MAX = 20

export function ShippingView({ rates }: { rates: FxRates | null }) {
  const t = useT()
  const x = useToolsText().shipping
  const goBack = useGoBack('/how-to-buy')
  const [country, setCountry] = useShipCountry()
  const [grams, setGrams] = useState(2000)
  const [picks, setPicks] = useState<Record<string, number>>({})

  useEffect(() => {
    setRates(rates)
  }, [rates])

  const change = (category: string, by: number) => {
    const next = { ...picks, [category]: Math.min(PICK_MAX, Math.max(0, (picks[category] ?? 0) + by)) }
    setPicks(next)
    const items = Object.entries(next).map(([c, quantity]) => ({ category: c, quantity }))
    if (items.some((i) => i.quantity)) setGrams(clampWeight(parcelGrams(items)))
  }

  return (
    <ViewShell instant title={x.title} accent="primary" onBack={goBack} backLabel={t.common.back}>
      <p className="mb-10 max-w-xl font-mono text-sm leading-relaxed text-muted-foreground">{x.intro}</p>
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-20">
        <ShippingEstimate country={country} onCountry={setCountry} grams={grams} onGrams={setGrams} />
        <div className="flex flex-col gap-12">
          <section>
            <h2 className="font-display text-3xl italic tracking-wide text-foreground">{x.contents}</h2>
            <p className="mt-2 font-mono text-sm leading-relaxed text-muted-foreground">{x.contentsHow}</p>
            <ul className="mt-4 divide-y divide-border border-y border-border">
              {PICKS.map((c) => {
                const n = picks[c] ?? 0
                const label = categoryLabel(t, c)
                return (
                  <li key={c} className="flex items-center justify-between gap-4 py-1.5">
                    <span className={`font-mono text-[13px] ${n ? 'text-foreground' : 'text-muted-foreground'}`}>{label}</span>
                    <Stepper label={label} value={n} min={0} max={PICK_MAX} onChange={(by) => change(c, by)} />
                  </li>
                )
              })}
            </ul>
          </section>
          <section>
            <h2 className="font-display text-3xl italic tracking-wide text-foreground">{x.goodToKnow}</h2>
            <ul className="mt-4 flex list-disc flex-col gap-3 pl-5 text-[15px] leading-relaxed text-foreground/75 marker:text-primary">
              {[...x.tips, x.code].map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </ViewShell>
  )
}

/** − 2 + control with thumb-sized buttons. */
export function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (by: 1 | -1) => void
}) {
  const x = useToolsText().haul
  const button =
    'flex size-11 items-center justify-center font-mono text-xl text-foreground transition-colors hover:text-primary disabled:text-muted-foreground/40'
  return (
    <span role="group" aria-label={x.quantity(label)} className="flex items-center border border-border">
      <button type="button" aria-label={x.less} disabled={value <= min} onClick={() => onChange(-1)} className={button}>
        −
      </button>
      <span className="w-7 text-center font-mono text-sm tabular-nums text-foreground" aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label={x.more} disabled={value >= max} onClick={() => onChange(1)} className={button}>
        +
      </button>
    </span>
  )
}
