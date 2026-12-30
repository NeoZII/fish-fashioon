'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { ComponentProps } from 'react'
import { Pending } from '@/components/page-link'

/**
 * A link that starts loading its page when someone is about to open it (pointer
 * over it, finger down, keyboard focus) instead of for every link on screen.
 */
export function IntentLink({ href, children, ...props }: Omit<ComponentProps<typeof Link>, 'href' | 'prefetch'> & { href: string }) {
  const router = useRouter()
  const warm = () => router.prefetch(href)
  return (
    <Link href={href} prefetch={false} onPointerEnter={warm} onTouchStart={warm} onFocus={warm} {...props}>
      {children}
      <Pending />
    </Link>
  )
}
