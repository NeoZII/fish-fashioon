'use client'

import { ChevronDown } from 'lucide-react'
import type { FilterGroup } from '@/components/mobile-filters'

/** Desktop: one compact dropdown per group, next to the search box or in a row of their own (`alone`). */
export function SortPriceSelects({
  groups,
  accent = 'primary',
  alone = false,
}: {
  groups: FilterGroup[]
  accent?: 'primary' | 'secondary'
  alone?: boolean
}) {
  const activeClass = accent === 'primary' ? 'border-primary text-primary' : 'border-secondary text-secondary'
  return (
    <div className={`hidden shrink-0 items-center gap-3 py-2 pr-10 md:flex ${alone ? 'pl-10' : ''}`}>
      {groups.map((g) => (
        <label
          key={g.id}
          className={`relative flex min-h-[42px] skew-x-[-8deg] items-center border bg-card font-mono text-[11px] font-bold transition-colors focus-within:ring-2 focus-within:ring-ring ${
            g.active === 'ALL' ? 'border-border text-foreground hover:border-foreground' : activeClass
          }`}
        >
          <span className="pointer-events-none skew-x-[8deg] pl-4 tracking-[0.2em] text-muted-foreground">{g.label}</span>
          <select
            value={g.active}
            onChange={(e) => g.onChange(e.target.value)}
            className="min-h-[40px] skew-x-[8deg] cursor-pointer appearance-none bg-transparent pl-3 pr-10 tracking-[0.1em] outline-none [color-scheme:dark]"
          >
            {g.options.map((o) => (
              <option key={o} value={o} className="bg-card text-foreground">
                {g.formatOption ? g.formatOption(o) : o}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 size-4 skew-x-[8deg]" aria-hidden />
        </label>
      ))}
    </div>
  )
}
