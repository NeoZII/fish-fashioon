import { brandName } from './brand-path'
import type { Product } from './data'
import { itemPath } from './item-key'
import { parsePrice } from './price'
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from './site'

/** WebSite + Organization data for the home page. */
export function siteJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: SITE_URL,
        logo: `${SITE_URL}/icon.png`,
      },
    ],
  }
}

/** "$37.00" / "$1,299" -> "37.00" / "1299"; null when there is no usable number. */
function usdAmount(raw: string): string | null {
  const { usd } = parsePrice(raw)
  if (!usd.startsWith('$')) return null
  const num = usd.slice(1).replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.')
  const value = Number.parseFloat(num)
  return Number.isFinite(value) && value > 0 ? value.toFixed(2) : null
}

/** Product data for an item page, so search results can show photo, brand and price. */
export function productJsonLd(item: Product): Record<string, unknown> {
  const url = `${SITE_URL}${itemPath(item)}`
  const price = usdAmount(item.price)
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: item.title,
    url,
    ...(item.image ? { image: [item.image] } : {}),
    ...(brandName(item) ? { brand: { '@type': 'Brand', name: brandName(item) } } : {}),
    ...(item.category ? { category: item.category } : {}),
    ...(price
      ? {
          offers: {
            '@type': 'Offer',
            url,
            price,
            priceCurrency: 'USD',
            availability: 'https://schema.org/InStock',
            ...(item.seller ? { seller: { '@type': 'Organization', name: item.seller } } : {}),
          },
        }
      : {}),
  }
}

/**
 * A brand or seller page as a collection: its name, address and up to 24 of
 * its newest items, so search engines see what the page lists before any
 * script runs.
 */
function collectionJsonLd(
  about: { '@type': 'Brand' | 'Organization'; name: string },
  path: string,
  description: string,
  items: Product[],
): Record<string, unknown> {
  const url = `${SITE_URL}${path}`
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${about.name} · ${SITE_NAME}`,
    url,
    description,
    isPartOf: { '@id': `${SITE_URL}/#website` },
    about,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: items.length,
      itemListElement: items.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE_URL}${itemPath(item)}`,
        name: item.title,
      })),
    },
  }
}

export function brandJsonLd(brand: string, path: string, description: string, items: Product[]) {
  return collectionJsonLd({ '@type': 'Brand', name: brand }, path, description, items)
}

export function sellerJsonLd(seller: string, path: string, description: string, items: Product[]) {
  return collectionJsonLd({ '@type': 'Organization', name: seller }, path, description, items)
}

/** Questions and answers of the FAQ page. */
export function faqJsonLd(items: { q: string; a: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}
