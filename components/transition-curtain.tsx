/** Closing over the old section, or opening on the new one. */
export type CurtainPhase = 'cover' | 'open'

/** How long each phase takes, the last panel included (see .curtain-* in app/globals.css). */
export const CURTAIN_MS: Record<CurtainPhase, number> = { cover: 310, open: 380 }

const PANELS = [
  { color: 'var(--background)' },
  { color: 'var(--primary)', clip: 'polygon(0 0, 100% 0, 94% 100%, 6% 100%)' },
  { color: 'var(--secondary)', clip: 'polygon(6% 0, 100% 0, 100% 100%, 0 100%)' },
  { color: 'var(--foreground)', clip: 'polygon(0 0, 94% 0, 100% 100%, 0 100%)' },
]

/** Pure CSS, so it stays smooth while the next section is being drawn. */
export function TransitionCurtain({ phase }: { phase: CurtainPhase | null }) {
  if (!phase) return null
  return (
    <div aria-hidden className={`curtain-${phase} fixed inset-0 z-[100]`}>
      {PANELS.map(({ color, clip }, i) => (
        <div
          key={color}
          className="curtain-panel absolute inset-0"
          style={{
            background: color,
            clipPath: clip,
            animationDelay: `${(phase === 'cover' ? i : PANELS.length - 1 - i) * 30}ms`,
          }}
        />
      ))}
      <span className="curtain-name absolute inset-0 flex items-center justify-center font-display text-4xl italic tracking-widest text-background md:text-7xl">
        FashionSea
      </span>
    </div>
  )
}
