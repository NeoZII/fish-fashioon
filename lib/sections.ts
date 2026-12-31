import type { ViewId } from './data'
import { COUPON_VALUE } from './i18n'
import type { Season } from './season'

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

type SectionMeta = { title: string; description: string }

const OFFER_NAME: Record<Season, string> = { christmas: 'Christmas ', newyear: 'New Year ', plain: '' }

/** The offer page's title + description change with the season. */
export function offerMeta(season: Season): SectionMeta {
  return {
    title: `$${COUPON_VALUE}+ ${OFFER_NAME[season]}Discount`,
    description: `Fashion Sea ${OFFER_NAME[season]}offer: $${COUPON_VALUE}+ in Kakobuy coupons, plus shipping codes Fashionsea (−20%) and seafinds (−$15).`,
  }
}

/** Title + description per section, used for link previews and search results. */
export const SECTION_META: Record<Exclude<ViewId, 'menu' | 'countdown'>, SectionMeta> = {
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
  community: {
    title: 'Community Hub',
    description: 'Build outfits from the finds in the Fit Builder, vote on interest checks to decide which grails the sellers make next, and join the Fashion Sea Discord.',
  },
  favourites: {
    title: 'My Favourites',
    description: 'Your saved Fashion Sea finds. Tap the heart on any item to save it here.',
  },
}

/** Personal pages that search engines shouldn't index. */
export const PRIVATE_PATHS = new Set(['/favourites'])
