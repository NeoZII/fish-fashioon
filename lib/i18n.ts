/**
 * Interface translations: English, French, Russian, Polish.
 * Product titles, brands and sellers come from the sheet and stay as they are.
 *
 * Every language implements the same `Messages` shape, so a missing string is a
 * type error at build time rather than a blank button on the site.
 */

import { localeFor } from './money'
import type { Season } from './season'

/**
 * Value of the Kakobuy sign-up coupons, in US dollars. Used by the promo
 * pop-up, How to Buy, the buy prompt and the offer page in every language,
 * so the number only has to change here.
 */
export const COUPON_VALUE = 450

export const LANGS = ['en', 'fr', 'ru', 'pl'] as const
export type Lang = (typeof LANGS)[number]

export const LANG_NAMES: Record<Lang, { short: string; name: string }> = {
  en: { short: 'EN', name: 'English' },
  fr: { short: 'FR', name: 'Français' },
  ru: { short: 'RU', name: 'Русский' },
  pl: { short: 'PL', name: 'Polski' },
}

type Forms = { one: string; few?: string; many?: string; other: string }

const rules = new Map<Lang, Intl.PluralRules>()
/** Pick the right plural form ("1 item", "3 товара", "5 produktów"). */
function plural(lang: Lang, n: number, forms: Forms): string {
  let r = rules.get(lang)
  if (!r) {
    r = new Intl.PluralRules(localeFor(lang))
    rules.set(lang, r)
  }
  const cat = r.select(n) as keyof Forms
  return forms[cat] ?? forms.other
}

export function formatCount(lang: Lang, n: number): string {
  return n.toLocaleString(localeFor(lang))
}

type SectionId =
  | 'drops'
  | 'trending'
  | 'archive'
  | 'sellers'
  | 'manifesto'
  | 'socials'
  | 'community'
  | 'favourites'
type Step = { title: string; body: string }

export type WhatsNewCard =
  | 'wishlist'
  | 'sellers'
  | 'shipping'
  | 'sort'
  | 'faq'
  | 'find'
  | 'favs'
  | 'shareFavs'
  | 'buy'
  | 'video'
  | 'codes'
  | 'prefs'
  | 'search'
  | 'items'
  | 'links'
  | 'trending'
  | 'weekly'
  | 'fit'

export type Messages = {
  /** Big menu labels and section titles. */
  section: Record<SectionId, string>
  /** Browser-tab titles (the offer page's is in `offer`). */
  tab: Record<SectionId, string>
  menu: {
    newBadge: (n: number) => string
    ariaNew: (label: string, n: number) => string
    ariaSaved: (label: string, n: number) => string
    mainMenu: string
    slideshowAria: string
    /** Small links under the main menu (screen readers). */
    more: string
    /** Community Hub block: the line under its name, with and without the event. */
    hubEvent: string
    hubVote: string
    /** Sticker while the event runs, and what it means for screen readers. */
    live: string
    eventAria: string
    savedCount: (n: number) => string
    savedNone: string
    /** Small tab that explains the site in three steps: find, buy, ship. */
    newHere: string
    newHereLead: string
    steps: { title: string; body: string }[]
    shipping: string
    shippingSub: string
    whatsNew: string
    /** Bottom bar on phones. */
    quickMenu: string
    barMenu: string
    barCommunity: string
    barSaved: string
    barShipping: string
  }
  common: {
    menu: string
    /** Phones: the button that shows there is more below. */
    scroll: string
    back: string
    all: string
    category: string
    brand: string
    style: string
    seller: string
    loading: string
    loadingSr: string
    close: string
    share: string
    copied: string
    copyLink: string
    buy: string
    items: (n: number) => string
    newCount: (n: number) => string
    searchPlaceholder: string
    searchAria: string
    clearSearch: string
    noItemsFound: string
    emptyDrawer: string
  }
  drops: { intro: string }
  archive: {
    intro: (n: number) => string
    /** Intro on a brand page: brand, item count, its top categories (already translated). */
    brandIntro: (brand: string, n: number, categories: string) => string
  }
  sellers: {
    intro: string
    /** Heading above the smaller sellers. */
    more: string
    /** Seller page: name, item count, top categories (already translated). */
    pageIntro: (seller: string, n: number, categories: string) => string
  }
  grid: {
    shuffle: string
    shuffleAria: string
    reported: string
    loadMore: string
    viewAria: (t: string) => string
    reportAria: (t: string) => string
    reportTitle: string
    buyAria: (t: string) => string
    reportItem: string
    deadLink: string
    outOfStock: string
    submit: string
    sending: string
    reportDialog: string
  }
  fav: {
    save: string
    saved: string
    addAria: (t: string) => string
    removeAria: (t: string) => string
    saveTip: string
    savedTip: string
    linkAria: (n: number) => string
  }
  favPage: {
    savedCount: (n: number) => string
    emptyLine: string
    totalPrefix: string
    beforeShipping: string
    withoutPrice: (n: number) => string
    howItWorks: string
    clearAll: string
    tapAgain: string
    unavailable: (n: number) => string
    remove: string
    loadingFavs: string
    noFavs: string
  }
  intro: {
    kicker: string
    title: string
    lead: string
    /** {heart}, {drops}, {all} are replaced with styled elements. */
    step1: string
    step2: string
    /** {buy} is replaced with a styled element. */
    step3: string
    note: string
    gotIt: string
    browse: string
  }
  filters: {
    title: string
    clearAll: string
    show: (n: number) => string
    close: string
    remove: (label: string, value: string) => string
    findBrand: string
    findSeller: string
    noMatch: (q: string) => string
  }
  /** Links to the shipping estimate and the FAQ. */
  tools: {
    shippingCard: string
    faqCard: string
    /** On an item page: opens the estimate for that kind of item. */
    estimate: string
  }
  sort: {
    sort: string
    price: string
    /** Names of the pages' own orders. */
    mixed: string
    hottest: string
    newest: string
    low: string
    high: string
    anyPrice: string
    under: (amount: string) => string
    /** Continues a Sellers search in All Items. */
    searchAll: (query: string) => string
  }
  item: {
    seller: string
    added: (date: string) => string
    buyOn: string
    note: string
    eurNote: string
    howToBuy: string
    more: string
    shareText: (title: string, price: string | null) => string
  }
  manifesto: {
    intro: string
    cta: string
    ctaSub: string
    steps: Step[]
  }
  socials: { intro: string; comingSoon: string; footer: string }
  /**
   * Offer banner on the menu and its page (/burberry), one text set per season
   * (lib/season.ts picks it by date). `banner` is also the page title, `tab`
   * the browser-tab title, `signupSub` the line under the sign-up button.
   */
  offer: Record<Season, { banner: string; tab: string; aria: string; signupSub: string; intro: string }>
  /** Sign-up button on the offer page. */
  offerSignup: string
  community: {
    /** Community Hub (/community): the Fit Builder at the top. */
    fitTile: string
    fitTileSub: string
    fitCta: string
    fitHint: string
    openFit: (name: string) => string
    /** Tiles below it; the wishlist one shows while the event runs. */
    icTile: string
    icTileSub: string
    wishTile: string
    wishTileSub: string
    /** Interest Checks Vote tutorial. */
    icTitle: string
    icIntro: string
    join: string
    joinSub: string
    steps: Step[]
    /** The two ways to vote (step 4). */
    waysTitle: string
    /** Caption above the example Discord card. */
    exampleLabel: string
    ways: { tag: string; title: string; body: string }[]
    tip: string
  }
  promo: {
    headline: string
    tapToCopy: string
    copied: string
    bodyBefore: string
    highlight: string
    bodyAfter: string
    claim: string
    noThanks: string
    dialogAria: string
    closeOffer: string
    copyAria: (code: string) => string
  }
  notFound: { title: string; body: string; browseAll: string; latest: string }
  prefs: {
    language: string
    currency: string
    aria: string
    /** `live`: the rate came from the ECB today (otherwise it's an approximation). */
    rate: (eurPerUsd: string, live: boolean) => string
  }
  video: {
    title: string
    note: string
  }
  /** Kakobuy coupon codes (the codes themselves are never translated). */
  codes: {
    title: string
    how: string
    fashionsea: string
    seafinds: string
    tapToCopy: string
    copied: string
    copyAria: (code: string) => string
  }
  /** A favourites list someone shared (/list/…). */
  /** "Buy this fit": every piece of a fit from the Fit Builder. */
  buyFit: {
    title: string
    titleMany: (n: number) => string
    fitN: (n: number) => string
    unnamed: string
    pieces: (n: number) => string
    noShipping: string
    gone: (n: number) => string
    unavailable: string
    instead: string
    change: string
  }
  shared: {
    title: string
    lead: (n: number) => string
    saveAll: string
    added: (n: number) => string
    allThere: string
    openMine: string
    unavailable: (n: number) => string
    empty: string
    /** Button on My Favourites. */
    shareList: string
    shareTitle: (n: number) => string
    limit: (n: number) => string
  }
  trending: {
    intro: string
    warming: string
    hot: string
    taps: (n: number) => string
  }
  /** 404 page for unknown addresses (removed items have their own: notFound). */
  pageNotFound: { title: string; body: string }
  week: {
    title: (n: number) => string
    lead: (count: number, range: string) => string
    top: string
    all: string
    prev: string
    next: string
    empty: string
    latestLink: string
  }
  /** "First time on Kakobuy?" step on the first BUY tap. */
  gate: {
    kicker: string
    title: string
    body: string
    newHere: string
    newHereSub: string
    haveAccount: string
    howItWorks: string
    kickerDone: string
    titleDone: (item: string) => string
    bodyDone: string
    yesOpen: (item: string) => string
    notYet: string
    savedTitle: string
    finishSignup: string
    signedUp: string
  }
  whatsNew: {
    button: string
    kickerNew: string
    titleNew: string
    leadNew: string
    kickerBack: string
    titleBack: string
    leadBack: string
    gotIt: string
    open: string
    cards: Record<WhatsNewCard, { title: string; body: string }>
  }
  /** Category chips and card tags (sheet values are English upper case). */
  categories: Record<string, string>
}

const en: Messages = {
  section: {
    drops: 'LATEST DROPS',
    trending: 'TRENDING',
    archive: 'ALL ITEMS',
    sellers: 'SELLERS',
    manifesto: 'HOW TO BUY',
    socials: 'SOCIALS',
    community: 'COMMUNITY HUB',
    favourites: 'MY FAVOURITES',
  },
  tab: {
    drops: 'Latest Drops',
    trending: 'Trending',
    archive: 'All Items',
    sellers: 'Sellers',
    manifesto: 'How to Buy',
    socials: 'Socials',
    community: 'Community Hub',
    favourites: 'My Favourites',
  },
  menu: {
    newBadge: (n) => `${n} NEW`,
    ariaNew: (label, n) => `${label}, ${n} new this week`,
    ariaSaved: (label, n) => `${label}, ${n} saved`,
    mainMenu: 'Main menu',
    slideshowAria: 'Open all items',
    more: 'More links',
    hubEvent: 'Win your wishlist by Dec 31',
    hubVote: 'Vote for your grails',
    live: 'GIFT EVENT LIVE',
    eventAria: 'Christmas gift event is live',
    savedCount: (n) => `${n} saved`,
    savedNone: 'Tap a heart',
    newHere: 'New here?',
    newHereLead: 'We find the pieces. You buy them on Kakobuy.',
    steps: [
      { title: 'FIND A PIECE', body: 'See this week’s new finds' },
      { title: 'BUY IT ON KAKOBUY', body: 'Short video, step by step' },
      { title: 'SHIP IT HOME', body: 'See the cost for your country' },
    ],
    shipping: 'SHIPPING',
    shippingSub: 'Get an estimate',
    whatsNew: 'What’s new',
    quickMenu: 'Quick menu',
    barMenu: 'Menu',
    barCommunity: 'Community',
    barSaved: 'Saved',
    barShipping: 'Shipping',
  },
  common: {
    menu: 'MENU',
    scroll: 'SCROLL FOR MORE',
    back: 'BACK',
    all: 'ALL',
    category: 'CATEGORY',
    brand: 'BRAND',
    style: 'STYLE',
    seller: 'SELLER',
    loading: 'LOADING',
    loadingSr: 'the catalogue',
    close: 'Close',
    share: 'SHARE',
    copied: 'COPIED',
    copyLink: 'COPY LINK',
    buy: 'BUY',
    items: (n) => `${formatCount('en', n)} ${n === 1 ? 'ITEM' : 'ITEMS'}`,
    newCount: (n) => `${formatCount('en', n)} NEW`,
    searchPlaceholder: 'Search items…',
    searchAria: 'Search items',
    clearSearch: 'Clear search',
    noItemsFound: 'NO ITEMS FOUND',
    emptyDrawer: 'NOTHING IN THIS DRAWER YET',
  },
  drops: { intro: 'Everything dropped in the last seven days. Daily updates!' },
  archive: {
    intro: (n) => `Every item catalogued: ${formatCount('en', n)} finds and more added daily.`,
    brandIntro: (brand, n, categories) =>
      `${formatCount('en', n)} ${brand} ${n === 1 ? 'find' : 'finds'} with direct Kakobuy links${categories ? `, mostly ${categories}` : ''}. New pieces added every day.`,
  },
  sellers: {
    intro: 'Every plug in one place, every seller verified before they touch the feed.',
    more: 'MORE SELLERS',
    pageIntro: (seller, n, categories) =>
      `${formatCount('en', n)} ${n === 1 ? 'find' : 'finds'} from ${seller} with direct Kakobuy links${categories ? `, mostly ${categories}` : ''}. Newest first.`,
  },
  grid: {
    shuffle: 'SHUFFLE',
    shuffleAria: 'Shuffle products',
    reported: 'THANKS, REPORTED!',
    loadMore: 'LOAD MORE',
    viewAria: (t) => `View ${t}`,
    reportAria: (t) => `Report ${t}`,
    reportTitle: 'Report this item',
    buyAria: (t) => `Buy ${t}`,
    reportItem: 'REPORT ITEM',
    deadLink: 'DEAD LINK',
    outOfStock: 'OUT OF STOCK',
    submit: 'SUBMIT',
    sending: 'SENDING…',
    reportDialog: 'Report product',
  },
  fav: {
    save: 'SAVE',
    saved: 'SAVED',
    addAria: (t) => `Save ${t} to My Favourites`,
    removeAria: (t) => `Remove ${t} from My Favourites`,
    saveTip: 'Save to My Favourites',
    savedTip: 'Saved to My Favourites',
    linkAria: (n) => `My Favourites (${n} saved)`,
  },
  favPage: {
    savedCount: (n) => `${formatCount('en', n)} saved ${n === 1 ? 'find' : 'finds'}.`,
    emptyLine: 'Your saved finds live here.',
    totalPrefix: 'Total about',
    beforeShipping: 'before shipping',
    withoutPrice: (n) => `(${n} without price)`,
    howItWorks: 'HOW IT WORKS',
    clearAll: 'CLEAR ALL',
    tapAgain: 'TAP AGAIN TO CLEAR',
    unavailable: (n) => `${n} saved ${n === 1 ? 'item is' : 'items are'} no longer available.`,
    remove: 'REMOVE',
    loadingFavs: 'LOADING YOUR FAVOURITES…',
    noFavs: 'NO FAVOURITES YET',
  },
  intro: {
    kicker: 'HOW IT WORKS',
    title: 'MY FAVOURITES',
    lead: 'Save the finds you like and come back to them anytime.',
    step1: 'Tap the {heart} on any item in {drops} or {all}.',
    step2: 'It lands here instantly. No account, no sign-up.',
    step3: 'Hit {buy} when you’re ready, or tap the heart again to remove it.',
    note: 'Your favourites are saved in this browser on this device. Clearing your browser data removes them.',
    gotIt: 'GOT IT',
    browse: 'BROWSE DROPS',
  },
  filters: {
    title: 'FILTERS',
    clearAll: 'CLEAR ALL',
    show: (n) => `SHOW ${formatCount('en', n)} ${n === 1 ? 'ITEM' : 'ITEMS'}`,
    close: 'Close filters',
    remove: (label, value) => `Remove ${label.toLowerCase()} filter ${value}`,
    findBrand: 'Find a brand…',
    findSeller: 'Find a seller…',
    noMatch: (q) => `No matches for “${q}”.`,
  },
  tools: {
    shippingCard: 'What will shipping cost?',
    faqCard: 'Questions and answers',
    estimate: 'SHIPPING ESTIMATE',
  },
  sort: {
    sort: 'SORT',
    price: 'PRICE',
    mixed: 'MIXED',
    hottest: 'MOST WANTED',
    newest: 'NEWEST',
    low: 'PRICE: LOW TO HIGH',
    high: 'PRICE: HIGH TO LOW',
    anyPrice: 'ANY',
    under: (x) => `UNDER ${x}`,
    searchAll: (q) => `SEARCH ALL ITEMS FOR “${q}”`,
  },
  item: {
    seller: 'SELLER',
    added: (d) => `ADDED ${d}`,
    buyOn: 'BUY ON KAKOBUY',
    note: 'Price is the seller’s listing converted by Kakobuy. Shipping is paid separately once your haul reaches the warehouse.',
    eurNote: 'Prices in € are an estimate at today’s exchange rate.',
    howToBuy: 'How to buy',
    more: 'MORE LIKE THIS',
    shareText: (title, price) => `${title}${price ? ` · ${price}` : ''} on Fashion Sea`,
  },
  manifesto: {
    intro: 'Eight steps from account to doorstep. Follow them in order — start with the account link so your coupons lock in.',
    cta: 'Create your account',
    ctaSub: `+ unlock $${COUPON_VALUE}+ in free coupons`,
    steps: [
      { title: 'CREATE AN ACCOUNT', body: 'Sign up on Kakobuy using the link below. Important — use this link so your coupons apply.' },
      { title: 'FIND YOUR ITEM', body: 'Search directly on the website for the piece you want.' },
      { title: 'ADD TO CART', body: 'Choose the size, color, or variation if needed, then click “Add to Cart” or “Buy Now.”' },
      { title: 'PAY FOR THE ITEM · 1ST PAYMENT', body: 'This is the item cost only (not shipping yet). Kakobuy then buys it from the seller for you.' },
      { title: 'WAIT FOR WAREHOUSE ARRIVAL', body: 'Once the seller ships it, it heads to Kakobuy’s warehouse in China. You’ll get photos on arrival — inspect quality and ask for measurements.' },
      { title: 'SHIP TO YOUR HOME · 2ND PAYMENT', body: 'When you’re happy, click “Ship Now.” Choose a shipping method (EMS, DHL, YunExpress), packaging options (remove boxes, combine parcels), and pay the international shipping fee.' },
      { title: 'TRACK YOUR PARCEL', body: 'You’ll get a tracking number — follow it on Kakobuy or 17track.net. Delivery takes about 1–3 weeks depending on the method.' },
      { title: 'RECEIVE YOUR PACKAGE', body: 'Once it arrives, check your items. If something’s wrong, contact support or leave feedback.' },
    ],
  },
  socials: { intro: 'Find me everywhere.', comingSoon: 'COMING SOON', footer: 'FashionSea — © 2026 ALL SIGNALS RESERVED' },
  offer: {
    christmas: {
      banner: `$${COUPON_VALUE}+ CHRISTMAS DISCOUNT`,
      tab: `$${COUPON_VALUE}+ Christmas Discount`,
      aria: `Open the $${COUPON_VALUE}+ Christmas discount`,
      signupSub: `Sign up with this link to unlock $${COUPON_VALUE}+ in Christmas coupons`,
      intro: `Sign up through the link below to get $${COUPON_VALUE}+ in Christmas coupons, then use these codes when you pay for shipping.`,
    },
    newyear: {
      banner: `$${COUPON_VALUE}+ NEW YEAR DISCOUNT`,
      tab: `$${COUPON_VALUE}+ New Year Discount`,
      aria: `Open the $${COUPON_VALUE}+ New Year discount`,
      signupSub: `Sign up with this link to unlock $${COUPON_VALUE}+ in New Year coupons`,
      intro: `Sign up through the link below to get $${COUPON_VALUE}+ in New Year coupons, then use these codes when you pay for shipping.`,
    },
    plain: {
      banner: `$${COUPON_VALUE}+ DISCOUNT`,
      tab: `$${COUPON_VALUE}+ Discount`,
      aria: `Open the $${COUPON_VALUE}+ discount`,
      signupSub: `Sign up with this link to unlock $${COUPON_VALUE}+ in coupons`,
      intro: `Sign up through the link below to get $${COUPON_VALUE}+ in coupons, then use these codes when you pay for shipping.`,
    },
  },
  offerSignup: 'Create your Kakobuy account',
  community: {
    fitTile: 'BUILD A FIT FROM THE FINDS',
    fitTileSub: 'Drag the pieces, see the total, then save the picture or turn your fits into a video.',
    fitCta: 'START BUILDING',
    fitHint: 'Tap a fit to open it and make it yours.',
    openFit: (name) => `Open the fit "${name}" in the Fit Builder`,
    icTile: 'VOTE FOR YOUR GRAILS',
    icTileSub: 'Enough votes and the seller makes the piece.',
    wishTile: 'WIN YOUR WISHLIST',
    wishTileSub: 'Post your fit and your wishlist in the Discord. 3 winners get up to €50 by PayPal. Ends Dec 31, 20:00 (Brussels).',
    icTitle: 'INTEREST CHECKS VOTE',
    icIntro: 'Before a seller makes a piece, they post an interest check. If enough people vote, it gets made. Your vote decides which grails come next.',
    join: 'Join the Fashion Sea Discord',
    joinSub: 'Free, takes a few seconds',
    steps: [
      { title: 'JOIN THE FASHION SEA DISCORD', body: 'Tap the button above. Every interest check we share is posted there.' },
      { title: 'OPEN #🗳️┃INTEREST-CHECKS', body: 'Each new check from the sellers lands in this channel as a card: photos, the seller, and when it was posted.' },
      { title: 'FIND YOUR GRAILS', body: 'Scroll the cards and pick the pieces you would actually buy.' },
      { title: 'VOTE', body: 'There are two ways to vote. Both count for the seller.' },
      { title: 'GET PINGED FOR NEW CHECKS', body: 'Tap “Get pinged for new checks” under any card so you never miss a vote.' },
    ],
    waysTitle: 'TWO WAYS TO VOTE',
    exampleLabel: 'What a card looks like',
    ways: [
      { tag: 'A', title: 'VOTE ON THE INTEREST CHECK', body: 'Tap “Vote” on the card. It opens the seller’s interest check: vote with the reaction or poll they ask for. If Discord says you can’t see it, join their server first (way B).' },
      { tag: 'B', title: 'JOIN THE SELLER’S SERVER', body: 'Tap “Join” on the card to enter the seller’s Discord. Open their interest-check channel and vote there. You’ll also see every check they post, not just the ones we share.' },
    ],
    tip: 'The more votes a piece gets, the sooner it gets made. Once it’s out, you’ll find it here on Fashion Sea.',
  },
  promo: {
    headline: '-20% Off Shipping',
    tapToCopy: 'tap to copy',
    copied: 'copied!',
    bodyBefore: 'Unlock ',
    highlight: `$${COUPON_VALUE}+ in exclusive coupons`,
    bodyAfter: ' — limited time only. Don’t miss the drop.',
    claim: 'Claim Coupons',
    noThanks: 'No thanks',
    dialogAria: 'Shipping discount offer',
    closeOffer: 'Close offer',
    copyAria: (code) => `Copy coupon code ${code}`,
  },
  notFound: {
    title: 'THIS FIND IS GONE',
    body: 'The item was removed or its link changed. Thousands of other finds are still up.',
    browseAll: 'BROWSE ALL ITEMS',
    latest: 'LATEST DROPS',
  },
  prefs: {
    language: 'LANGUAGE',
    currency: 'CURRENCY',
    aria: 'Language and currency',
    rate: (r, live) => `1 $ ≈ ${r} €${live ? ' · today’s ECB rate' : ''}`,
  },
  video: {
    title: 'WATCH THE GUIDE',
    note: 'Every step on Kakobuy in 84 seconds. No sound, captions on screen.',
  },
  codes: {
    title: 'SHIPPING CODES',
    how: 'On Kakobuy: Mine → Coupon → Exchange, type the code, then pick it in the Coupon row before you pay shipping.',
    fashionsea: '−20% shipping',
    seafinds: '−$15',
    tapToCopy: 'TAP TO COPY',
    copied: 'COPIED!',
    copyAria: (code) => `Copy the code ${code}`,
  },
  buyFit: {
    title: 'BUY THIS FIT',
    titleMany: (n) => `BUY THESE ${n} FITS`,
    fitN: (n) => `Fit ${n}`,
    unnamed: 'The full fit',
    pieces: (n) => `${n} ${n === 1 ? 'piece' : 'pieces'}`,
    noShipping: 'Shipping is not included.',
    gone: (n) => (n === 1 ? '1 piece is unavailable and not counted.' : `${n} pieces are unavailable and not counted.`),
    unavailable: 'Not available right now',
    instead: 'Similar pieces',
    change: 'CHANGE THIS FIT',
  },
  shared: {
    title: 'SHARED LIST',
    lead: (n) => `${formatCount('en', n)} ${n === 1 ? 'find' : 'finds'} shared with you.`,
    saveAll: 'SAVE ALL TO MY FAVOURITES',
    added: (n) => `Added ${formatCount('en', n)} to My Favourites.`,
    allThere: 'All of these are in your favourites.',
    openMine: 'OPEN MY FAVOURITES',
    unavailable: (n) => `${n} ${n === 1 ? 'item from this list is' : 'items from this list are'} no longer available.`,
    empty: 'NOTHING LEFT IN THIS LIST',
    shareList: 'SHARE MY LIST',
    shareTitle: (n) => `My Fashion Sea favourites (${n})`,
    limit: (n) => `The link holds your ${n} newest favourites.`,
  },
  trending: {
    intro: 'The finds people tapped BUY on the most in the last 7 days. Updated all day.',
    warming: 'Trending fills up as people tap BUY. Meanwhile, here are the newest drops.',
    hot: 'TRENDING',
    taps: (n) => `${formatCount('en', n)} ${n === 1 ? 'tap' : 'taps'} this week`,
  },
  pageNotFound: {
    title: 'PAGE NOT FOUND',
    body: 'There is nothing at this address. The link may be mistyped or out of date.',
  },
  week: {
    title: (n) => `WEEK ${n}`,
    lead: (count, range) => `${formatCount('en', count)} new ${count === 1 ? 'find' : 'finds'} added ${range}.`,
    top: 'MOST WANTED THIS WEEK',
    all: 'EVERY DROP THIS WEEK',
    prev: 'PREVIOUS WEEK',
    next: 'NEXT WEEK',
    empty: 'NO DROPS THIS WEEK YET',
    latestLink: 'WEEKLY DROPS',
  },
  gate: {
    kicker: 'BEFORE YOU BUY',
    title: 'TWO STEPS TO GET THIS ITEM',
    body: `First make a free Kakobuy account with our link: new accounts get $${COUPON_VALUE}+ in coupons. Then come back here and we’ll open your item.`,
    newHere: 'I’M NEW · CREATE MY ACCOUNT',
    newHereSub: `+ $${COUPON_VALUE}+ in coupons, then come back here`,
    haveAccount: 'I ALREADY HAVE AN ACCOUNT',
    howItWorks: 'HOW IT WORKS (VIDEO)',
    kickerDone: 'NEXT STEP',
    titleDone: (item) => `ACCOUNT MADE? OPEN YOUR ${item}`,
    bodyDone: 'Once you’ve signed up in the other tab, open the item: it’ll be waiting for you on Kakobuy.',
    yesOpen: (item) => `YES, OPEN MY ${item}`,
    notYet: 'NOT YET, FINISH SIGNUP',
    savedTitle: 'YOUR ITEM IS STILL SAVED',
    finishSignup: 'FINISH SIGNUP',
    signedUp: 'I’VE SIGNED UP, OPEN IT',
  },
  whatsNew: {
    button: 'WHAT’S NEW',
    kickerNew: 'WELCOME',
    titleNew: 'HOW FASHION SEA WORKS',
    leadNew: 'Thousands of finds with direct Kakobuy links. Here’s the quick tour.',
    kickerBack: 'UPDATE',
    titleBack: 'WHAT’S NEW',
    leadBack: 'Fashion Sea got a big upgrade. Here’s everything that changed.',
    gotIt: 'GOT IT',
    open: 'OPEN',
    cards: {
      wishlist: { title: 'WIN YOUR WISHLIST', body: 'Post your fit and your wishlist in the Discord. 3 winners get up to €50 by PayPal. Ends Dec 31, 20:00 (Brussels).' },
      sellers: { title: 'SELLER PAGES', body: 'Every seller now has a picture and a page with all their finds.' },
      shipping: { title: 'SHIPPING ESTIMATE', body: 'Tap what you’re ordering, pick your country and see what the parcel will cost.' },
      sort: { title: 'SORT BY PRICE', body: 'Lowest or highest first, or only the price range you want.' },
      faq: { title: 'QUESTIONS AND ANSWERS', body: 'Ordering, shipping and returns, answered in one place.' },
      find: { title: 'FIND A PIECE', body: 'Latest Drops shows the week’s new finds. All Items has everything, with search and filters.' },
      favs: { title: 'SAVE WHAT YOU LIKE', body: 'Tap the ♥ on any item to keep it in My Favourites. No account, no sign-up.' },
      shareFavs: { title: 'SHARE YOUR FAVOURITES', body: 'Send your whole list in one link. Friends can save it to theirs in one tap.' },
      buy: { title: 'BUY IT WITH KAKOBUY', body: 'Tap BUY and the item opens on Kakobuy. First time? How to Buy walks you through it.' },
      video: { title: 'HOW TO BUY, IN VIDEO', body: 'A short video of every step on Kakobuy, from the item page to the shipping coupon.' },
      codes: { title: 'SHIPPING CODES', body: 'Fashionsea = −20% on shipping, seafinds = −$15. Use them when you ship your parcel.' },
      prefs: { title: 'YOUR LANGUAGE, YOUR CURRENCY', body: 'English, Français, Русский or Polski, and prices in $ or €. Tap the EN · $ button to switch.' },
      search: { title: 'SMARTER SEARCH', body: 'Typos are fine and shortcuts work (cdg, lv, af1). On phones, tap FILTERS for categories and brands.' },
      items: { title: 'A PAGE FOR EVERY FIND', body: 'Every item has its own link with a photo preview. Share it on WhatsApp, Discord, Instagram and more.' },
      links: { title: 'LINKS CHECKED EVERY WEEK', body: 'Every Kakobuy link gets checked each week, so dead ones are cleaned out fast.' },
      trending: { title: 'WHAT’S TRENDING', body: 'See the finds people tap BUY on the most this week, updated all day.' },
      weekly: { title: 'WEEKLY DROPS', body: 'Every week’s new finds on one page, also posted in the Discord every Sunday.' },
      fit: { title: 'FIT BUILDER', body: 'Build outfits from the finds, save them as a picture or a video, and share a link to your fit.' },
    },
  },
  categories: {},
}

const fr: Messages = {
  section: {
    drops: 'NOUVEAUTÉS',
    trending: 'TENDANCES',
    archive: 'CATALOGUE',
    sellers: 'VENDEURS',
    manifesto: 'COMMENT ACHETER',
    socials: 'RÉSEAUX',
    community: 'COMMUNAUTÉ',
    favourites: 'MES FAVORIS',
  },
  tab: {
    drops: 'Nouveautés',
    trending: 'Tendances',
    archive: 'Catalogue',
    sellers: 'Vendeurs',
    manifesto: 'Comment acheter',
    socials: 'Réseaux',
    community: 'Communauté',
    favourites: 'Mes favoris',
  },
  menu: {
    newBadge: (n) => `${n} ${n > 1 ? 'NOUVEAUX' : 'NOUVEAU'}`,
    ariaNew: (label, n) => `${label}, ${n} ${n > 1 ? 'nouveautés' : 'nouveauté'} cette semaine`,
    ariaSaved: (label, n) => `${label}, ${n} ${n > 1 ? 'enregistrés' : 'enregistré'}`,
    mainMenu: 'Menu principal',
    slideshowAria: 'Ouvrir le catalogue',
    more: 'Autres liens',
    hubEvent: 'Gagne ta wishlist avant le 31 déc.',
    hubVote: 'Vote pour tes grails',
    live: 'CADEAUX À GAGNER',
    eventAria: 'L’événement cadeaux de Noël est en cours',
    savedCount: (n) => `${n} ${n > 1 ? 'enregistrés' : 'enregistré'}`,
    savedNone: 'Touche un cœur',
    newHere: 'Nouveau ici ?',
    newHereLead: 'On trouve les pièces. Tu les achètes sur Kakobuy.',
    steps: [
      { title: 'TROUVE UNE PIÈCE', body: 'Les nouveautés de la semaine' },
      { title: 'ACHÈTE SUR KAKOBUY', body: 'Une courte vidéo, étape par étape' },
      { title: 'FAIS-TOI LIVRER', body: 'Le prix pour ton pays' },
    ],
    shipping: 'LIVRAISON',
    shippingSub: 'Estimer le prix',
    whatsNew: 'Quoi de neuf',
    quickMenu: 'Menu rapide',
    barMenu: 'Menu',
    barCommunity: 'Communauté',
    barSaved: 'Favoris',
    barShipping: 'Livraison',
  },
  common: {
    menu: 'MENU',
    scroll: 'FAIS DÉFILER',
    back: 'RETOUR',
    all: 'TOUS',
    category: 'CATÉGORIE',
    brand: 'MARQUE',
    style: 'STYLE',
    seller: 'VENDEUR',
    loading: 'CHARGEMENT',
    loadingSr: 'du catalogue',
    close: 'Fermer',
    share: 'PARTAGER',
    copied: 'COPIÉ',
    copyLink: 'COPIER LE LIEN',
    buy: 'ACHETER',
    items: (n) => `${formatCount('fr', n)} ${n > 1 ? 'ARTICLES' : 'ARTICLE'}`,
    newCount: (n) => `${formatCount('fr', n)} ${n > 1 ? 'NOUVEAUX' : 'NOUVEAU'}`,
    searchPlaceholder: 'Rechercher un article…',
    searchAria: 'Rechercher un article',
    clearSearch: 'Effacer la recherche',
    noItemsFound: 'AUCUN ARTICLE TROUVÉ',
    emptyDrawer: 'RIEN ICI POUR L’INSTANT',
  },
  drops: { intro: 'Tout ce qui est arrivé ces sept derniers jours. Mis à jour chaque jour !' },
  archive: {
    intro: (n) => `Tout le catalogue : ${formatCount('fr', n)} trouvailles, et de nouvelles chaque jour.`,
    brandIntro: (brand, n, categories) =>
      `${formatCount('fr', n)} ${n > 1 ? 'trouvailles' : 'trouvaille'} ${brand} avec liens Kakobuy directs${categories ? `, surtout : ${categories}` : ''}. De nouvelles pièces chaque jour.`,
  },
  sellers: {
    intro: 'Tous les vendeurs au même endroit, chacun vérifié avant d’apparaître ici.',
    more: 'AUTRES VENDEURS',
    pageIntro: (seller, n, categories) =>
      `${formatCount('fr', n)} ${n === 1 ? 'article' : 'articles'} de ${seller} avec liens Kakobuy directs${categories ? `, surtout ${categories}` : ''}. Les plus récents d’abord.`,
  },
  grid: {
    shuffle: 'MÉLANGER',
    shuffleAria: 'Mélanger les articles',
    reported: 'MERCI, C’EST SIGNALÉ !',
    loadMore: 'VOIR PLUS',
    viewAria: (t) => `Voir ${t}`,
    reportAria: (t) => `Signaler ${t}`,
    reportTitle: 'Signaler cet article',
    buyAria: (t) => `Acheter ${t}`,
    reportItem: 'SIGNALER L’ARTICLE',
    deadLink: 'LIEN MORT',
    outOfStock: 'RUPTURE DE STOCK',
    submit: 'ENVOYER',
    sending: 'ENVOI…',
    reportDialog: 'Signaler un article',
  },
  fav: {
    save: 'AJOUTER',
    saved: 'AJOUTÉ',
    addAria: (t) => `Ajouter ${t} à mes favoris`,
    removeAria: (t) => `Retirer ${t} de mes favoris`,
    saveTip: 'Ajouter à mes favoris',
    savedTip: 'Dans mes favoris',
    linkAria: (n) => `Mes favoris (${n})`,
  },
  favPage: {
    savedCount: (n) =>
      `${formatCount('fr', n)} ${n > 1 ? 'trouvailles enregistrées' : 'trouvaille enregistrée'}.`,
    emptyLine: 'Tes trouvailles enregistrées apparaissent ici.',
    totalPrefix: 'Total d’environ',
    beforeShipping: 'hors livraison',
    withoutPrice: (n) => `(${n} sans prix)`,
    howItWorks: 'COMMENT ÇA MARCHE',
    clearAll: 'TOUT EFFACER',
    tapAgain: 'APPUIE ENCORE POUR EFFACER',
    unavailable: (n) =>
      n > 1
        ? `${n} articles enregistrés ne sont plus disponibles.`
        : `${n} article enregistré n’est plus disponible.`,
    remove: 'RETIRER',
    loadingFavs: 'CHARGEMENT DE TES FAVORIS…',
    noFavs: 'PAS ENCORE DE FAVORIS',
  },
  intro: {
    kicker: 'COMMENT ÇA MARCHE',
    title: 'MES FAVORIS',
    lead: 'Garde les trouvailles qui te plaisent et retrouve-les quand tu veux.',
    step1: 'Appuie sur le {heart} d’un article dans {drops} ou {all}.',
    step2: 'Il arrive ici aussitôt. Pas de compte, pas d’inscription.',
    step3: 'Appuie sur {buy} quand tu es prêt, ou touche à nouveau le cœur pour le retirer.',
    note: 'Tes favoris sont enregistrés dans ce navigateur, sur cet appareil. Effacer les données du navigateur les supprime.',
    gotIt: 'COMPRIS',
    browse: 'VOIR LES NOUVEAUTÉS',
  },
  filters: {
    title: 'FILTRES',
    clearAll: 'TOUT EFFACER',
    show: (n) => `VOIR ${formatCount('fr', n)} ${n > 1 ? 'ARTICLES' : 'ARTICLE'}`,
    close: 'Fermer les filtres',
    remove: (label, value) => `Retirer le filtre ${label.toLowerCase()} ${value}`,
    findBrand: 'Chercher une marque…',
    findSeller: 'Chercher un vendeur…',
    noMatch: (q) => `Aucun résultat pour « ${q} ».`,
  },
  tools: {
    shippingCard: 'Combien coûtera la livraison ?',
    faqCard: 'Questions et réponses',
    estimate: 'ESTIMER LA LIVRAISON',
  },
  sort: {
    sort: 'TRI',
    price: 'PRIX',
    mixed: 'MÉLANGÉ',
    hottest: 'LES PLUS DEMANDÉS',
    newest: 'NOUVEAUTÉS',
    low: 'PRIX CROISSANT',
    high: 'PRIX DÉCROISSANT',
    anyPrice: 'TOUS',
    under: (x) => `MOINS DE ${x}`,
    searchAll: (q) => `CHERCHER « ${q} » DANS TOUS LES ARTICLES`,
  },
  item: {
    seller: 'VENDEUR',
    added: (d) => `AJOUTÉ LE ${d}`,
    buyOn: 'ACHETER SUR KAKOBUY',
    note: 'Prix de l’annonce du vendeur, converti par Kakobuy. La livraison se paie à part, une fois ton colis arrivé à l’entrepôt.',
    eurNote: 'Les prix en € sont une estimation au taux de change du jour.',
    howToBuy: 'Comment acheter',
    more: 'DANS LE MÊME STYLE',
    shareText: (title, price) => `${title}${price ? ` · ${price}` : ''} sur Fashion Sea`,
  },
  manifesto: {
    intro: 'Huit étapes, de l’inscription jusqu’à ta porte. Suis-les dans l’ordre, en commençant par le lien d’inscription pour que tes coupons s’activent.',
    cta: 'Crée ton compte',
    ctaSub: `+ débloque plus de ${COUPON_VALUE} $ de coupons offerts`,
    steps: [
      { title: 'CRÉE UN COMPTE', body: 'Inscris-toi sur Kakobuy avec le lien ci-dessous. Important : utilise bien ce lien pour que tes coupons s’appliquent.' },
      { title: 'TROUVE TON ARTICLE', body: 'Cherche directement sur le site la pièce que tu veux.' },
      { title: 'AJOUTE AU PANIER', body: 'Choisis la taille, la couleur ou la variante si besoin, puis clique sur « Add to Cart » ou « Buy Now ».' },
      { title: 'PAIE L’ARTICLE · 1ER PAIEMENT', body: 'Tu paies seulement le prix de l’article (pas encore la livraison). Kakobuy l’achète ensuite au vendeur pour toi.' },
      { title: 'ATTENDS L’ARRIVÉE À L’ENTREPÔT', body: 'Une fois expédié par le vendeur, il part à l’entrepôt de Kakobuy en Chine. Tu reçois des photos à l’arrivée : vérifie la qualité et demande les mesures.' },
      { title: 'FAIS-TOI LIVRER · 2E PAIEMENT', body: 'Quand tout te va, clique sur « Ship Now ». Choisis un mode de livraison (EMS, DHL, YunExpress), les options d’emballage (retirer les boîtes, regrouper les colis) et paie les frais de port internationaux.' },
      { title: 'SUIS TON COLIS', body: 'Tu reçois un numéro de suivi : suis-le sur Kakobuy ou sur 17track.net. Compte environ 1 à 3 semaines selon le mode de livraison.' },
      { title: 'RÉCEPTIONNE TON COLIS', body: 'À l’arrivée, vérifie tes articles. En cas de problème, contacte le support ou laisse un avis.' },
    ],
  },
  socials: { intro: 'Retrouve-moi partout.', comingSoon: 'BIENTÔT', footer: 'FashionSea — © 2026 TOUS SIGNAUX RÉSERVÉS' },
  offer: {
    christmas: {
      banner: `NOËL : PLUS DE ${COUPON_VALUE} $ DE RÉDUCTIONS`,
      tab: `Noël : plus de ${COUPON_VALUE} $ de réductions`,
      aria: 'Ouvrir les réductions de Noël',
      signupSub: `Inscris-toi avec ce lien pour débloquer plus de ${COUPON_VALUE} $ de coupons de Noël`,
      intro: `Inscris-toi avec le lien ci-dessous pour recevoir plus de ${COUPON_VALUE} $ de coupons de Noël, puis utilise ces codes au moment de payer la livraison.`,
    },
    newyear: {
      banner: `NOUVEL AN : PLUS DE ${COUPON_VALUE} $ DE RÉDUCTIONS`,
      tab: `Nouvel An : plus de ${COUPON_VALUE} $ de réductions`,
      aria: 'Ouvrir les réductions du Nouvel An',
      signupSub: `Inscris-toi avec ce lien pour débloquer plus de ${COUPON_VALUE} $ de coupons du Nouvel An`,
      intro: `Inscris-toi avec le lien ci-dessous pour recevoir plus de ${COUPON_VALUE} $ de coupons du Nouvel An, puis utilise ces codes au moment de payer la livraison.`,
    },
    plain: {
      banner: `PLUS DE ${COUPON_VALUE} $ DE RÉDUCTIONS`,
      tab: `Plus de ${COUPON_VALUE} $ de réductions`,
      aria: 'Ouvrir les réductions',
      signupSub: `Inscris-toi avec ce lien pour débloquer plus de ${COUPON_VALUE} $ de coupons`,
      intro: `Inscris-toi avec le lien ci-dessous pour recevoir plus de ${COUPON_VALUE} $ de coupons, puis utilise ces codes au moment de payer la livraison.`,
    },
  },
  offerSignup: 'Crée ton compte Kakobuy',
  community: {
    fitTile: 'COMPOSE TA TENUE AVEC LES FINDS',
    fitTileSub: 'Déplace les pièces, vois le total, puis enregistre l’image ou fais une vidéo de tes tenues.',
    fitCta: 'COMMENCER',
    fitHint: 'Touche une tenue pour l’ouvrir et la modifier.',
    openFit: (name) => `Ouvrir la tenue « ${name} » dans le Fit Builder`,
    icTile: 'VOTE POUR TES GRAILS',
    icTileSub: 'Avec assez de votes, le vendeur produit la pièce.',
    wishTile: 'GAGNE TA WISHLIST',
    wishTileSub: 'Poste ta tenue et ta wishlist sur le Discord. 3 gagnants reçoivent jusqu’à 50 € par PayPal. Fin le 31 décembre à 20 h (Bruxelles).',
    icTitle: 'VOTES INTEREST CHECKS',
    icIntro: 'Avant de produire une pièce, un vendeur publie un interest check. S’il y a assez de votes, elle est produite. Ton vote décide des prochains grails.',
    join: 'Rejoindre le Discord Fashion Sea',
    joinSub: 'Gratuit, en quelques secondes',
    steps: [
      { title: 'REJOINS LE DISCORD FASHION SEA', body: 'Appuie sur le bouton ci-dessus. Tous les interest checks qu’on partage y sont publiés.' },
      { title: 'OUVRE #🗳️┃INTEREST-CHECKS', body: 'Chaque nouveau check des vendeurs arrive dans ce salon sous forme de carte : photos, vendeur et date de publication.' },
      { title: 'TROUVE TES GRAILS', body: 'Fais défiler les cartes et choisis les pièces que tu achèterais vraiment.' },
      { title: 'VOTE', body: 'Il y a deux façons de voter. Les deux comptent pour le vendeur.' },
      { title: 'SOIS NOTIFIÉ DES NOUVEAUX CHECKS', body: 'Appuie sur « Get pinged for new checks » sous une carte pour ne rater aucun vote.' },
    ],
    waysTitle: 'DEUX FAÇONS DE VOTER',
    exampleLabel: 'À quoi ressemble une carte',
    ways: [
      { tag: 'A', title: 'VOTE SUR L’INTEREST CHECK', body: 'Appuie sur « Vote » sur la carte. Ça ouvre l’interest check du vendeur : vote avec la réaction ou le sondage demandé. Si Discord dit que tu n’y as pas accès, rejoins d’abord son serveur (façon B).' },
      { tag: 'B', title: 'REJOINS LE SERVEUR DU VENDEUR', body: 'Appuie sur « Join » sur la carte pour entrer dans le Discord du vendeur. Ouvre son salon d’interest checks et vote là-bas. Tu verras aussi tous ses checks, pas seulement ceux qu’on partage.' },
    ],
    tip: 'Plus une pièce a de votes, plus vite elle est produite. Une fois sortie, tu la retrouveras ici sur Fashion Sea.',
  },
  promo: {
    headline: '-20 % sur la livraison',
    tapToCopy: 'touche pour copier',
    copied: 'copié !',
    bodyBefore: 'Débloque ',
    highlight: `plus de ${COUPON_VALUE} $ de coupons exclusifs`,
    bodyAfter: ', pour une durée limitée. Ne rate pas le drop.',
    claim: 'Récupérer les coupons',
    noThanks: 'Non merci',
    dialogAria: 'Offre de réduction sur la livraison',
    closeOffer: 'Fermer l’offre',
    copyAria: (code) => `Copier le code ${code}`,
  },
  notFound: {
    title: 'CETTE TROUVAILLE A DISPARU',
    body: 'L’article a été retiré ou son lien a changé. Des milliers d’autres trouvailles t’attendent.',
    browseAll: 'VOIR TOUT LE CATALOGUE',
    latest: 'NOUVEAUTÉS',
  },
  prefs: {
    language: 'LANGUE',
    currency: 'DEVISE',
    aria: 'Langue et devise',
    rate: (r, live) => `1 $ ≈ ${r} €${live ? ' · taux BCE du jour' : ''}`,
  },
  video: {
    title: 'REGARDE LE GUIDE',
    note: 'Toutes les étapes sur Kakobuy en 84 secondes. Sans son, sous-titres à l’écran (en anglais).',
  },
  codes: {
    title: 'CODES LIVRAISON',
    how: 'Sur Kakobuy : Mine → Coupon → Exchange, tape le code, puis choisis-le dans la ligne Coupon avant de payer la livraison.',
    fashionsea: '−20 % sur la livraison',
    seafinds: '−15 $',
    tapToCopy: 'TOUCHE POUR COPIER',
    copied: 'COPIÉ !',
    copyAria: (code) => `Copier le code ${code}`,
  },
  buyFit: {
    title: 'ACHÈTE CE FIT',
    titleMany: (n) => `ACHÈTE CES ${n} FITS`,
    fitN: (n) => `Fit ${n}`,
    unnamed: 'Le fit complet',
    pieces: (n) => `${n} ${n < 2 ? 'pièce' : 'pièces'}`,
    noShipping: 'Livraison non comprise.',
    gone: (n) => (n === 1 ? '1 pièce est indisponible et n’est pas comptée.' : `${n} pièces sont indisponibles et ne sont pas comptées.`),
    unavailable: 'Indisponible pour le moment',
    instead: 'Pièces similaires',
    change: 'MODIFIER CE FIT',
  },
  shared: {
    title: 'LISTE PARTAGÉE',
    lead: (n) => `${formatCount('fr', n)} ${n > 1 ? 'trouvailles partagées' : 'trouvaille partagée'} avec toi.`,
    saveAll: 'TOUT AJOUTER À MES FAVORIS',
    added: (n) => `${formatCount('fr', n)} ${n > 1 ? 'ajoutés' : 'ajouté'} à tes favoris.`,
    allThere: 'Tout est déjà dans tes favoris.',
    openMine: 'OUVRIR MES FAVORIS',
    unavailable: (n) => `${n} ${n > 1 ? 'articles de cette liste ne sont plus disponibles' : 'article de cette liste n’est plus disponible'}.`,
    empty: 'PLUS RIEN DANS CETTE LISTE',
    shareList: 'PARTAGER MA LISTE',
    shareTitle: (n) => `Mes favoris Fashion Sea (${n})`,
    limit: (n) => `Le lien contient tes ${n} favoris les plus récents.`,
  },
  trending: {
    intro: 'Les trouvailles les plus achetées ces 7 derniers jours (clics sur ACHETER). Mis à jour toute la journée.',
    warming: 'Les tendances se remplissent quand les gens touchent ACHETER. En attendant, voici les dernières nouveautés.',
    hot: 'TENDANCE',
    taps: (n) => `${formatCount('fr', n)} ${n > 1 ? 'clics' : 'clic'} cette semaine`,
  },
  pageNotFound: {
    title: 'PAGE INTROUVABLE',
    body: 'Il n’y a rien à cette adresse. Le lien est peut-être mal écrit ou périmé.',
  },
  week: {
    title: (n) => `SEMAINE ${n}`,
    lead: (count, range) => `${formatCount('fr', count)} ${count > 1 ? 'nouvelles trouvailles ajoutées' : 'nouvelle trouvaille ajoutée'} ${range}.`,
    top: 'LES PLUS CONVOITÉS DE LA SEMAINE',
    all: 'TOUTES LES NOUVEAUTÉS DE LA SEMAINE',
    prev: 'SEMAINE PRÉCÉDENTE',
    next: 'SEMAINE SUIVANTE',
    empty: 'PAS ENCORE DE NOUVEAUTÉS CETTE SEMAINE',
    latestLink: 'NOUVEAUTÉS DE LA SEMAINE',
  },
  gate: {
    kicker: 'AVANT D’ACHETER',
    title: 'DEUX ÉTAPES POUR AVOIR CET ARTICLE',
    body: `Crée d’abord un compte Kakobuy gratuit avec notre lien : les nouveaux comptes reçoivent plus de ${COUPON_VALUE} $ de coupons. Reviens ensuite ici et on ouvrira ton article.`,
    newHere: 'JE SUIS NOUVEAU · CRÉER MON COMPTE',
    newHereSub: `+ ${COUPON_VALUE} $ de coupons, puis reviens ici`,
    haveAccount: 'J’AI DÉJÀ UN COMPTE',
    howItWorks: 'COMMENT ÇA MARCHE (VIDÉO)',
    kickerDone: 'ÉTAPE SUIVANTE',
    titleDone: (item) => `COMPTE CRÉÉ ? OUVRE TON ARTICLE : ${item}`,
    bodyDone: 'Une fois inscrit dans l’autre onglet, ouvre l’article : il t’attend sur Kakobuy.',
    yesOpen: () => 'OUI, OUVRIR MON ARTICLE',
    notYet: 'PAS ENCORE, FINIR L’INSCRIPTION',
    savedTitle: 'TON ARTICLE EST TOUJOURS LÀ',
    finishSignup: 'FINIR L’INSCRIPTION',
    signedUp: 'JE SUIS INSCRIT, OUVRIR L’ARTICLE',
  },
  whatsNew: {
    button: 'NOUVEAUTÉS DU SITE',
    kickerNew: 'BIENVENUE',
    titleNew: 'COMMENT MARCHE FASHION SEA',
    leadNew: 'Des milliers de trouvailles avec des liens Kakobuy directs. Voici la visite rapide.',
    kickerBack: 'MISE À JOUR',
    titleBack: 'QUOI DE NEUF',
    leadBack: 'Fashion Sea a reçu une grosse mise à jour. Voici tout ce qui change.',
    gotIt: 'COMPRIS',
    open: 'OUVRIR',
    cards: {
      wishlist: { title: 'GAGNE TA WISHLIST', body: 'Poste ta tenue et ta wishlist sur le Discord. 3 gagnants reçoivent jusqu’à 50 € par PayPal. Fin le 31 décembre à 20 h (Bruxelles).' },
      sellers: { title: 'UNE PAGE PAR VENDEUR', body: 'Chaque vendeur a maintenant une photo et une page avec tous ses articles.' },
      shipping: { title: 'ESTIMER LA LIVRAISON', body: 'Touche ce que tu commandes, choisis ton pays et vois combien coûtera le colis.' },
      sort: { title: 'TRI PAR PRIX', body: 'Du moins cher au plus cher, l’inverse, ou seulement la gamme de prix que tu veux.' },
      faq: { title: 'QUESTIONS ET RÉPONSES', body: 'Commande, livraison et retours, tout au même endroit.' },
      find: { title: 'TROUVE UNE PIÈCE', body: 'Nouveautés montre les trouvailles de la semaine. Le Catalogue contient tout, avec recherche et filtres.' },
      favs: { title: 'GARDE CE QUI TE PLAÎT', body: 'Touche le ♥ sur n’importe quel article pour le garder dans Mes favoris. Sans compte, sans inscription.' },
      shareFavs: { title: 'PARTAGE TES FAVORIS', body: 'Envoie toute ta liste en un seul lien. Tes potes peuvent l’ajouter à leurs favoris en un geste.' },
      buy: { title: 'ACHÈTE AVEC KAKOBUY', body: 'Touche ACHETER et l’article s’ouvre sur Kakobuy. Première fois ? Comment acheter t’explique tout.' },
      video: { title: 'COMMENT ACHETER, EN VIDÉO', body: 'Une courte vidéo de chaque étape sur Kakobuy, de la page de l’article au coupon de livraison.' },
      codes: { title: 'CODES LIVRAISON', body: 'Fashionsea = −20 % sur la livraison, seafinds = −15 $. Utilise-les quand tu envoies ton colis.' },
      prefs: { title: 'TA LANGUE, TA DEVISE', body: 'English, Français, Русский ou Polski, et les prix en $ ou en €. Touche le bouton FR · € pour changer.' },
      search: { title: 'UNE RECHERCHE PLUS MALINE', body: 'Les fautes de frappe passent et les raccourcis marchent (cdg, lv, af1). Sur téléphone, touche FILTRES pour les catégories et les marques.' },
      items: { title: 'UNE PAGE PAR TROUVAILLE', body: 'Chaque article a son propre lien avec un aperçu photo. Partage-le sur WhatsApp, Discord, Instagram et ailleurs.' },
      links: { title: 'LIENS VÉRIFIÉS CHAQUE SEMAINE', body: 'Chaque lien Kakobuy est vérifié toutes les semaines, pour enlever vite ceux qui sont morts.' },
      trending: { title: 'LES TENDANCES', body: 'Vois les trouvailles les plus achetées de la semaine, mises à jour toute la journée.' },
      weekly: { title: 'NOUVEAUTÉS DE LA SEMAINE', body: 'Toutes les trouvailles de la semaine sur une seule page, aussi postées sur le Discord chaque dimanche.' },
      fit: { title: 'FIT BUILDER', body: 'Compose des tenues avec les finds, enregistre-les en image ou en vidéo et partage un lien vers ta tenue.' },
    },
  },
  categories: {
    PANTS: 'PANTALONS',
    SWEATPANTS: 'JOGGINGS',
    SHORTS: 'SHORTS',
    HOODIES: 'HOODIES',
    'ZIP-UPS': 'ZIPPÉS',
    JACKETS: 'VESTES',
    COATS: 'MANTEAUX',
    SWEATS: 'SWEATS',
    SWEATERS: 'PULLS',
    'T-SHIRTS': 'T-SHIRTS',
    LONGSLEEVES: 'MANCHES LONGUES',
    TANKTOPS: 'DÉBARDEURS',
    SHIRTS: 'CHEMISES',
    JERSEYS: 'MAILLOTS',
    SETS: 'ENSEMBLES',
    SHOES: 'CHAUSSURES',
    BOOTS: 'BOTTES',
    SLIDES: 'CLAQUETTES',
    MERCH: 'MERCH',
    ACCESSORIES: 'ACCESSOIRES',
    CAPS: 'CASQUETTES',
    HATS: 'BONNETS',
    SCARVES: 'ÉCHARPES',
    GLOVES: 'GANTS',
    BELTS: 'CEINTURES',
    BAGS: 'SACS',
    BACKPACKS: 'SACS À DOS',
    JEWELLERY: 'BIJOUX',
    TECH: 'TECH',
    FIGURES: 'FIGURINES',
    'ROOM DECOR': 'DÉCO',
    BOXERS: 'BOXERS',
    PLUSHIES: 'PELUCHES',
  },
}

const ruForms = (one: string, few: string, many: string): Forms => ({ one, few, many, other: few })

const ru: Messages = {
  section: {
    drops: 'НОВИНКИ',
    trending: 'В ТРЕНДЕ',
    archive: 'КАТАЛОГ',
    sellers: 'ПРОДАВЦЫ',
    manifesto: 'КАК КУПИТЬ',
    socials: 'СОЦСЕТИ',
    community: 'СООБЩЕСТВО',
    favourites: 'ИЗБРАННОЕ',
  },
  tab: {
    drops: 'Новинки',
    trending: 'В тренде',
    archive: 'Каталог',
    sellers: 'Продавцы',
    manifesto: 'Как купить',
    socials: 'Соцсети',
    community: 'Сообщество',
    favourites: 'Избранное',
  },
  menu: {
    newBadge: (n) => `${n} ${plural('ru', n, ruForms('НОВЫЙ', 'НОВЫХ', 'НОВЫХ'))}`,
    ariaNew: (label, n) => `${label}: новинок за неделю — ${n}`,
    ariaSaved: (label, n) => `${label}: сохранено — ${n}`,
    mainMenu: 'Главное меню',
    slideshowAria: 'Открыть каталог',
    more: 'Другие ссылки',
    hubEvent: 'Выиграй вишлист до 31 декабря',
    hubVote: 'Голосуй за свои грейлы',
    live: 'РОЗЫГРЫШ ПОДАРКОВ',
    eventAria: 'Идёт рождественский розыгрыш подарков',
    savedCount: (n) => `Сохранено: ${n}`,
    savedNone: 'Нажми на ♥',
    newHere: 'Впервые здесь?',
    newHereLead: 'Мы находим вещи. Ты покупаешь их на Kakobuy.',
    steps: [
      { title: 'НАЙДИ ВЕЩЬ', body: 'Новинки этой недели' },
      { title: 'КУПИ НА KAKOBUY', body: 'Короткое видео, шаг за шагом' },
      { title: 'ОФОРМИ ДОСТАВКУ', body: 'Узнай цену для своей страны' },
    ],
    shipping: 'ДОСТАВКА',
    shippingSub: 'Узнать цену',
    whatsNew: 'Что нового',
    quickMenu: 'Быстрое меню',
    barMenu: 'Меню',
    barCommunity: 'Сообщество',
    barSaved: 'Избранное',
    barShipping: 'Доставка',
  },
  common: {
    menu: 'МЕНЮ',
    scroll: 'ЛИСТАЙ ВНИЗ',
    back: 'НАЗАД',
    all: 'ВСЕ',
    category: 'КАТЕГОРИЯ',
    brand: 'БРЕНД',
    style: 'СТИЛЬ',
    seller: 'ПРОДАВЕЦ',
    loading: 'ЗАГРУЗКА',
    loadingSr: 'каталога',
    close: 'Закрыть',
    share: 'ПОДЕЛИТЬСЯ',
    copied: 'СКОПИРОВАНО',
    copyLink: 'КОПИРОВАТЬ ССЫЛКУ',
    buy: 'КУПИТЬ',
    items: (n) => `${formatCount('ru', n)} ${plural('ru', n, ruForms('ТОВАР', 'ТОВАРА', 'ТОВАРОВ'))}`,
    newCount: (n) => `${formatCount('ru', n)} ${plural('ru', n, ruForms('НОВЫЙ', 'НОВЫХ', 'НОВЫХ'))}`,
    searchPlaceholder: 'Поиск товаров…',
    searchAria: 'Поиск товаров',
    clearSearch: 'Очистить поиск',
    noItemsFound: 'НИЧЕГО НЕ НАЙДЕНО',
    emptyDrawer: 'ЗДЕСЬ ПОКА ПУСТО',
  },
  drops: { intro: 'Всё, что появилось за последние семь дней. Обновляется каждый день!' },
  archive: {
    intro: (n) =>
      `Весь каталог: ${formatCount('ru', n)} ${plural('ru', n, ruForms('находка', 'находки', 'находок'))}, и каждый день добавляются новые.`,
    brandIntro: (brand, n, categories) =>
      `${brand}: ${formatCount('ru', n)} ${plural('ru', n, ruForms('находка', 'находки', 'находок'))} с прямыми ссылками на Kakobuy${categories ? `, чаще всего ${categories}` : ''}. Новые вещи каждый день.`,
  },
  sellers: {
    intro: 'Все продавцы в одном месте — каждый проверен, прежде чем попасть в ленту.',
    more: 'ДРУГИЕ ПРОДАВЦЫ',
    pageIntro: (seller, n, categories) =>
      `${formatCount('ru', n)} ${plural('ru', n, ruForms('товар', 'товара', 'товаров'))} от ${seller} с прямыми ссылками на Kakobuy${categories ? `, в основном ${categories}` : ''}. Сначала новые.`,
  },
  grid: {
    shuffle: 'ПЕРЕМЕШАТЬ',
    shuffleAria: 'Перемешать товары',
    reported: 'СПАСИБО, ОТПРАВЛЕНО!',
    loadMore: 'ПОКАЗАТЬ ЕЩЁ',
    viewAria: (t) => `Открыть: ${t}`,
    reportAria: (t) => `Сообщить о проблеме: ${t}`,
    reportTitle: 'Сообщить о проблеме',
    buyAria: (t) => `Купить: ${t}`,
    reportItem: 'СООБЩИТЬ О ПРОБЛЕМЕ',
    deadLink: 'НЕРАБОЧАЯ ССЫЛКА',
    outOfStock: 'НЕТ В НАЛИЧИИ',
    submit: 'ОТПРАВИТЬ',
    sending: 'ОТПРАВКА…',
    reportDialog: 'Сообщить о товаре',
  },
  fav: {
    save: 'В ИЗБРАННОЕ',
    saved: 'В ИЗБРАННОМ',
    addAria: (t) => `Добавить в избранное: ${t}`,
    removeAria: (t) => `Убрать из избранного: ${t}`,
    saveTip: 'Добавить в избранное',
    savedTip: 'В избранном',
    linkAria: (n) => `Избранное (${n})`,
  },
  favPage: {
    savedCount: (n) =>
      `${formatCount('ru', n)} ${plural('ru', n, ruForms('сохранённая находка', 'сохранённые находки', 'сохранённых находок'))}.`,
    emptyLine: 'Здесь хранятся твои сохранённые находки.',
    totalPrefix: 'Итого примерно',
    beforeShipping: 'без учёта доставки',
    withoutPrice: (n) => `(без цены: ${n})`,
    howItWorks: 'КАК ЭТО РАБОТАЕТ',
    clearAll: 'ОЧИСТИТЬ ВСЁ',
    tapAgain: 'НАЖМИ ЕЩЁ РАЗ, ЧТОБЫ ОЧИСТИТЬ',
    unavailable: (n) => `Сохранённые товары, которых больше нет: ${n}.`,
    remove: 'УБРАТЬ',
    loadingFavs: 'ЗАГРУЖАЕМ ИЗБРАННОЕ…',
    noFavs: 'В ИЗБРАННОМ ПОКА ПУСТО',
  },
  intro: {
    kicker: 'КАК ЭТО РАБОТАЕТ',
    title: 'ИЗБРАННОЕ',
    lead: 'Сохраняй понравившиеся находки и возвращайся к ним в любой момент.',
    step1: 'Нажми {heart} на любом товаре в разделах {drops} или {all}.',
    step2: 'Он сразу появится здесь. Без аккаунта и регистрации.',
    step3: 'Жми {buy}, когда будешь готов, или нажми на сердечко ещё раз, чтобы убрать товар.',
    note: 'Избранное хранится в этом браузере на этом устройстве. Если очистить данные браузера, оно удалится.',
    gotIt: 'ПОНЯТНО',
    browse: 'СМОТРЕТЬ НОВИНКИ',
  },
  filters: {
    title: 'ФИЛЬТРЫ',
    clearAll: 'СБРОСИТЬ',
    show: (n) => `ПОКАЗАТЬ ${formatCount('ru', n)} ${plural('ru', n, ruForms('ТОВАР', 'ТОВАРА', 'ТОВАРОВ'))}`,
    close: 'Закрыть фильтры',
    remove: (label, value) => `Убрать фильтр «${label.toLowerCase()}»: ${value}`,
    findBrand: 'Найти бренд…',
    findSeller: 'Найти продавца…',
    noMatch: (q) => `Ничего не найдено по запросу «${q}».`,
  },
  tools: {
    shippingCard: 'Сколько будет стоить доставка?',
    faqCard: 'Вопросы и ответы',
    estimate: 'РАССЧИТАТЬ ДОСТАВКУ',
  },
  sort: {
    sort: 'СОРТИРОВКА',
    price: 'ЦЕНА',
    mixed: 'ВПЕРЕМЕШКУ',
    hottest: 'САМЫЕ ПОПУЛЯРНЫЕ',
    newest: 'СНАЧАЛА НОВЫЕ',
    low: 'СНАЧАЛА ДЕШЁВЫЕ',
    high: 'СНАЧАЛА ДОРОГИЕ',
    anyPrice: 'ЛЮБАЯ',
    under: (x) => `ДО ${x}`,
    searchAll: (q) => `ИСКАТЬ «${q}» ПО ВСЕМ ТОВАРАМ`,
  },
  item: {
    seller: 'ПРОДАВЕЦ',
    added: (d) => `ДОБАВЛЕНО ${d}`,
    buyOn: 'КУПИТЬ НА KAKOBUY',
    note: 'Цена продавца, пересчитанная Kakobuy. Доставка оплачивается отдельно, когда посылка придёт на склад.',
    eurNote: 'Цены в € — примерный пересчёт по сегодняшнему курсу.',
    howToBuy: 'Как купить',
    more: 'ПОХОЖИЕ ВЕЩИ',
    shareText: (title, price) => `${title}${price ? ` · ${price}` : ''} на Fashion Sea`,
  },
  manifesto: {
    intro: 'Восемь шагов от регистрации до посылки у двери. Делай всё по порядку и начни со ссылки на регистрацию, чтобы купоны закрепились за тобой.',
    cta: 'Создай аккаунт',
    ctaSub: `+ получи купоны на $${COUPON_VALUE}+`,
    steps: [
      { title: 'СОЗДАЙ АККАУНТ', body: 'Зарегистрируйся на Kakobuy по ссылке ниже. Важно: используй именно эту ссылку, чтобы купоны применились.' },
      { title: 'НАЙДИ ТОВАР', body: 'Найди нужную вещь прямо через поиск на сайте.' },
      { title: 'ДОБАВЬ В КОРЗИНУ', body: 'При необходимости выбери размер, цвет или вариант, затем нажми «Add to Cart» или «Buy Now».' },
      { title: 'ОПЛАТИ ТОВАР · 1-Й ПЛАТЁЖ', body: 'Это только стоимость товара (доставку пока не платишь). Затем Kakobuy выкупает его у продавца за тебя.' },
      { title: 'ЖДИ ПРИБЫТИЯ НА СКЛАД', body: 'Когда продавец отправит заказ, он поедет на склад Kakobuy в Китае. По прибытии ты получишь фото — проверь качество и попроси замеры.' },
      { title: 'ОТПРАВЬ ДОМОЙ · 2-Й ПЛАТЁЖ', body: 'Если всё устраивает, нажми «Ship Now». Выбери способ доставки (EMS, DHL, YunExpress), варианты упаковки (убрать коробки, объединить посылки) и оплати международную доставку.' },
      { title: 'ОТСЛЕЖИВАЙ ПОСЫЛКУ', body: 'Ты получишь трек-номер — отслеживай его на Kakobuy или 17track.net. Доставка занимает примерно 1–3 недели в зависимости от способа.' },
      { title: 'ПОЛУЧИ ПОСЫЛКУ', body: 'Когда посылка придёт, проверь вещи. Если что-то не так, напиши в поддержку или оставь отзыв.' },
    ],
  },
  socials: { intro: 'Ищи меня везде.', comingSoon: 'СКОРО', footer: 'FashionSea — © 2026 ВСЕ СИГНАЛЫ ЗАЩИЩЕНЫ' },
  offer: {
    christmas: {
      banner: `РОЖДЕСТВЕНСКИЕ СКИДКИ НА $${COUPON_VALUE}+`,
      tab: `Рождественские скидки на $${COUPON_VALUE}+`,
      aria: 'Открыть рождественские скидки',
      signupSub: `Регистрируйся по этой ссылке и получи рождественские купоны на $${COUPON_VALUE}+`,
      intro: `Зарегистрируйся по ссылке ниже, чтобы получить рождественские купоны на $${COUPON_VALUE}+, а при оплате доставки введи эти коды.`,
    },
    newyear: {
      banner: `НОВОГОДНИЕ СКИДКИ НА $${COUPON_VALUE}+`,
      tab: `Новогодние скидки на $${COUPON_VALUE}+`,
      aria: 'Открыть новогодние скидки',
      signupSub: `Регистрируйся по этой ссылке и получи новогодние купоны на $${COUPON_VALUE}+`,
      intro: `Зарегистрируйся по ссылке ниже, чтобы получить новогодние купоны на $${COUPON_VALUE}+, а при оплате доставки введи эти коды.`,
    },
    plain: {
      banner: `СКИДКИ НА $${COUPON_VALUE}+`,
      tab: `Скидки на $${COUPON_VALUE}+`,
      aria: 'Открыть скидки',
      signupSub: `Регистрируйся по этой ссылке и получи купоны на $${COUPON_VALUE}+`,
      intro: `Зарегистрируйся по ссылке ниже, чтобы получить купоны на $${COUPON_VALUE}+, а при оплате доставки введи эти коды.`,
    },
  },
  offerSignup: 'Создай аккаунт Kakobuy',
  community: {
    fitTile: 'СОБЕРИ ОБРАЗ ИЗ НАХОДОК',
    fitTileSub: 'Двигай вещи, смотри сумму, сохраняй картинку или делай видео из своих образов.',
    fitCta: 'НАЧАТЬ',
    fitHint: 'Нажми на образ, чтобы открыть его и изменить под себя.',
    openFit: (name) => `Открыть образ «${name}» в Fit Builder`,
    icTile: 'ГОЛОСУЙ ЗА СВОИ ГРЕЙЛЫ',
    icTileSub: 'Наберётся достаточно голосов — продавец сделает вещь.',
    wishTile: 'ВЫИГРАЙ СВОЙ ВИШЛИСТ',
    wishTileSub: 'Выложи свой образ и вишлист в Discord. 3 победителя получат до 50 € на PayPal. До 31 декабря, 20:00 (Брюссель).',
    icTitle: 'ГОЛОСОВАНИЕ ЗА INTEREST CHECKS',
    icIntro: 'Прежде чем сделать вещь, продавец публикует interest check. Если голосов достаточно, её делают. Твой голос решает, какие грейлы появятся следующими.',
    join: 'Вступить в Discord Fashion Sea',
    joinSub: 'Бесплатно, за пару секунд',
    steps: [
      { title: 'ВСТУПИ В DISCORD FASHION SEA', body: 'Нажми кнопку выше. Все interest checks, которыми мы делимся, публикуются там.' },
      { title: 'ОТКРОЙ #🗳️┃INTEREST-CHECKS', body: 'Каждый новый чек от продавцов появляется в этом канале карточкой: фото, продавец и время публикации.' },
      { title: 'НАЙДИ СВОИ ГРЕЙЛЫ', body: 'Пролистай карточки и выбери вещи, которые ты правда купил бы.' },
      { title: 'ГОЛОСУЙ', body: 'Есть два способа проголосовать. Оба засчитываются продавцу.' },
      { title: 'ПОЛУЧАЙ УВЕДОМЛЕНИЯ', body: 'Нажми «Get pinged for new checks» под любой карточкой, чтобы не пропустить голосование.' },
    ],
    waysTitle: 'ДВА СПОСОБА ПРОГОЛОСОВАТЬ',
    exampleLabel: 'Так выглядит карточка',
    ways: [
      { tag: 'A', title: 'ГОЛОСУЙ В INTEREST CHECK', body: 'Нажми «Vote» на карточке. Откроется interest check продавца: проголосуй реакцией или в опросе, как он просит. Если Discord пишет, что доступа нет, сначала вступи на его сервер (способ B).' },
      { tag: 'B', title: 'ВСТУПИ НА СЕРВЕР ПРОДАВЦА', body: 'Нажми «Join» на карточке, чтобы попасть в Discord продавца. Открой его канал с interest checks и голосуй там. Ты увидишь все его чеки, а не только те, что делимся мы.' },
    ],
    tip: 'Чем больше голосов у вещи, тем быстрее её сделают. Когда она выйдет, ты найдёшь её здесь, на Fashion Sea.',
  },
  promo: {
    headline: '−20% на доставку',
    tapToCopy: 'нажми, чтобы скопировать',
    copied: 'скопировано!',
    bodyBefore: 'Получи ',
    highlight: `эксклюзивные купоны на $${COUPON_VALUE}+`,
    bodyAfter: ' — только ограниченное время. Не пропусти дроп.',
    claim: 'Забрать купоны',
    noThanks: 'Нет, спасибо',
    dialogAria: 'Скидка на доставку',
    closeOffer: 'Закрыть предложение',
    copyAria: (code) => `Скопировать промокод ${code}`,
  },
  notFound: {
    title: 'ЭТОЙ НАХОДКИ БОЛЬШЕ НЕТ',
    body: 'Товар удалён или его ссылка изменилась. Тысячи других находок всё ещё на месте.',
    browseAll: 'СМОТРЕТЬ КАТАЛОГ',
    latest: 'НОВИНКИ',
  },
  prefs: {
    language: 'ЯЗЫК',
    currency: 'ВАЛЮТА',
    aria: 'Язык и валюта',
    rate: (r, live) => `1 $ ≈ ${r} €${live ? ' · курс ЕЦБ на сегодня' : ''}`,
  },
  video: {
    title: 'СМОТРИ ГАЙД',
    note: 'Все шаги на Kakobuy за 84 секунды. Без звука, подписи на экране (на английском).',
  },
  codes: {
    title: 'КОДЫ НА ДОСТАВКУ',
    how: 'На Kakobuy: Mine → Coupon → Exchange, введи код, а потом выбери его в строке Coupon перед оплатой доставки.',
    fashionsea: '−20% на доставку',
    seafinds: '−$15',
    tapToCopy: 'НАЖМИ, ЧТОБЫ СКОПИРОВАТЬ',
    copied: 'СКОПИРОВАНО!',
    copyAria: (code) => `Скопировать код ${code}`,
  },
  buyFit: {
    title: 'КУПИТЬ ЭТОТ ОБРАЗ',
    titleMany: (n) => `КУПИТЬ ОБРАЗЫ (${n})`,
    fitN: (n) => `Образ ${n}`,
    unnamed: 'Весь образ',
    pieces: (n) => `Вещей: ${n}`,
    noShipping: 'Доставка не включена.',
    gone: (n) => `Нет в наличии и не посчитано: ${n}.`,
    unavailable: 'Сейчас нет в наличии',
    instead: 'Похожие вещи',
    change: 'ИЗМЕНИТЬ ОБРАЗ',
  },
  shared: {
    title: 'ОБЩИЙ СПИСОК',
    lead: (n) => `С тобой поделились: ${formatCount('ru', n)} ${plural('ru', n, ruForms('находка', 'находки', 'находок'))}.`,
    saveAll: 'ДОБАВИТЬ ВСЁ В ИЗБРАННОЕ',
    added: (n) => `Добавлено в избранное: ${formatCount('ru', n)}.`,
    allThere: 'Всё это уже в твоём избранном.',
    openMine: 'ОТКРЫТЬ МОЁ ИЗБРАННОЕ',
    unavailable: (n) => `Товары из этого списка, которых больше нет: ${n}.`,
    empty: 'В ЭТОМ СПИСКЕ БОЛЬШЕ НИЧЕГО НЕТ',
    shareList: 'ПОДЕЛИТЬСЯ СПИСКОМ',
    shareTitle: (n) => `Моё избранное на Fashion Sea (${n})`,
    limit: (n) => `В ссылку попадут ${n} последних добавленных товаров.`,
  },
  trending: {
    intro: 'Находки, на которые чаще всего нажимали «КУПИТЬ» за последние 7 дней. Обновляется весь день.',
    warming: 'Тренды появятся, когда люди начнут нажимать «КУПИТЬ». А пока вот самые свежие новинки.',
    hot: 'В ТРЕНДЕ',
    taps: (n) => `${formatCount('ru', n)} ${plural('ru', n, ruForms('нажатие', 'нажатия', 'нажатий'))} за неделю`,
  },
  pageNotFound: {
    title: 'СТРАНИЦА НЕ НАЙДЕНА',
    body: 'По этому адресу ничего нет. Возможно, в ссылке ошибка или она устарела.',
  },
  week: {
    title: (n) => `НЕДЕЛЯ ${n}`,
    lead: (count, range) => `Новинок за ${range}: ${formatCount('ru', count)}.`,
    top: 'САМОЕ ПОПУЛЯРНОЕ ЗА НЕДЕЛЮ',
    all: 'ВСЕ НОВИНКИ НЕДЕЛИ',
    prev: 'ПРЕДЫДУЩАЯ НЕДЕЛЯ',
    next: 'СЛЕДУЮЩАЯ НЕДЕЛЯ',
    empty: 'НА ЭТОЙ НЕДЕЛЕ НОВИНОК ПОКА НЕТ',
    latestLink: 'НОВИНКИ НЕДЕЛИ',
  },
  gate: {
    kicker: 'ПЕРЕД ПОКУПКОЙ',
    title: 'ДВА ШАГА ДО ЭТОГО ТОВАРА',
    body: `Сначала создай бесплатный аккаунт Kakobuy по нашей ссылке: новые аккаунты получают купоны на $${COUPON_VALUE}+. Потом вернись сюда, и мы откроем твой товар.`,
    newHere: 'Я НОВИЧОК · СОЗДАТЬ АККАУНТ',
    newHereSub: `+ купоны на $${COUPON_VALUE}+, потом вернись сюда`,
    haveAccount: 'У МЕНЯ УЖЕ ЕСТЬ АККАУНТ',
    howItWorks: 'КАК ЭТО РАБОТАЕТ (ВИДЕО)',
    kickerDone: 'СЛЕДУЮЩИЙ ШАГ',
    titleDone: (item) => `АККАУНТ ГОТОВ? ОТКРОЙ СВОЙ ТОВАР: ${item}`,
    bodyDone: 'Когда зарегистрируешься в другой вкладке, открой товар: он будет ждать тебя на Kakobuy.',
    yesOpen: () => 'ДА, ОТКРЫТЬ МОЙ ТОВАР',
    notYet: 'ЕЩЁ НЕТ, ЗАКОНЧИТЬ РЕГИСТРАЦИЮ',
    savedTitle: 'ТВОЙ ТОВАР ВСЁ ЕЩЁ СОХРАНЁН',
    finishSignup: 'ЗАКОНЧИТЬ РЕГИСТРАЦИЮ',
    signedUp: 'АККАУНТ ГОТОВ, ОТКРЫТЬ ТОВАР',
  },
  whatsNew: {
    button: 'ЧТО НОВОГО',
    kickerNew: 'ДОБРО ПОЖАЛОВАТЬ',
    titleNew: 'КАК УСТРОЕН FASHION SEA',
    leadNew: 'Тысячи находок с прямыми ссылками на Kakobuy. Вот короткий обзор.',
    kickerBack: 'ОБНОВЛЕНИЕ',
    titleBack: 'ЧТО НОВОГО',
    leadBack: 'Fashion Sea сильно обновился. Вот всё, что изменилось.',
    gotIt: 'ПОНЯТНО',
    open: 'ОТКРЫТЬ',
    cards: {
      wishlist: { title: 'ВЫИГРАЙ СВОЙ ВИШЛИСТ', body: 'Выложи свой образ и вишлист в Discord. 3 победителя получат до 50 € на PayPal. До 31 декабря, 20:00 (Брюссель).' },
      sellers: { title: 'СТРАНИЦЫ ПРОДАВЦОВ', body: 'У каждого продавца теперь есть картинка и страница со всеми его товарами.' },
      shipping: { title: 'РАСЧЁТ ДОСТАВКИ', body: 'Отметь, что заказываешь, выбери страну и узнай, сколько будет стоить посылка.' },
      sort: { title: 'СОРТИРОВКА ПО ЦЕНЕ', body: 'Сначала дешёвые, сначала дорогие или только нужный диапазон цен.' },
      faq: { title: 'ВОПРОСЫ И ОТВЕТЫ', body: 'Заказ, доставка и возврат: всё в одном месте.' },
      find: { title: 'НАЙДИ ВЕЩЬ', body: 'В Новинках — находки этой недели. В Каталоге — всё сразу, с поиском и фильтрами.' },
      favs: { title: 'СОХРАНЯЙ ПОНРАВИВШЕЕСЯ', body: 'Нажми ♥ на любом товаре, чтобы сохранить его в Избранное. Без аккаунта и регистрации.' },
      shareFavs: { title: 'ДЕЛИСЬ ИЗБРАННЫМ', body: 'Отправь весь список одной ссылкой. Друзья смогут сохранить его к себе одним нажатием.' },
      buy: { title: 'ПОКУПАЙ ЧЕРЕЗ KAKOBUY', body: 'Нажми КУПИТЬ — товар откроется на Kakobuy. Первый раз? В разделе «Как купить» всё объяснено.' },
      video: { title: 'КАК КУПИТЬ — В ВИДЕО', body: 'Короткое видео со всеми шагами на Kakobuy: от страницы товара до купона на доставку.' },
      codes: { title: 'КОДЫ НА ДОСТАВКУ', body: 'Fashionsea = −20% на доставку, seafinds = −$15. Используй их, когда отправляешь посылку.' },
      prefs: { title: 'ТВОЙ ЯЗЫК, ТВОЯ ВАЛЮТА', body: 'English, Français, Русский или Polski и цены в $ или €. Нажми кнопку RU · $, чтобы переключить.' },
      search: { title: 'УМНЫЙ ПОИСК', body: 'Опечатки не страшны, сокращения работают (cdg, lv, af1). На телефоне нажми ФИЛЬТРЫ, чтобы выбрать категорию и бренд.' },
      items: { title: 'СТРАНИЦА ДЛЯ КАЖДОЙ НАХОДКИ', body: 'У каждого товара своя ссылка с превью и фото. Делись ею в WhatsApp, Discord, Instagram и не только.' },
      links: { title: 'ССЫЛКИ ПРОВЕРЯЮТСЯ КАЖДУЮ НЕДЕЛЮ', body: 'Каждую неделю все ссылки Kakobuy проверяются, и нерабочие быстро убираются.' },
      trending: { title: 'ЧТО В ТРЕНДЕ', body: 'Смотри, на какие находки чаще всего нажимают «КУПИТЬ» на этой неделе. Обновляется весь день.' },
      weekly: { title: 'НОВИНКИ НЕДЕЛИ', body: 'Все новинки недели на одной странице, а по воскресеньям — пост в Discord.' },
      fit: { title: 'FIT BUILDER', body: 'Собирай образы из находок, сохраняй их картинкой или видео и делись ссылкой на свой образ.' },
    },
  },
  categories: {
    PANTS: 'БРЮКИ',
    SWEATPANTS: 'ДЖОГГЕРЫ',
    SHORTS: 'ШОРТЫ',
    HOODIES: 'ХУДИ',
    'ZIP-UPS': 'ЗИП-ХУДИ',
    JACKETS: 'КУРТКИ',
    COATS: 'ПАЛЬТО',
    SWEATS: 'СВИТШОТЫ',
    SWEATERS: 'СВИТЕРЫ',
    'T-SHIRTS': 'ФУТБОЛКИ',
    LONGSLEEVES: 'ЛОНГСЛИВЫ',
    TANKTOPS: 'МАЙКИ',
    SHIRTS: 'РУБАШКИ',
    JERSEYS: 'ДЖЕРСИ',
    SETS: 'КОМПЛЕКТЫ',
    SHOES: 'ОБУВЬ',
    BOOTS: 'БОТИНКИ',
    SLIDES: 'СЛАЙДЫ',
    MERCH: 'МЕРЧ',
    ACCESSORIES: 'АКСЕССУАРЫ',
    CAPS: 'КЕПКИ',
    HATS: 'ШАПКИ',
    SCARVES: 'ШАРФЫ',
    GLOVES: 'ПЕРЧАТКИ',
    BELTS: 'РЕМНИ',
    BAGS: 'СУМКИ',
    BACKPACKS: 'РЮКЗАКИ',
    JEWELLERY: 'УКРАШЕНИЯ',
    TECH: 'TECH',
    FIGURES: 'ФИГУРКИ',
    'ROOM DECOR': 'ДЕКОР',
    BOXERS: 'БОКСЕРЫ',
    PLUSHIES: 'ПЛЮШЕВЫЕ ИГРУШКИ',
  },
}

const plForms = (one: string, few: string, many: string): Forms => ({ one, few, many, other: few })

const pl: Messages = {
  section: {
    drops: 'NOWOŚCI',
    trending: 'NA CZASIE',
    archive: 'KATALOG',
    sellers: 'SPRZEDAWCY',
    manifesto: 'JAK KUPIĆ',
    socials: 'SOCIALE',
    community: 'SPOŁECZNOŚĆ',
    favourites: 'ULUBIONE',
  },
  tab: {
    drops: 'Nowości',
    trending: 'Na czasie',
    archive: 'Katalog',
    sellers: 'Sprzedawcy',
    manifesto: 'Jak kupić',
    socials: 'Sociale',
    community: 'Społeczność',
    favourites: 'Ulubione',
  },
  menu: {
    newBadge: (n) => `${n} ${plural('pl', n, plForms('NOWY', 'NOWE', 'NOWYCH'))}`,
    ariaNew: (label, n) => `${label}: nowości w tym tygodniu — ${n}`,
    ariaSaved: (label, n) => `${label}: zapisane — ${n}`,
    mainMenu: 'Menu główne',
    slideshowAria: 'Otwórz katalog',
    more: 'Więcej linków',
    hubEvent: 'Wygraj wishlistę do 31 grudnia',
    hubVote: 'Głosuj na swoje graile',
    live: 'TRWA KONKURS',
    eventAria: 'Trwa świąteczny konkurs z prezentami',
    savedCount: (n) => `Zapisane: ${n}`,
    savedNone: 'Kliknij ♥',
    newHere: 'Pierwszy raz tutaj?',
    newHereLead: 'My znajdujemy rzeczy. Ty kupujesz je na Kakobuy.',
    steps: [
      { title: 'ZNAJDŹ COŚ DLA SIEBIE', body: 'Nowości z tego tygodnia' },
      { title: 'KUP NA KAKOBUY', body: 'Krótki film, krok po kroku' },
      { title: 'ZAMÓW WYSYŁKĘ', body: 'Sprawdź koszt dla swojego kraju' },
    ],
    shipping: 'WYSYŁKA',
    shippingSub: 'Oblicz koszt',
    whatsNew: 'Co nowego',
    quickMenu: 'Szybkie menu',
    barMenu: 'Menu',
    barCommunity: 'Społeczność',
    barSaved: 'Ulubione',
    barShipping: 'Wysyłka',
  },
  common: {
    menu: 'MENU',
    scroll: 'PRZEWIŃ W DÓŁ',
    back: 'WSTECZ',
    all: 'WSZYSTKO',
    category: 'KATEGORIA',
    brand: 'MARKA',
    style: 'STYL',
    seller: 'SPRZEDAWCA',
    loading: 'ŁADOWANIE',
    loadingSr: 'katalogu',
    close: 'Zamknij',
    share: 'UDOSTĘPNIJ',
    copied: 'SKOPIOWANO',
    copyLink: 'KOPIUJ LINK',
    buy: 'KUP',
    items: (n) => `${formatCount('pl', n)} ${plural('pl', n, plForms('PRODUKT', 'PRODUKTY', 'PRODUKTÓW'))}`,
    newCount: (n) => `${formatCount('pl', n)} ${plural('pl', n, plForms('NOWY', 'NOWE', 'NOWYCH'))}`,
    searchPlaceholder: 'Szukaj produktów…',
    searchAria: 'Szukaj produktów',
    clearSearch: 'Wyczyść wyszukiwanie',
    noItemsFound: 'NIC NIE ZNALEZIONO',
    emptyDrawer: 'NA RAZIE NIC TU NIE MA',
  },
  drops: { intro: 'Wszystko, co pojawiło się w ostatnich siedmiu dniach. Codzienne aktualizacje!' },
  archive: {
    intro: (n) =>
      `Cały katalog: ${formatCount('pl', n)} ${plural('pl', n, plForms('znalezisko', 'znaleziska', 'znalezisk'))} i codziennie dochodzą nowe.`,
    brandIntro: (brand, n, categories) =>
      `${brand}: ${formatCount('pl', n)} ${plural('pl', n, plForms('znalezisko', 'znaleziska', 'znalezisk'))} z bezpośrednimi linkami do Kakobuy${categories ? `, głównie ${categories}` : ''}. Nowe rzeczy codziennie.`,
  },
  sellers: {
    intro: 'Wszyscy sprzedawcy w jednym miejscu, każdy sprawdzony, zanim trafi do feedu.',
    more: 'INNI SPRZEDAWCY',
    pageIntro: (seller, n, categories) =>
      `${formatCount('pl', n)} ${plural('pl', n, { one: 'produkt', few: 'produkty', many: 'produktów', other: 'produktu' })} od ${seller} z bezpośrednimi linkami Kakobuy${categories ? `, głównie ${categories}` : ''}. Najnowsze na początku.`,
  },
  grid: {
    shuffle: 'WYMIESZAJ',
    shuffleAria: 'Wymieszaj produkty',
    reported: 'DZIĘKI, ZGŁOSZONO!',
    loadMore: 'POKAŻ WIĘCEJ',
    viewAria: (t) => `Zobacz: ${t}`,
    reportAria: (t) => `Zgłoś: ${t}`,
    reportTitle: 'Zgłoś ten produkt',
    buyAria: (t) => `Kup: ${t}`,
    reportItem: 'ZGŁOŚ PRODUKT',
    deadLink: 'MARTWY LINK',
    outOfStock: 'BRAK W MAGAZYNIE',
    submit: 'WYŚLIJ',
    sending: 'WYSYŁANIE…',
    reportDialog: 'Zgłoś produkt',
  },
  fav: {
    save: 'ZAPISZ',
    saved: 'ZAPISANO',
    addAria: (t) => `Dodaj do ulubionych: ${t}`,
    removeAria: (t) => `Usuń z ulubionych: ${t}`,
    saveTip: 'Dodaj do ulubionych',
    savedTip: 'W ulubionych',
    linkAria: (n) => `Ulubione (${n})`,
  },
  favPage: {
    savedCount: (n) =>
      `${formatCount('pl', n)} ${plural('pl', n, plForms('zapisane znalezisko', 'zapisane znaleziska', 'zapisanych znalezisk'))}.`,
    emptyLine: 'Tutaj trafiają twoje zapisane znaleziska.',
    totalPrefix: 'Razem około',
    beforeShipping: 'bez wysyłki',
    withoutPrice: (n) => `(bez ceny: ${n})`,
    howItWorks: 'JAK TO DZIAŁA',
    clearAll: 'WYCZYŚĆ WSZYSTKO',
    tapAgain: 'DOTKNIJ PONOWNIE, ABY WYCZYŚCIĆ',
    unavailable: (n) => `Zapisane produkty, których już nie ma: ${n}.`,
    remove: 'USUŃ',
    loadingFavs: 'ŁADOWANIE ULUBIONYCH…',
    noFavs: 'NIE MASZ JESZCZE ULUBIONYCH',
  },
  intro: {
    kicker: 'JAK TO DZIAŁA',
    title: 'ULUBIONE',
    lead: 'Zapisuj znaleziska, które ci się podobają, i wracaj do nich, kiedy chcesz.',
    step1: 'Kliknij {heart} przy dowolnym produkcie w {drops} lub {all}.',
    step2: 'Od razu pojawi się tutaj. Bez konta i bez rejestracji.',
    step3: 'Kliknij {buy}, gdy będziesz gotowy, albo kliknij serce jeszcze raz, żeby usunąć produkt.',
    note: 'Ulubione są zapisane w tej przeglądarce na tym urządzeniu. Wyczyszczenie danych przeglądarki je usunie.',
    gotIt: 'ROZUMIEM',
    browse: 'ZOBACZ NOWOŚCI',
  },
  filters: {
    title: 'FILTRY',
    clearAll: 'WYCZYŚĆ',
    show: (n) => `POKAŻ ${formatCount('pl', n)} ${plural('pl', n, plForms('PRODUKT', 'PRODUKTY', 'PRODUKTÓW'))}`,
    close: 'Zamknij filtry',
    remove: (label, value) => `Usuń filtr ${label.toLowerCase()}: ${value}`,
    findBrand: 'Szukaj marki…',
    findSeller: 'Szukaj sprzedawcy…',
    noMatch: (q) => `Brak wyników dla „${q}”.`,
  },
  tools: {
    shippingCard: 'Ile będzie kosztować wysyłka?',
    faqCard: 'Pytania i odpowiedzi',
    estimate: 'OBLICZ KOSZT WYSYŁKI',
  },
  sort: {
    sort: 'SORTUJ',
    price: 'CENA',
    mixed: 'WYMIESZANE',
    hottest: 'NAJPOPULARNIEJSZE',
    newest: 'NAJNOWSZE',
    low: 'CENA ROSNĄCO',
    high: 'CENA MALEJĄCO',
    anyPrice: 'DOWOLNA',
    under: (x) => `PONIŻEJ ${x}`,
    searchAll: (q) => `SZUKAJ „${q}” WE WSZYSTKICH`,
  },
  item: {
    seller: 'SPRZEDAWCA',
    added: (d) => `DODANO ${d}`,
    buyOn: 'KUP NA KAKOBUY',
    note: 'Cena z oferty sprzedawcy przeliczona przez Kakobuy. Za wysyłkę płacisz osobno, gdy paczka dotrze do magazynu.',
    eurNote: 'Ceny w € to szacunek według dzisiejszego kursu.',
    howToBuy: 'Jak kupić',
    more: 'PODOBNE PRODUKTY',
    shareText: (title, price) => `${title}${price ? ` · ${price}` : ''} na Fashion Sea`,
  },
  manifesto: {
    intro: 'Osiem kroków od założenia konta do paczki pod drzwiami. Rób je po kolei i zacznij od linku do rejestracji, żeby kupony się aktywowały.',
    cta: 'Załóż konto',
    ctaSub: `+ odbierz kupony o wartości $${COUPON_VALUE}+`,
    steps: [
      { title: 'ZAŁÓŻ KONTO', body: 'Zarejestruj się na Kakobuy przez link poniżej. Ważne: użyj właśnie tego linku, żeby kupony zadziałały.' },
      { title: 'ZNAJDŹ PRODUKT', body: 'Wyszukaj na stronie rzecz, którą chcesz kupić.' },
      { title: 'DODAJ DO KOSZYKA', body: 'W razie potrzeby wybierz rozmiar, kolor lub wariant, a potem kliknij „Add to Cart” albo „Buy Now”.' },
      { title: 'ZAPŁAĆ ZA PRODUKT · 1. PŁATNOŚĆ', body: 'To tylko cena produktu (jeszcze bez wysyłki). Kakobuy kupuje go potem za ciebie od sprzedawcy.' },
      { title: 'POCZEKAJ NA DOSTAWĘ DO MAGAZYNU', body: 'Gdy sprzedawca wyśle produkt, trafi on do magazynu Kakobuy w Chinach. Po dotarciu dostaniesz zdjęcia — sprawdź jakość i poproś o wymiary.' },
      { title: 'WYŚLIJ DO DOMU · 2. PŁATNOŚĆ', body: 'Jeśli wszystko ci pasuje, kliknij „Ship Now”. Wybierz metodę wysyłki (EMS, DHL, YunExpress), opcje pakowania (usunięcie pudełek, łączenie paczek) i zapłać za wysyłkę międzynarodową.' },
      { title: 'ŚLEDŹ PACZKĘ', body: 'Dostaniesz numer przesyłki — śledź ją na Kakobuy albo na 17track.net. Dostawa trwa około 1–3 tygodni, zależnie od metody.' },
      { title: 'ODBIERZ PACZKĘ', body: 'Gdy paczka dotrze, sprawdź produkty. Jeśli coś jest nie tak, skontaktuj się z obsługą albo zostaw opinię.' },
    ],
  },
  socials: { intro: 'Znajdziesz mnie wszędzie.', comingSoon: 'WKRÓTCE', footer: 'FashionSea — © 2026 WSZELKIE SYGNAŁY ZASTRZEŻONE' },
  offer: {
    christmas: {
      banner: `ŚWIĄTECZNE ZNIŻKI O WARTOŚCI $${COUPON_VALUE}+`,
      tab: `Świąteczne zniżki o wartości $${COUPON_VALUE}+`,
      aria: 'Otwórz świąteczne zniżki',
      signupSub: `Zarejestruj się przez ten link i odbierz świąteczne kupony o wartości $${COUPON_VALUE}+`,
      intro: `Zarejestruj się przez link poniżej, aby odebrać świąteczne kupony o wartości $${COUPON_VALUE}+, a przy płaceniu za wysyłkę użyj tych kodów.`,
    },
    newyear: {
      banner: `NOWOROCZNE ZNIŻKI O WARTOŚCI $${COUPON_VALUE}+`,
      tab: `Noworoczne zniżki o wartości $${COUPON_VALUE}+`,
      aria: 'Otwórz noworoczne zniżki',
      signupSub: `Zarejestruj się przez ten link i odbierz noworoczne kupony o wartości $${COUPON_VALUE}+`,
      intro: `Zarejestruj się przez link poniżej, aby odebrać noworoczne kupony o wartości $${COUPON_VALUE}+, a przy płaceniu za wysyłkę użyj tych kodów.`,
    },
    plain: {
      banner: `ZNIŻKI O WARTOŚCI $${COUPON_VALUE}+`,
      tab: `Zniżki o wartości $${COUPON_VALUE}+`,
      aria: 'Otwórz zniżki',
      signupSub: `Zarejestruj się przez ten link i odbierz kupony o wartości $${COUPON_VALUE}+`,
      intro: `Zarejestruj się przez link poniżej, aby odebrać kupony o wartości $${COUPON_VALUE}+, a przy płaceniu za wysyłkę użyj tych kodów.`,
    },
  },
  offerSignup: 'Załóż konto Kakobuy',
  community: {
    fitTile: 'ZŁÓŻ OUTFIT ZE ZNALEZISK',
    fitTileSub: 'Przesuwaj rzeczy, sprawdzaj sumę, a potem zapisz zdjęcie albo zrób wideo ze swoich outfitów.',
    fitCta: 'ZACZNIJ',
    fitHint: 'Kliknij outfit, aby go otworzyć i zmienić po swojemu.',
    openFit: (name) => `Otwórz outfit „${name}” w Fit Builderze`,
    icTile: 'GŁOSUJ NA SWOJE GRAILE',
    icTileSub: 'Przy wystarczającej liczbie głosów sprzedawca zrobi tę rzecz.',
    wishTile: 'WYGRAJ SWOJĄ WISHLISTĘ',
    wishTileSub: 'Wrzuć swój outfit i wishlistę na Discorda. 3 zwycięzców dostanie do 50 € przez PayPal. Do 31 grudnia, 20:00 (Bruksela).',
    icTitle: 'GŁOSOWANIE NA INTEREST CHECKI',
    icIntro: 'Zanim sprzedawca zrobi rzecz, publikuje interest check. Jeśli zbierze dość głosów, rzecz powstaje. Twój głos decyduje, jakie graile będą następne.',
    join: 'Dołącz do Discorda Fashion Sea',
    joinSub: 'Za darmo, w kilka sekund',
    steps: [
      { title: 'DOŁĄCZ DO DISCORDA FASHION SEA', body: 'Kliknij przycisk powyżej. Wszystkie interest checki, które udostępniamy, trafiają tam.' },
      { title: 'OTWÓRZ #🗳️┃INTEREST-CHECKS', body: 'Każdy nowy check od sprzedawców pojawia się na tym kanale jako karta: zdjęcia, sprzedawca i data publikacji.' },
      { title: 'ZNAJDŹ SWOJE GRAILE', body: 'Przewiń karty i wybierz rzeczy, które naprawdę byś kupił.' },
      { title: 'GŁOSUJ', body: 'Są dwa sposoby głosowania. Oba liczą się dla sprzedawcy.' },
      { title: 'DOSTAWAJ POWIADOMIENIA', body: 'Kliknij „Get pinged for new checks” pod dowolną kartą, żeby nie przegapić żadnego głosowania.' },
    ],
    waysTitle: 'DWA SPOSOBY GŁOSOWANIA',
    exampleLabel: 'Tak wygląda karta',
    ways: [
      { tag: 'A', title: 'GŁOSUJ W INTEREST CHECKU', body: 'Kliknij „Vote” na karcie. Otworzy się interest check sprzedawcy: zagłosuj reakcją albo w ankiecie, o którą prosi. Jeśli Discord pisze, że nie masz dostępu, najpierw dołącz do jego serwera (sposób B).' },
      { tag: 'B', title: 'DOŁĄCZ DO SERWERA SPRZEDAWCY', body: 'Kliknij „Join” na karcie, żeby wejść na Discorda sprzedawcy. Otwórz jego kanał z interest checkami i głosuj tam. Zobaczysz też wszystkie jego checki, nie tylko te, które udostępniamy.' },
    ],
    tip: 'Im więcej głosów ma rzecz, tym szybciej powstanie. Gdy wyjdzie, znajdziesz ją tutaj na Fashion Sea.',
  },
  promo: {
    headline: '-20% na wysyłkę',
    tapToCopy: 'dotknij, aby skopiować',
    copied: 'skopiowano!',
    bodyBefore: 'Odbierz ',
    highlight: `ekskluzywne kupony o wartości $${COUPON_VALUE}+`,
    bodyAfter: ' — tylko przez ograniczony czas. Nie przegap dropu.',
    claim: 'Odbierz kupony',
    noThanks: 'Nie, dzięki',
    dialogAria: 'Zniżka na wysyłkę',
    closeOffer: 'Zamknij ofertę',
    copyAria: (code) => `Skopiuj kod ${code}`,
  },
  notFound: {
    title: 'TEGO ZNALEZISKA JUŻ NIE MA',
    body: 'Produkt został usunięty albo zmienił się jego link. Tysiące innych znalezisk wciąż czekają.',
    browseAll: 'ZOBACZ CAŁY KATALOG',
    latest: 'NOWOŚCI',
  },
  prefs: {
    language: 'JĘZYK',
    currency: 'WALUTA',
    aria: 'Język i waluta',
    rate: (r, live) => `1 $ ≈ ${r} €${live ? ' · dzisiejszy kurs EBC' : ''}`,
  },
  video: {
    title: 'OBEJRZYJ PORADNIK',
    note: 'Wszystkie kroki na Kakobuy w 84 sekundy. Bez dźwięku, napisy na ekranie (po angielsku).',
  },
  codes: {
    title: 'KODY NA WYSYŁKĘ',
    how: 'Na Kakobuy: Mine → Coupon → Exchange, wpisz kod, a potem wybierz go w wierszu Coupon przed zapłatą za wysyłkę.',
    fashionsea: '−20% na wysyłkę',
    seafinds: '−15 $',
    tapToCopy: 'DOTKNIJ, ABY SKOPIOWAĆ',
    copied: 'SKOPIOWANO!',
    copyAria: (code) => `Skopiuj kod ${code}`,
  },
  buyFit: {
    title: 'KUP TEN FIT',
    titleMany: (n) => `KUP TE FITY (${n})`,
    fitN: (n) => `Fit ${n}`,
    unnamed: 'Cały fit',
    pieces: (n) => `Liczba rzeczy: ${n}`,
    noShipping: 'Wysyłka nie jest wliczona.',
    gone: (n) => `Niedostępne i niewliczone: ${n}.`,
    unavailable: 'Teraz niedostępne',
    instead: 'Podobne rzeczy',
    change: 'ZMIEŃ TEN FIT',
  },
  shared: {
    title: 'UDOSTĘPNIONA LISTA',
    lead: (n) => `Ktoś udostępnił ci ${formatCount('pl', n)} ${plural('pl', n, plForms('znalezisko', 'znaleziska', 'znalezisk'))}.`,
    saveAll: 'DODAJ WSZYSTKO DO ULUBIONYCH',
    added: (n) => `Dodano do ulubionych: ${formatCount('pl', n)}.`,
    allThere: 'Wszystko to masz już w ulubionych.',
    openMine: 'OTWÓRZ MOJE ULUBIONE',
    unavailable: (n) => `Produkty z tej listy, których już nie ma: ${n}.`,
    empty: 'NA TEJ LIŚCIE NIC JUŻ NIE ZOSTAŁO',
    shareList: 'UDOSTĘPNIJ MOJĄ LISTĘ',
    shareTitle: (n) => `Moje ulubione na Fashion Sea (${n})`,
    limit: (n) => `Link zawiera ${n} ostatnio dodanych ulubionych.`,
  },
  trending: {
    intro: 'Znaleziska, przy których najczęściej klikano KUP w ostatnich 7 dniach. Aktualizowane przez cały dzień.',
    warming: 'Lista zapełni się, gdy ludzie zaczną klikać KUP. Na razie oto najnowsze dropy.',
    hot: 'NA CZASIE',
    taps: (n) => `${formatCount('pl', n)} ${plural('pl', n, plForms('kliknięcie', 'kliknięcia', 'kliknięć'))} w tym tygodniu`,
  },
  pageNotFound: {
    title: 'NIE ZNALEZIONO STRONY',
    body: 'Pod tym adresem nic nie ma. Link może być błędny albo nieaktualny.',
  },
  week: {
    title: (n) => `TYDZIEŃ ${n}`,
    lead: (count, range) => `Nowe znaleziska ${range}: ${formatCount('pl', count)}.`,
    top: 'NAJPOPULARNIEJSZE W TYM TYGODNIU',
    all: 'WSZYSTKIE NOWOŚCI TYGODNIA',
    prev: 'POPRZEDNI TYDZIEŃ',
    next: 'NASTĘPNY TYDZIEŃ',
    empty: 'W TYM TYGODNIU NIE MA JESZCZE NOWOŚCI',
    latestLink: 'NOWOŚCI TYGODNIA',
  },
  gate: {
    kicker: 'ZANIM KUPISZ',
    title: 'DWA KROKI DO TEGO PRODUKTU',
    body: `Najpierw załóż darmowe konto Kakobuy przez nasz link: nowe konta dostają kupony o wartości $${COUPON_VALUE}+. Potem wróć tutaj, a otworzymy twój produkt.`,
    newHere: 'JESTEM NOWY · ZAŁÓŻ KONTO',
    newHereSub: `+ kupony o wartości $${COUPON_VALUE}+, potem wróć tutaj`,
    haveAccount: 'MAM JUŻ KONTO',
    howItWorks: 'JAK TO DZIAŁA (WIDEO)',
    kickerDone: 'NASTĘPNY KROK',
    titleDone: (item) => `KONTO GOTOWE? OTWÓRZ SWÓJ PRODUKT: ${item}`,
    bodyDone: 'Gdy zarejestrujesz się w drugiej karcie, otwórz produkt: będzie na ciebie czekał na Kakobuy.',
    yesOpen: () => 'TAK, OTWÓRZ MÓJ PRODUKT',
    notYet: 'JESZCZE NIE, DOKOŃCZ REJESTRACJĘ',
    savedTitle: 'TWÓJ PRODUKT NADAL CZEKA',
    finishSignup: 'DOKOŃCZ REJESTRACJĘ',
    signedUp: 'MAM JUŻ KONTO, OTWÓRZ PRODUKT',
  },
  whatsNew: {
    button: 'CO NOWEGO',
    kickerNew: 'WITAJ',
    titleNew: 'JAK DZIAŁA FASHION SEA',
    leadNew: 'Tysiące znalezisk z bezpośrednimi linkami do Kakobuy. Oto szybki przegląd.',
    kickerBack: 'AKTUALIZACJA',
    titleBack: 'CO NOWEGO',
    leadBack: 'Fashion Sea dostało dużą aktualizację. Oto wszystko, co się zmieniło.',
    gotIt: 'ROZUMIEM',
    open: 'OTWÓRZ',
    cards: {
      wishlist: { title: 'WYGRAJ SWOJĄ WISHLISTĘ', body: 'Wrzuć swój outfit i wishlistę na Discorda. 3 zwycięzców dostanie do 50 € przez PayPal. Do 31 grudnia, 20:00 (Bruksela).' },
      sellers: { title: 'STRONY SPRZEDAWCÓW', body: 'Każdy sprzedawca ma teraz zdjęcie i stronę ze wszystkimi swoimi produktami.' },
      shipping: { title: 'KOSZT WYSYŁKI', body: 'Zaznacz, co zamawiasz, wybierz kraj i zobacz, ile będzie kosztować paczka.' },
      sort: { title: 'SORTOWANIE PO CENIE', body: 'Od najtańszych, od najdroższych albo tylko wybrany zakres cen.' },
      faq: { title: 'PYTANIA I ODPOWIEDZI', body: 'Zamówienia, wysyłka i zwroty w jednym miejscu.' },
      find: { title: 'ZNAJDŹ COŚ DLA SIEBIE', body: 'W Nowościach są znaleziska z tego tygodnia. W Katalogu jest wszystko, z wyszukiwarką i filtrami.' },
      favs: { title: 'ZAPISUJ TO, CO LUBISZ', body: 'Kliknij ♥ przy dowolnym produkcie, żeby zapisać go w Ulubionych. Bez konta i bez rejestracji.' },
      shareFavs: { title: 'UDOSTĘPNIAJ ULUBIONE', body: 'Wyślij całą listę jednym linkiem. Znajomi zapiszą ją u siebie jednym kliknięciem.' },
      buy: { title: 'KUPUJ PRZEZ KAKOBUY', body: 'Kliknij KUP, a produkt otworzy się na Kakobuy. Pierwszy raz? W „Jak kupić” wszystko jest wyjaśnione.' },
      video: { title: 'JAK KUPIĆ — NA WIDEO', body: 'Krótkie wideo ze wszystkimi krokami na Kakobuy: od strony produktu do kuponu na wysyłkę.' },
      codes: { title: 'KODY NA WYSYŁKĘ', body: 'Fashionsea = −20% na wysyłkę, seafinds = −15 $. Użyj ich, kiedy wysyłasz paczkę.' },
      prefs: { title: 'TWÓJ JĘZYK, TWOJA WALUTA', body: 'English, Français, Русский albo Polski i ceny w $ lub €. Kliknij przycisk PL · €, żeby to zmienić.' },
      search: { title: 'MĄDRZEJSZE WYSZUKIWANIE', body: 'Literówki nie przeszkadzają, a skróty działają (cdg, lv, af1). Na telefonie kliknij FILTRY, żeby wybrać kategorię i markę.' },
      items: { title: 'STRONA DLA KAŻDEGO ZNALEZISKA', body: 'Każdy produkt ma własny link z podglądem zdjęcia. Udostępnij go na WhatsAppie, Discordzie, Instagramie i nie tylko.' },
      links: { title: 'LINKI SPRAWDZANE CO TYDZIEŃ', body: 'Co tydzień sprawdzamy każdy link do Kakobuy, żeby szybko usuwać te, które nie działają.' },
      trending: { title: 'CO JEST NA CZASIE', body: 'Zobacz znaleziska, przy których najczęściej klika się KUP w tym tygodniu. Aktualizowane przez cały dzień.' },
      weekly: { title: 'NOWOŚCI TYGODNIA', body: 'Wszystkie nowe znaleziska z tygodnia na jednej stronie, w każdą niedzielę także na Discordzie.' },
      fit: { title: 'FIT BUILDER', body: 'Składaj outfity ze znalezisk, zapisuj je jako zdjęcie lub wideo i udostępniaj link do swojego outfitu.' },
    },
  },
  categories: {
    PANTS: 'SPODNIE',
    SWEATPANTS: 'DRESY',
    SHORTS: 'SZORTY',
    HOODIES: 'HOODIE',
    'ZIP-UPS': 'ROZPINANE',
    JACKETS: 'KURTKI',
    COATS: 'PŁASZCZE',
    SWEATS: 'BLUZY',
    SWEATERS: 'SWETRY',
    'T-SHIRTS': 'T-SHIRTY',
    LONGSLEEVES: 'LONGSLEEVE',
    TANKTOPS: 'TANK TOPY',
    SHIRTS: 'KOSZULE',
    JERSEYS: 'JERSEYE',
    SETS: 'KOMPLETY',
    SHOES: 'BUTY',
    BOOTS: 'BOTKI',
    SLIDES: 'KLAPKI',
    MERCH: 'MERCH',
    ACCESSORIES: 'AKCESORIA',
    CAPS: 'CZAPKI Z DASZKIEM',
    HATS: 'CZAPKI',
    SCARVES: 'SZALIKI',
    GLOVES: 'RĘKAWICZKI',
    BELTS: 'PASKI',
    BAGS: 'TORBY',
    BACKPACKS: 'PLECAKI',
    JEWELLERY: 'BIŻUTERIA',
    TECH: 'TECH',
    FIGURES: 'FIGURKI',
    'ROOM DECOR': 'DEKORACJE',
    BOXERS: 'BOKSERKI',
    PLUSHIES: 'PLUSZAKI',
  },
}

export const MESSAGES: Record<Lang, Messages> = { en, fr, ru, pl }

/** Display label for a sheet category ("PANTS" → "PANTALONS"); unknown ones pass through. */
export function categoryLabel(m: Messages, category: string): string {
  if (category === 'ALL') return m.common.all
  return m.categories[category] ?? category
}

/** Pick the best supported language from the browser's preferences. */
export function detectLang(languages: readonly string[]): Lang {
  for (const l of languages) {
    const code = l.slice(0, 2).toLowerCase()
    if ((LANGS as readonly string[]).includes(code)) return code as Lang
  }
  return 'en'
}
