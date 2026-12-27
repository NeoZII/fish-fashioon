import type { Product } from './data'

/**
 * Rough shipping costs per country, copied from Kakobuy's own estimator
 * (https://www.kakobuy.com/tools/estimate). Prices are in US dollars, before
 * coupons. A line costs `first` for its first grams, then `next` for every
 * started step after that, plus fixed `fees` (carrier, fuel, operation).
 *
 * To update: look the country up in Kakobuy's estimator, open "See Details" on
 * a line, copy its numbers here and change RATES_CHECKED.
 */
export const RATES_CHECKED = '2026-12-26'
export const KAKOBUY_ESTIMATOR = 'https://www.kakobuy.com/tools/estimate'

type Step = { usd: number; g: number }
export type ShippingLine = {
  name: string
  /** Transit time in days, as Kakobuy lists it. */
  days: [number, number]
  first: Step
  next: Step
  fees: number
  /** Weight limits in grams, where the line has them. */
  min?: number
  max?: number
}

const line = (
  name: string,
  days: [number, number],
  first: [number, number],
  next: [number, number],
  fees: number,
  limits: { min?: number; max?: number } = {},
): ShippingLine => ({
  name,
  days,
  first: { usd: first[0], g: first[1] },
  next: { usd: next[0], g: next[1] },
  fees,
  ...limits,
})

/** Same step price for the first and following 500 g, as on most EU lines. */
const eu = (name: string, days: [number, number], per500: number, fees: number, max?: number) =>
  line(name, days, [per500, 500], [per500, 500], fees, max ? { max } : {})

export const SHIPPING_LINES: Record<string, ShippingLine[]> = {
  US: [
    line('UPS Duty-Free', [2, 6], [23.91, 500], [9.28, 500], 6.17, { min: 2000 }),
    line('USPS Tax-Free Line', [7, 13], [15.31, 500], [6.13, 200], 5.68),
    line('CN-EMS duty-free route', [5, 17], [37.79, 500], [8.86, 500], 2.93),
    line('EUB', [15, 25], [4.87, 1], [1.46, 50], 5.36, { max: 3000 }),
  ],
  GB: [
    line('UK Air Freight Direct Line (Economy)', [6, 12], [7.11, 500], [2.16, 200], 4.06),
    line('UK Line-B', [5, 12], [6.3, 500], [7.71, 500], 5.36),
    line('GD-EMS', [6, 15], [14.7, 500], [6.39, 500], 1.3),
  ],
  DE: [
    eu('Europe DHL Line (Express Line)', [8, 12], 7.51, 8.12),
    eu('Europe Tariffless Line -K', [7, 12], 7.51, 9.09),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 6.75, 12.5),
  ],
  FR: [
    eu('Europe Tariffless Line -K', [5, 15], 7.78, 11.04, 10000),
    eu('Europe DHL Small Parcel (Economy)', [10, 25], 7.23, 17.2, 10000),
    eu('Europe DHL Line (Express Line)', [8, 12], 7.78, 17.05),
  ],
  BE: [
    eu('Europe Tariffless Line -K', [7, 15], 7.51, 11.04, 10000),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 6.99, 15.58),
    eu('Europe DHL Line (Express Line)', [8, 12], 7.51, 15.75),
  ],
  NL: [
    eu('Europe Tariffless Line -K', [7, 15], 7.64, 11.04, 10000),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 6.99, 15.26),
    eu('Europe DHL Line (Express Line)', [8, 12], 7.38, 15.59),
  ],
  PL: [
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 6.99, 15.74),
    eu('Europe Tariffless Line -K', [7, 15], 7.64, 14.29, 10000),
    eu('Europe DHL Line (Express Line)', [8, 14], 7.64, 14.45),
  ],
  ES: [
    eu('Europe Tariffless Line -K', [9, 15], 7.64, 11.04, 10000),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 7.23, 17.85),
    line('Spain CTT Line', [7, 15], [8.2, 500], [3.61, 200], 9.91, { max: 3000 }),
    eu('Europe DHL Line (Express Line)', [8, 18], 7.64, 17.86),
  ],
  IT: [
    eu('Europe Tariffless Line -K', [7, 15], 7.78, 11.04, 10000),
    eu('Europe DHL Small Parcel (Economy)', [13, 17], 7.11, 17.85),
    eu('Europe DHL Line (Express Line)', [8, 12], 7.51, 18.67),
  ],
  SE: [
    eu('Europe Tariffless Line -K', [8, 12], 7.51, 11.04),
    eu('Europe DHL Line (Express Line)', [7, 12], 7.51, 23.54),
  ],
  CA: [
    line('Canada HD Line', [7, 18], [7.14, 500], [3.31, 200], 6.5),
    line('Canada HG Line-S', [7, 15], [12.98, 500], [8.28, 500], 6.17),
    line('Canada Sea Packet-F', [35, 45], [17.85, 1000], [9.25, 1000], 2.44),
    line('UPS(HK)-X', [5, 10], [40.56, 500], [6.49, 500], 3.74),
  ],
  AU: [
    line('Sea Freight Routes', [25, 35], [2.32, 1000], [2.68, 1000], 17.53),
    line('Australia Special Line -B', [7, 10], [2.57, 100], [1.31, 100], 4.55, { min: 3000 }),
    line('AU-EXPRESS', [3, 15], [3.57, 100], [1.52, 100], 6.17),
    line('GD-EMS', [6, 20], [19.83, 500], [5.52, 500], 1.3),
  ],
  RU: [
    line('EUB', [15, 20], [3.09, 50], [0.65, 50], 1.3, { max: 2000 }),
    line('GD-E-EMS', [16, 28], [22.16, 100], [1.08, 100], 2.6),
    line('E-EMS', [7, 10], [25.31, 50], [0.64, 50], 1.3),
    line('GD-EMS', [15, 20], [25.06, 500], [7.55, 500], 2.6),
  ],
}

export const SHIPPING_COUNTRIES = Object.keys(SHIPPING_LINES)
export const DEFAULT_COUNTRY = 'US'

/** Parcel weights the estimator covers, in grams. */
export const MIN_WEIGHT = 500
export const MAX_WEIGHT = 10000

export type ShippingQuote = { name: string; days: [number, number]; usd: number }

/** What every line that takes this weight would cost, cheapest first. */
export function shippingQuotes(country: string, grams: number): ShippingQuote[] {
  return (SHIPPING_LINES[country] ?? [])
    .filter((l) => grams >= (l.min ?? 0) && grams <= (l.max ?? Infinity))
    .map((l) => ({
      name: l.name,
      days: l.days,
      usd: l.first.usd + Math.ceil(Math.max(0, grams - l.first.g) / l.next.g) * l.next.usd + l.fees,
    }))
    .sort((a, b) => a.usd - b.usd)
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
