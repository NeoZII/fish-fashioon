import type { ViewId } from './data'
import { COUPON_VALUE } from './i18n'

/** Public URL of each view. The menu lives at the site root. */
export const VIEW_PATHS: Record<ViewId, string> = {
  menu: '/',
  drops: '/latest',
  trending: '/trending',
  archive: '/all',
  sellers: '/sellers',
  manifesto: '/how-to-buy',
  socials: '/socials',
  countdown: '/burberry',
  community: '/community',
  favourites: '/favourites',
}

/** Section slugs that get their own page (everything except the menu). */
export const SECTION_SLUGS = Object.values(VIEW_PATHS)
  .filter((p) => p !== '/')
  .map((p) => p.slice(1))

export function viewFromPath(pathname: string): ViewId | null {
  const clean = pathname.replace(/\/+$/, '') || '/'
  const entry = (Object.entries(VIEW_PATHS) as [ViewId, string][]).find(([, path]) => path === clean)
  return entry ? entry[0] : null
}

/** Title + description per section, used for link previews and search results. */
export const SECTION_META: Record<Exclude<ViewId, 'menu'>, { title: string; description: string }> = {
  drops: {
    title: 'Latest Drops',
    description: 'Everything added to Fashion Sea in the last 7 days, with direct Kakobuy links. Updated daily.',
  },
  trending: {
    title: 'Trending',
    description: 'The Fashion Sea finds people are buying the most this week, updated all day.',
  },
  archive: {
    title: 'All Items',
    description: 'Every find on Fashion Sea: thousands of pieces from 170+ brands, filter by category and brand.',
  },
  sellers: {
    title: 'Sellers',
    description: 'Shop Fashion Sea finds by seller: every plug in one place.',
  },
  manifesto: {
    title: 'How to Buy',
    description: 'Video and step-by-step guide to ordering with Kakobuy, from account to doorstep, plus shipping coupon codes.',
  },
  socials: {
    title: 'Socials',
    description: 'Fashion Sea on TikTok, Instagram and Discord.',
  },
  countdown: {
    title: `$${COUPON_VALUE}+ Christmas Discount`,
    description: `Fashion Sea Christmas offer: $${COUPON_VALUE}+ in Kakobuy coupons, plus shipping codes Fashionsea (−20%) and seafinds (−$15).`,
  },
  community: {
    title: 'Community Hub',
    description: 'Vote on interest checks and help decide which grails the sellers make next: step-by-step guide to voting on the Fashion Sea Discord.',
  },
  favourites: {
    title: 'My Favourites',
    description: 'Your saved Fashion Sea finds. Tap the heart on any item to save it here.',
  },
}

/** Personal pages that search engines shouldn't index. */
export const PRIVATE_PATHS = new Set(['/favourites'])
