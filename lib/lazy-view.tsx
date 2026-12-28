'use client'

import { type ComponentType, useState } from 'react'

/**
 * A section whose code loads on demand. `Page` is the next/dynamic version,
 * used when the server already sent this section's HTML. Once `load()` has
 * finished, the section renders directly, without an empty frame first.
 */
export function lazyView<P extends object>(Page: ComponentType<P>, get: () => Promise<ComponentType<P>>) {
  let Loaded: ComponentType<P> | undefined
  function View(props: P) {
    const [Component] = useState<ComponentType<P>>(() => Loaded ?? Page)
    return <Component {...props} />
  }
  return {
    View,
    load: async () => {
      Loaded ??= await get()
    },
  }
}
