import type { Metadata } from 'next'
import { NotFoundView } from '@/components/not-found-view'
import { SITE_NAME } from '@/lib/site'

export const metadata: Metadata = { title: `Page not found · ${SITE_NAME}`, robots: { index: false } }

/** Unknown addresses. Removed items, weeks and lists have their own pages. */
export default function NotFound() {
  return <NotFoundView />
}
