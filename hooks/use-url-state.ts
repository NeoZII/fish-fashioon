'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** Pages whose address may hold a view's search and filters (an item can be open over it, with its own address). */
export const LATEST_URL = /^\/latest\/?$/
export const TRENDING_URL = /^\/trending\/?$/
export const ARCHIVE_URL = /^\/(all\/?$|brand\/)/
export const SELLERS_URL = /^\/sellers\/?$/
export const SELLER_URL = /^\/seller\//

const read = (name: string) => new URLSearchParams(window.location.search).get(name)

function write(name: string, value: string | null) {
  const url = new URL(window.location.href)
  if (value) url.searchParams.set(name, value)
  else url.searchParams.delete(name)
  if (url.href !== window.location.href) window.history.replaceState(null, '', url.pathname + url.search)
}

/**
 * useState for a search or filter, kept in the address (/all?q=boots) so it is
 * still there after Back, a refresh, or on a shared link. The first render uses
 * `empty`, like the server's HTML; the address is read before anything shows.
 */
export function useUrlState(name: string, page: RegExp, empty = 'ALL'): [string, (value: string) => void] {
  const [value, setValue] = useState(empty)

  useLayoutEffect(() => {
    const sync = () => {
      if (page.test(window.location.pathname)) setValue(read(name) ?? empty)
    }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [name, page, empty])

  const set = useCallback(
    (next: string) => {
      setValue(next)
      if (page.test(window.location.pathname)) write(name, next === empty ? null : next)
    },
    [name, page, empty],
  )
  return [value, set]
}

/** Search text typed into a box, handed on once the typing pauses. */
export function useDraft(value: string, onChange: (value: string) => void, delay: number) {
  const [draft, setDraft] = useState(value)
  const waiting = useRef<{ timer: number; text: string } | null>(null)

  const flush = useCallback(() => {
    if (!waiting.current) return
    window.clearTimeout(waiting.current.timer)
    const { text } = waiting.current
    waiting.current = null
    onChange(text.trim())
  }, [onChange])

  const type = (text: string) => {
    setDraft(text)
    window.clearTimeout(waiting.current?.timer)
    waiting.current = { text, timer: window.setTimeout(flush, delay) }
  }

  // Changed from outside (Back, or a link with a search in it).
  useEffect(() => {
    if (!waiting.current) setDraft((d) => (d.trim() === value ? d : value))
  }, [value])
  useEffect(() => () => window.clearTimeout(waiting.current?.timer), [])

  return { draft, type, flush }
}
