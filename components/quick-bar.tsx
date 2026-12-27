'use client'

import { Heart, Menu, Truck, UsersRound, type LucideIcon } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { IntentLink } from '@/components/intent-link'
import { useAppNavigate } from '@/components/nav-context'
import type { ViewId } from '@/lib/data'
import { useFavourites } from '@/lib/favourites'
import { useT } from '@/lib/prefs'
import { VIEW_PATHS } from '@/lib/sections'

const ITEM =
  'relative flex h-[60px] min-w-0 flex-1 flex-col items-center justify-center gap-1 font-mono text-[11px] font-bold transition-colors'

/** Bottom bar on phones, on every section page: one tap to the menu, Community, favourites and shipping. */
export function QuickBar() {
  const t = useT()
  const navigate = useAppNavigate()
  const path = usePathname()
  const { count } = useFavourites()

  const items: { label: string; aria?: string; href: string; view?: ViewId; Icon: LucideIcon; tint: string }[] = [
    { label: t.menu.barMenu, href: '/', view: 'menu', Icon: Menu, tint: '' },
    { label: t.menu.barCommunity, href: VIEW_PATHS.community, view: 'community', Icon: UsersRound, tint: 'text-primary' },
    {
      label: t.menu.barSaved,
      aria: t.fav.linkAria(count),
      href: VIEW_PATHS.favourites,
      view: 'favourites',
      Icon: Heart,
      tint: 'text-fav',
    },
    { label: t.menu.barShipping, href: '/shipping', Icon: Truck, tint: '' },
  ]

  // z-25: above the page, below the sticky toolbar (z-30) that the filter sheet lives in.
  return (
    <nav
      aria-label={t.menu.quickMenu}
      className="fixed inset-x-0 bottom-0 z-[25] flex border-t-2 border-primary bg-background px-1 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {items.map(({ label, aria, href, view, Icon, tint }) => {
        const current = path === href
        return (
          <IntentLink
            key={href}
            href={href}
            aria-label={aria}
            aria-current={current ? 'page' : undefined}
            onClick={(e) => {
              // Inside the app: same curtain transition as the menu. New-tab clicks stay normal links.
              if (!navigate || !view || e.metaKey || e.ctrlKey || e.shiftKey) return
              e.preventDefault()
              navigate(view)
            }}
            className={`${ITEM} ${current ? 'bg-muted text-foreground' : 'text-foreground/85'}`}
          >
            <span className="relative">
              <Icon className={`size-[22px] ${tint}`} aria-hidden />
              {view === 'favourites' && count > 0 && (
                <span
                  aria-hidden
                  className="absolute -right-3 -top-1.5 min-w-[18px] rounded-full bg-fav px-1 text-center text-[11px] leading-[18px] tabular-nums text-fav-foreground"
                >
                  {count}
                </span>
              )}
            </span>
            <span className="max-w-full truncate">{label}</span>
          </IntentLink>
        )
      })}
    </nav>
  )
}
