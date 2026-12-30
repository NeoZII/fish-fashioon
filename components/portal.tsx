'use client'

import { type ReactNode, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * Renders a pop-up at the end of <body>. Inside a page's <main> it would end up
 * under the header and the phone's bottom bar, whatever its z-index.
 */
export function Portal({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return ready ? createPortal(children, document.body) : null
}
