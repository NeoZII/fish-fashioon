'use client'

import { MotionConfig } from 'framer-motion'
import { type ReactNode, useState } from 'react'
import { prefersCalm } from '@/lib/motion'

/** Phones that ask for less motion get fades only, no movement (see lib/motion.ts). */
export function MotionSettings({ children }: { children: ReactNode }) {
  // Read before the first animation mounts: framer-motion looks at it only then.
  // It changes no HTML, so the server and the browser may differ.
  const [calm] = useState(() => typeof window !== 'undefined' && prefersCalm())
  return <MotionConfig reducedMotion={calm ? 'always' : 'never'}>{children}</MotionConfig>
}
