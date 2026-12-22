import { Gift, PartyPopper, Snowflake, Sparkles, Tag, type LucideIcon } from 'lucide-react'
import type { Season } from '@/lib/season'

const RED =
  'bg-destructive text-destructive-foreground shadow-[0_0_32px_-8px_var(--color-destructive)] hover:shadow-[0_0_42px_-6px_var(--color-destructive)]'

/** Colours, texture and icons of the offer banner and sign-up button per season (CSS in app/globals.css). */
export const OFFER_LOOK: Record<
  Season,
  { ribbon: string; dust: string; Left: LucideIcon; leftClass: string; Right: LucideIcon }
> = {
  christmas: {
    ribbon: `xmas-ribbon ${RED}`,
    dust: 'xmas-snow',
    Left: Snowflake,
    leftClass: 'motion-safe:animate-[spin_8s_linear_infinite]',
    Right: Gift,
  },
  newyear: {
    ribbon: 'ny-ribbon text-black shadow-[0_0_32px_-8px_oklch(0.83_0.15_88)] hover:shadow-[0_0_42px_-6px_oklch(0.83_0.15_88)]',
    dust: 'ny-glitter',
    Left: Sparkles,
    leftClass: '',
    Right: PartyPopper,
  },
  plain: { ribbon: RED, dust: '', Left: Tag, leftClass: '', Right: Gift },
}
