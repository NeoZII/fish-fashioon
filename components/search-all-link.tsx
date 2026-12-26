'use client'

import { ArrowRight } from 'lucide-react'
import { useT } from '@/lib/prefs'

/** Under a search on Latest Drops or Trending: run the same search on every item. */
export function SearchAllLink({ query, onSearchAll }: { query: string; onSearchAll: (query: string) => void }) {
  const t = useT()
  if (!query) return null
  return (
    <button
      type="button"
      onClick={() => onSearchAll(query)}
      className="mb-6 flex min-h-[44px] max-w-full items-center gap-2 border border-border px-4 py-2 text-left font-mono text-[11px] font-bold tracking-[0.15em] text-foreground transition-colors hover:border-secondary hover:text-secondary"
      style={{ transform: 'skewX(-8deg)' }}
    >
      <span className="min-w-0 break-words">{t.sort.searchAll(query)}</span>
      <ArrowRight className="size-4 shrink-0" aria-hidden />
    </button>
  )
}
