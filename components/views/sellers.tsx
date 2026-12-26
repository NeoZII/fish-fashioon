'use client'

import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import type { Product } from '@/lib/data'
import { labelMatches } from '@/lib/search'
import { sellerPicture } from '@/lib/seller-pictures'
import { sellerPath, sellerSummaries, type SellerSummary } from '@/lib/sellers'
import { ViewShell } from '@/components/view-shell'
import { SearchBar } from '@/components/search-bar'
import { SearchAllLink } from '@/components/search-all-link'
import { GridSkeleton } from '@/components/product-grid'
import { ProductImage } from '@/components/product-image'
import { useT } from '@/lib/prefs'
import { categoryLabel, type Messages } from '@/lib/i18n'

/** Sellers shown as big photo cards; the others follow as compact rows. */
const TOP = 12

/** What a seller mostly does: "DIOR · PANTS". */
function speciality(t: Messages, s: SellerSummary): string {
  const categories = s.categories.map((c) => categoryLabel(t, c))
  return (s.brand ? [s.brand, categories[0]] : categories).filter(Boolean).join(' · ')
}

/** Seller directory: every seller with a picture and what they do, linking to their page. */
export function Sellers({
  items,
  onBack,
  onSearchAll,
  loading = false,
  starter,
}: {
  items: Product[]
  onBack: () => void
  /** Continue a search in All Items. */
  onSearchAll: (query: string) => void
  /** Catalogue still downloading. */
  loading?: boolean
  /** The directory from the server, shown until the catalogue lands. */
  starter?: SellerSummary[]
}) {
  const [query, setQuery] = useState('')
  const t = useT()
  const handleSearch = useCallback((value: string) => setQuery(value), [])

  const fromServer = loading && Boolean(starter?.length)
  const sellers = useMemo(
    () => (items.length ? sellerSummaries(items) : (starter ?? [])),
    [items, starter],
  )

  const found = useMemo(() => {
    if (!query) return sellers
    // Names first; without a match, sellers known for that brand.
    const byName = sellers.filter((s) => labelMatches(s.name, query))
    return byName.length ? byName : sellers.filter((s) => s.brand && labelMatches(s.brand, query))
  }, [sellers, query])

  const top = query ? found : found.slice(0, TOP)
  const rest = query ? [] : found.slice(TOP)

  return (
    <ViewShell
      instant={fromServer}
      index="03"
      title={t.section.sellers}
      subtitle="THE PLUGS"
      accent="primary"
      onBack={onBack}
      toolbar={<SearchBar onChange={handleSearch} accent="primary" placeholder={t.filters.findSeller} />}
    >
      <p className="mb-8 max-w-xl font-mono text-sm leading-relaxed text-muted-foreground">{t.sellers.intro}</p>
      <SearchAllLink query={query} onSearchAll={onSearchAll} />

      {loading && !fromServer ? (
        <GridSkeleton />
      ) : !found.length ? (
        <div className="border border-dashed border-border px-4 py-20 text-center font-mono text-sm tracking-[0.2em] text-muted-foreground">
          {query ? t.filters.noMatch(query) : t.common.emptyDrawer}
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-4">
            {top.map((s, i) => (
              <li key={s.name}>
                <Link
                  href={sellerPath(s.name)}
                  prefetch={false}
                  className="group flex h-full flex-col overflow-hidden rounded-md border border-border bg-card transition-colors hover:border-primary focus-visible:border-primary"
                >
                  <span className="relative block aspect-square overflow-hidden">
                    <ProductImage
                      src={sellerPicture(s.name, 640) ?? s.image}
                      alt=""
                      loading={i < 4 ? 'eager' : 'lazy'}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </span>
                  <span className="flex flex-1 flex-col gap-1.5 p-3">
                    <span className="font-display text-xl italic leading-tight tracking-wide text-foreground [overflow-wrap:anywhere] group-hover:text-primary md:text-2xl">
                      {s.name}
                    </span>
                    <span className="font-mono text-[11px] leading-relaxed tracking-[0.1em] text-muted-foreground">
                      {speciality(t, s)}
                    </span>
                    <span className="mt-auto pt-1 font-mono text-xs font-bold tabular-nums text-primary">
                      {t.common.items(s.n)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {rest.length > 0 && (
            <>
              <h2 className="mt-14 font-display text-3xl italic tracking-wide text-foreground md:text-4xl">
                {t.sellers.more}
              </h2>
              <ul className="mt-5 grid gap-x-8 border-t border-border sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((s) => (
                  <li key={s.name} className="border-b border-border">
                    <Link href={sellerPath(s.name)} prefetch={false} className="group flex items-center gap-4 py-3">
                      <span className="relative block size-14 shrink-0 overflow-hidden rounded-sm bg-card">
                        <ProductImage
                          src={sellerPicture(s.name, 200) ?? s.image}
                          alt=""
                          size={200}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="font-display text-lg italic leading-none tracking-wide text-foreground [overflow-wrap:anywhere] group-hover:text-primary">
                          {s.name}
                        </span>
                        <span className="truncate font-mono text-[11px] tracking-[0.1em] text-muted-foreground">
                          {speciality(t, s)}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-primary">{t.common.items(s.n)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </ViewShell>
  )
}
