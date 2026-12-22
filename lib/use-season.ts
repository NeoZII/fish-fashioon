'use client'

import { useSyncExternalStore } from 'react'
import { currentSeason, type Season } from './season'

const subscribe = () => () => {}

/**
 * The season today. While the page starts up it uses the one the server wrote
 * into <html data-season> (that HTML can be up to an hour old), so server and
 * browser agree; right after that it follows the visitor's clock.
 */
export function useSeason(): Season {
  return useSyncExternalStore(
    subscribe,
    () => currentSeason(),
    () => {
      const written = typeof document === 'undefined' ? undefined : document.documentElement.dataset.season
      return (written as Season | undefined) ?? currentSeason()
    },
  )
}
