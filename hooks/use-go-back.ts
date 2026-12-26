'use client'

import { useRouter } from 'next/navigation'
import { useCallback } from 'react'
import { isLandingPage } from '@/components/landing-tracker'

/** Back to the previous page on our site, or to `fallback` for people who landed here from a link. */
export function useGoBack(fallback: string) {
  const router = useRouter()
  return useCallback(() => {
    if (isLandingPage()) router.push(fallback)
    else router.back()
  }, [router, fallback])
}
