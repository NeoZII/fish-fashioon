'use client'

import Link, { useLinkStatus } from 'next/link'
import { useRouter } from 'next/navigation'
import { createContext, useContext, useRef, type ComponentProps } from 'react'
import { createPortal } from 'react-dom'

/**
 * Opens an item or seller page on the spot, from the catalogue already in the
 * browser. Returns false when it can't (then the link works as usual).
 * Provided by <Experience>.
 */
export const OpenPageContext = createContext<((href: string) => boolean) | null>(null)

/** A resting mouse is about to click: fetch the page then. */
const HOVER_MS = 80

type Props = Omit<ComponentProps<typeof Link>, 'href' | 'prefetch'> & { href: string }

/**
 * Link to an item, seller or brand page. Opens at once when the browser has
 * the data; otherwise it is a normal link that shows it is working.
 */
export function PageLink({ href, onClick, children, ...rest }: Props) {
  const open = useContext(OpenPageContext)
  const router = useRouter()
  const timer = useRef<number | undefined>(undefined)

  return (
    <Link
      {...rest}
      href={href}
      prefetch={false}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse' || (open && !href.startsWith('/brand/'))) return
        timer.current = window.setTimeout(() => router.prefetch(href), HOVER_MS)
      }}
      onPointerLeave={() => window.clearTimeout(timer.current)}
      onClick={(e) => {
        onClick?.(e)
        // New-tab and other special clicks stay normal links.
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        if (open?.(href)) e.preventDefault()
      }}
    >
      {children}
      <Pending />
    </Link>
  )
}

/** Thin bar at the top of the screen while the next page is on its way (appears after a moment, see globals.css). */
export function Pending() {
  const { pending } = useLinkStatus()
  // In <body>: inside a moving card, "fixed" would mean the top of that card.
  return pending ? createPortal(<span className="page-pending" aria-hidden />, document.body) : null
}
