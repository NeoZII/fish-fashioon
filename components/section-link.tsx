'use client'

import Link from 'next/link'
import type { ComponentProps } from 'react'
import type { ViewId } from '@/lib/data'
import { VIEW_PATHS } from '@/lib/sections'

/** Sent to <Experience>, which cancels it when it opens the section itself. */
export const OPEN_SECTION_EVENT = 'fs:open-section'

/**
 * Link to a section that also works outside <Experience> (e.g. in a pop-up of
 * the root layout). With <Experience> on the page the section opens in place;
 * otherwise it is a normal link.
 */
export function SectionLink({ view, onClick, ...rest }: Omit<ComponentProps<typeof Link>, 'href'> & { view: ViewId }) {
  return (
    <Link
      {...rest}
      href={VIEW_PATHS[view]}
      onClick={(e) => {
        onClick?.(e)
        // New-tab and other special clicks stay normal links.
        if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        const handled = !window.dispatchEvent(new CustomEvent<ViewId>(OPEN_SECTION_EVENT, { detail: view, cancelable: true }))
        if (handled) e.preventDefault()
      }}
    />
  )
}
