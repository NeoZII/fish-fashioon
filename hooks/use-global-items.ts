'use client'

import { useEffect, useState } from 'react'
import { type Product } from '@/lib/data'
import { trustCatalogue } from '@/lib/clean-catalogue'
import { CATALOGUE_ENDPOINT } from '@/lib/catalogue-endpoint'
import { FX_HEADER } from '@/lib/money'
import { setRates } from '@/lib/prefs'

/** Abort a single attempt after this long so loading can never hang. */
const ATTEMPT_TIMEOUT_MS = 15000
/** Waits between attempts when the endpoint is slow or temporarily empty. */
const RETRY_DELAYS_MS = [1500, 4000, 8000]
/** After those: keep trying, so a page opened without a connection fills itself in. */
const RETRY_LATER_MS = 20000

/** Keys written by older versions of the site (up to ~1.5 MB each). */
const LEGACY_CACHE_KEYS = ['fishfashion:catalogue:v1', 'fishfashion:catalogue:v2']

function clearLegacyCache() {
  try {
    for (const key of LEGACY_CACHE_KEYS) window.localStorage.removeItem(key)
  } catch {
    // Storage can be unavailable (private mode, blocked cookies): nothing to do.
  }
}

/** The catalogue as last downloaded in this tab: pages opened later show it at once. */
let memory: { items: Product[]; at: number } | null = null
/** How old that copy may be before it is downloaded again in the background. */
const MEMORY_FRESH_MS = 5 * 60_000

async function fetchOnce(signal: AbortSignal): Promise<Product[]> {
  // Same URL and credentials mode as the <link rel="preload"> emitted by the
  // page, so the browser hands this call the already-downloading response.
  const res = await fetch(CATALOGUE_ENDPOINT, { signal, credentials: 'same-origin' })
  if (!res.ok) throw new Error(`Catalogue responded ${res.status}`)
  try {
    setRates(JSON.parse(res.headers.get(FX_HEADER) || 'null'))
  } catch {
    // Missing/garbled rates header: keep the fallback rates.
  }
  return trustCatalogue(await res.json())
}

/**
 * Loads the catalogue on the client.
 *
 * The page HTML no longer carries the catalogue; it arrives from the
 * edge-cached /api/catalogue (preloaded by the page) while the menu animates.
 * Grids show their loading screen only if someone opens one before it lands.
 * Repeat visits are served from the browser's HTTP cache, so the old 1.5 MB
 * localStorage copy is no longer needed and is cleared.
 */
export function useGlobalItems() {
  const [globalItems, setGlobalItems] = useState<Product[]>(() => memory?.items ?? [])
  const [loading, setLoading] = useState(() => !memory)

  useEffect(() => {
    clearLegacyCache()
    if (memory && Date.now() - memory.at < MEMORY_FRESH_MS) return

    const shown = memory !== null
    let active = true
    let retryTimer: ReturnType<typeof setTimeout> | undefined

    async function load(attempt: number) {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS)
      try {
        const items = await fetchOnce(controller.signal)
        if (!items.length) throw new Error('Catalogue was empty')
        memory = { items, at: Date.now() }
        // A copy already on screen stays: swapping it would reorder the grid
        // and lose the visitor's place. The next page gets the new one.
        if (active && !shown) {
          setGlobalItems(items)
          setLoading(false)
        }
      } catch (err) {
        if (!active) return
        if (attempt === RETRY_DELAYS_MS.length) console.warn('Catalogue failed to load after retries:', err)
        // `loading` stays on: products already in the HTML stay on screen, and
        // nobody reads "nothing here yet" because their connection dropped.
        retryTimer = setTimeout(() => load(attempt + 1), RETRY_DELAYS_MS[attempt] ?? RETRY_LATER_MS)
      } finally {
        clearTimeout(timeout)
      }
    }

    load(0)
    return () => {
      active = false
      clearTimeout(retryTimer)
      // A download under way may finish: the next page uses it (see `memory`).
    }
  }, [])

  return { globalItems, loading }
}
