'use client'

import { useSyncExternalStore } from 'react'

/** "Win your wishlist" in the Discord: entries close on 31 December at 20:00 in Brussels. */
const ENDS = Date.parse('2026-12-31T20:00:00+01:00')

/** Looks again when the event ends, for pages left open. */
function subscribe(onChange: () => void) {
  const left = ENDS - Date.now()
  if (left <= 0) return () => {}
  const id = window.setTimeout(onChange, Math.min(left + 1000, 2 ** 31 - 1))
  return () => window.clearTimeout(id)
}

const isOn = () => Date.now() < ENDS

/** Id of the event's tile on the Community Hub. */
export const WISHLIST_TILE_ID = 'wishlist-event'

/**
 * Whether the event is running. While the page starts up it goes by the HTML
 * from the server (up to an hour old), so server and browser agree; right
 * after that it follows the visitor's clock.
 */
export function useWishlistEvent(): boolean {
  return useSyncExternalStore(subscribe, isOn, () =>
    typeof document === 'undefined' ? isOn() : document.getElementById(WISHLIST_TILE_ID) !== null,
  )
}
