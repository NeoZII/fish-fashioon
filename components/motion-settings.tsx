'use client'

import { MotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'

/** Visitors whose device asks for less motion get fades only, no movement. */
export function MotionSettings({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
