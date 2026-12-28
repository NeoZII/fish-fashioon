'use client'

import { ArrowRight, ChevronDown } from 'lucide-react'
import Link from 'next/link'
import { ViewShell } from '@/components/view-shell'
import { useGoBack } from '@/hooks/use-go-back'
import { SOCIALS } from '@/lib/data'
import { useT } from '@/lib/prefs'
import { useToolsText, type FaqLink } from '@/lib/tools-text'

const LINKS: Record<FaqLink, string> = {
  shipping: '/shipping',
  howToBuy: '/how-to-buy',
  discord: SOCIALS.find((s) => s.label === 'DISCORD')?.href ?? '/socials',
}

const linkClass =
  'mt-3 inline-flex min-h-[44px] items-center gap-2 font-mono text-xs font-bold tracking-[0.1em] text-primary underline-offset-4 hover:underline'

export function FaqView() {
  const t = useT()
  const x = useToolsText().faq
  const goBack = useGoBack('/')
  return (
    <ViewShell instant title={x.title} accent="primary" onBack={goBack} backLabel={t.common.back}>
      <p className="mb-10 max-w-xl font-mono text-sm leading-relaxed text-muted-foreground">{x.intro}</p>
      <div className="flex max-w-3xl flex-col gap-12">
        {x.groups.map((g) => (
          <section key={g.title}>
            <h2 className="font-display text-3xl italic tracking-wide text-foreground md:text-4xl">{g.title}</h2>
            <div className="mt-4 divide-y divide-border border-y border-border">
              {g.items.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-semibold leading-snug text-foreground hover:text-primary [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                  </summary>
                  <div className="max-w-2xl pb-5 pr-8">
                    <p className="text-pretty text-[15px] leading-relaxed text-foreground/75">{item.a}</p>
                    {item.link &&
                      (LINKS[item.link].startsWith('/') ? (
                        <Link href={LINKS[item.link]} className={linkClass}>
                          {x.links[item.link]}
                          <ArrowRight className="size-4" aria-hidden />
                        </Link>
                      ) : (
                        <a href={LINKS[item.link]} target="_blank" rel="noopener noreferrer" className={linkClass}>
                          {x.links[item.link]}
                          <ArrowRight className="size-4" aria-hidden />
                        </a>
                      ))}
                  </div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </ViewShell>
  )
}
