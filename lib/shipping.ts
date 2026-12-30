import type { Product } from './data'

/**
 * Rough shipping costs per country, copied from Kakobuy's own estimator
 * (https://www.kakobuy.com/tools/estimate). Prices are in US dollars, before
 * coupons. A line costs `first` for its first grams, then `next` for every
 * started step after that, plus fixed `fees` (carrier, fuel, operation).
 *
 * The estimator only prices the bare line. What people pay also depends on the
 * parcel's size (`divisor`), packaging and insurance: see shippingQuotes().
 *
 * To update: look the country up in Kakobuy's estimator, open "See Details" on
 * a line, copy its numbers here and change RATES_CHECKED. The divisor is in the
 * tooltip about volumetric weight (search with a length, width and height).
 */
export const RATES_CHECKED = '2026-12-28'
export const KAKOBUY_ESTIMATOR = 'https://www.kakobuy.com/tools/estimate'

type Step = { usd: number; g: number }
export type ShippingLine = {
  name: string
  /** Transit time in days, as Kakobuy lists it. */
  days: [number, number]
  first: Step
  next: Step
  fees: number
  /** cm³ that count as one kilo: big light parcels are charged by size. 0: charged by weight only. */
  divisor: number
  /** Limits on the charged weight in grams, where the line has them. */
  min?: number
  max?: number
}

const line = (
  name: string,
  days: [number, number],
  first: [number, number],
  next: [number, number],
  fees: number,
  { divisor = 8000, ...limits }: { divisor?: number; min?: number; max?: number } = {},
): ShippingLine => ({
  name,
  days,
  first: { usd: first[0], g: first[1] },
  next: { usd: next[0], g: next[1] },
  fees,
  divisor,
  ...limits,
})

/** Same step price for the first and following 500 g, as on most EU lines. */
const eu = (name: string, days: [number, number], per500: number, fees: number, max?: number) =>
  line(name, days, [per500, 500], [per500, 500], fees, max ? { max } : {})

/** The EU line that ignores the parcel's size. */
const euByWeight = (days: [number, number], per500: number, fees: number) =>
  line('Europe Tariffless Line (Actual Weight)', days, [per500, 500], [per500, 500], fees, { divisor: 0 })

export const SHIPPING_LINES: Record<string, ShippingLine[]> = {
  US: [
    line('UPS Duty-Free', [2, 6], [23.9, 500], [9.28, 500], 6.17, {
      divisor: 6000,
      min: 2000,
    }),
    line('USPS Tax-Free Line', [7, 13], [15.3, 500], [6.12, 200], 5.68),
    line('CN-EMS duty-free route', [5, 17], [37.77, 500], [8.86, 500], 2.93),
    line('EUB', [15, 25], [4.87, 1], [1.46, 50], 5.36, {
      divisor: 0,
      max: 5000,
    }),
  ],
  GB: [
    line('UK Air Freight Direct Line (Economy)', [6, 12], [7.11, 500], [2.16, 200], 4.06),
    line('UK Line-B', [5, 12], [6.3, 500], [7.71, 500], 5.36, { max: 5000 }),
    line('UK Line-B (>5kg)', [5, 12], [5.04, 500], [6.1, 500], 5.36, {
      min: 5001,
      max: 15000,
    }),
    line('GD-EMS', [6, 15], [14.69, 500], [6.39, 500], 1.3, { divisor: 0 }),
  ],
  DE: [
    line('Germany Tariffless Line (Actual Weight)', [7, 15], [9.3, 500], [1.84, 100], 14.44, { divisor: 0 }),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 6.75, 12.5),
    eu('Europe DHL Line (Express Line)', [8, 12], 7.51, 8.12),
    eu('Europe Tariffless Line -K', [7, 12], 7.51, 9.09, 10000),
  ],
  FR: [
    euByWeight([7, 20], 8.3, 17.84),
    eu('Europe DHL Small Parcel (Economy)', [10, 25], 7.23, 17.2),
    eu('Europe Tariffless Line -K', [5, 15], 7.77, 11.04, 10000),
    eu('Europe DHL Line (Express Line)', [8, 12], 7.77, 17.04),
  ],
  BE: [
    euByWeight([7, 20], 8.02, 16.22),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 6.99, 15.58),
    eu('Europe Tariffless Line -K', [7, 15], 7.51, 11.04, 10000),
    eu('Europe DHL Line (Express Line)', [8, 12], 7.51, 15.75),
  ],
  NL: [
    euByWeight([7, 20], 8.02, 16.22),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 6.99, 15.25),
    eu('Europe Tariffless Line -K', [7, 15], 7.64, 11.04, 10000),
    eu('Europe DHL Line (Express Line)', [8, 12], 7.37, 15.58),
  ],
  PL: [
    euByWeight([7, 20], 8.02, 15.74),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 6.99, 15.74),
    eu('Europe Tariffless Line -K', [7, 15], 7.64, 14.28, 10000),
    eu('Europe DHL Line (Express Line)', [8, 14], 7.64, 14.45),
  ],
  ES: [
    euByWeight([15, 20], 8.3, 18.49),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 7.23, 17.85),
    eu('Europe Tariffless Line -K', [9, 15], 7.64, 11.04, 10000),
    eu('Europe DHL Line (Express Line)', [8, 18], 7.64, 17.85),
  ],
  IT: [
    euByWeight([7, 20], 8.02, 18.98),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 7.11, 17.85),
    eu('Europe Tariffless Line -K', [7, 15], 7.77, 11.04, 10000),
    eu('Europe DHL Line (Express Line)', [8, 12], 7.51, 18.66),
  ],
  SE: [
    euByWeight([7, 20], 8.16, 23.52),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 7.11, 28.87),
    eu('Europe Tariffless Line -K', [8, 12], 7.51, 11.04, 10000),
    eu('Europe DHL Line (Express Line)', [7, 12], 7.51, 23.53),
  ],
  CA: [
    line('GD-EMS', [5, 18], [21.89, 500], [9.73, 500], 2.6, { divisor: 0 }),
    line('Canada HD Line', [7, 18], [7.14, 500], [3.3, 200], 6.49),
    line('Canada Sea Packet-F', [35, 45], [17.84, 1000], [9.24, 1000], 2.44, {
      divisor: 6000,
    }),
    line('UPS(HK)-X', [5, 10], [40.53, 500], [6.49, 500], 3.74, {
      divisor: 5000,
    }),
  ],
  AU: [
    line('Sea Freight Routes', [25, 35], [2.32, 1000], [2.68, 1000], 17.51, {
      divisor: 6000,
      max: 22000,
    }),
    line('GD-EMS', [6, 20], [19.81, 500], [5.52, 500], 1.3, { divisor: 0 }),
    line('Australia Special Line -B', [7, 10], [2.57, 100], [1.31, 100], 4.55, {
      min: 2000,
    }),
    line('AU-EXPRESS', [3, 15], [3.57, 100], [1.52, 100], 6.17),
  ],
  RU: [
    line('EUB', [15, 20], [3.08, 50], [0.65, 50], 1.3, {
      divisor: 0,
      max: 2000,
    }),
    line('GD-EMS', [15, 20], [25.04, 500], [7.55, 500], 2.6, { divisor: 0 }),
    line('GD-E-EMS', [16, 28], [22.15, 100], [1.08, 100], 2.6, {
      divisor: 6000,
    }),
    line('E-EMS', [7, 10], [25.29, 50], [0.64, 50], 1.3, { divisor: 6000 }),
  ],
}

export const SHIPPING_COUNTRIES = Object.keys(SHIPPING_LINES)
export const DEFAULT_COUNTRY = 'US'

/** Parcel weights the estimator covers, in grams. */
export const MIN_WEIGHT = 500
export const MAX_WEIGHT = 15000

/**
 * What two real parcels to Belgium looked like (December 2026: 8.15 kg and
 * 10.91 kg): 8.5 and 8.6 cm³ per gram, ¥10 packaging, and insurance at 5.5 to
 * 7% of the shipping. Before discounts they cost €205.38 and €211.88: 1.45 and
 * 1.16 times the cheapest line here, so the page shows a range instead of one
 * price. After coupons and VIP discount: €170.60 and €178.34 (16 to 17% less).
 * A percentage coupon there came off everything but the insurance.
 */
const CM3_PER_GRAM = 8.5
const PACKAGING_USD = 1.62
const INSURANCE = 0.06
const HIGH = 1.45

/** The code visitors can use, and what it takes off (see also lib/i18n.ts, coupon codes). */
export const SHIPPING_CODE = 'Fashionsea'
const CODE_OFF = 0.2

export type ShippingQuote = {
  name: string
  days: [number, number]
  /** With the code. */ usd: number
  /** Without it. */ full: number
}

/** Weight a line charges for, in grams: the real weight, or the size if that counts for more. */
function chargedGrams(l: ShippingLine, grams: number): number {
  return l.divisor ? Math.max(grams, Math.round((grams * CM3_PER_GRAM * 1000) / l.divisor)) : grams
}

/** What every line that takes this parcel would cost in total (packaging and insurance too), cheapest first. */
export function shippingQuotes(country: string, grams: number): ShippingQuote[] {
  return (SHIPPING_LINES[country] ?? [])
    .map((l) => ({ l, g: chargedGrams(l, grams) }))
    .filter(({ l, g }) => g >= (l.min ?? 0) && g <= (l.max ?? Infinity))
    .map(({ l, g }) => {
      const shipping = l.first.usd + Math.ceil(Math.max(0, g - l.first.g) / l.next.g) * l.next.usd + l.fees
      const insurance = shipping * INSURANCE
      const full = shipping + PACKAGING_USD + insurance
      return {
        name: l.name,
        days: l.days,
        usd: full - (shipping + PACKAGING_USD) * CODE_OFF,
        full,
      }
    })
    .sort((a, b) => a.usd - b.usd)
}

export type ShippingRange = { usd: [number, number]; full: [number, number] }

/** The total to count on, with and without the code: from the cheapest line up to what a parcel can really end up costing. */
export function shippingRange(quotes: ShippingQuote[]): ShippingRange | null {
  if (!quotes.length) return null
  const { usd, full } = quotes[0]
  return { usd: [usd, usd * HIGH], full: [full, full * HIGH] }
}

/** Typical weight of one item per category, in grams, without a shoe box. Our own estimates. */
const CATEGORY_GRAMS: Record<string, number> = {
  'T-SHIRTS': 250,
  LONGSLEEVES: 300,
  TANKTOPS: 180,
  SHIRTS: 300,
  JERSEYS: 250,
  HOODIES: 800,
  'ZIP-UPS': 850,
  SWEATS: 700,
  SWEATERS: 600,
  JACKETS: 1000,
  COATS: 1400,
  PANTS: 700,
  SWEATPANTS: 600,
  SHORTS: 350,
  BOXERS: 100,
  SETS: 1200,
  SHOES: 1100,
  BOOTS: 1600,
  SLIDES: 600,
  BELTS: 250,
  CAPS: 120,
  HATS: 120,
  SCARVES: 200,
  GLOVES: 120,
  BAGS: 900,
  BACKPACKS: 900,
  JEWELLERY: 80,
  ACCESSORIES: 200,
  TECH: 400,
  FIGURES: 500,
  PLUSHIES: 400,
  'ROOM DECOR': 700,
  TCG: 200,
}
const OTHER_GRAMS = 500
/** Bags, tape and box on top of the items themselves. */
const PACKAGING = 1.1

export function categoryGrams(category: string): number {
  return CATEGORY_GRAMS[category] ?? OTHER_GRAMS
}

/** Whether we have a weight for this category (an address can hold anything). */
export function hasCategoryWeight(category: string): boolean {
  return Object.hasOwn(CATEGORY_GRAMS, category)
}

/** Estimated parcel weight for some items, packaging included. */
export function parcelGrams(items: { category: Product['category']; quantity: number }[]): number {
  return Math.round(items.reduce((sum, i) => sum + categoryGrams(i.category) * i.quantity, 0) * PACKAGING)
}
