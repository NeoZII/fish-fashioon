import { Vote } from 'lucide-react'

/** One wrapped present, drawn in code: no image to download. */
function Present({ box, side, ribbon, className }: { box: string; side: string; ribbon: string; className: string }) {
  return (
    <svg viewBox="0 0 64 72" className={`absolute drop-shadow-[0_5px_8px_rgb(0_0_0/0.45)] ${className}`}>
      <path d="M32 21C24 4 7 6 11 15c2 5 12 6 21 6Zm0 0c8-17 25-15 21-6-2 5-12 6-21 6Z" fill={ribbon} />
      <path d="M32 21c-6-9-15-10-14-6 1 3 7 5 14 6Zm0 0c6-9 15-10 14-6-1 3-7 5-14 6Z" fill={side} />
      <path d="M6 32h52v36a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" fill={box} />
      <path d="M6 32h52v5H6Z" fill={side} />
      <path d="M4 21h56a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Z" fill={box} />
      <path d="M26 21h12v50H26Z" fill={ribbon} />
      <path d="M27 18h10v7H27Z" fill={ribbon} stroke={side} strokeWidth="1.5" />
    </svg>
  )
}

/** Pile of presents next to Community Hub while the Christmas gift event runs. */
export function GiftPile() {
  return (
    <span aria-hidden className="relative block aspect-[122/98] w-[clamp(84px,31vw,122px)] shrink-0 md:w-[168px] short:w-[136px]">
      <Present box="#00a6c8" side="#007a96" ribbon="#ffffff" className="left-0 top-[26%] w-[42%] -rotate-6" />
      <Present box="#f4fafc" side="#cfdfe4" ribbon="#00a6c8" className="right-0 top-[22%] w-[44%] rotate-6" />
      <Present box="var(--destructive)" side="#8f0a20" ribbon="#ffffff" className="left-[24%] top-0 w-[56%]" />
    </span>
  )
}

/** Ballot cards next to Community Hub when no event runs. */
export function VoteCards() {
  return (
    <span aria-hidden className="relative block aspect-[110/86] w-[clamp(80px,28vw,110px)] shrink-0 md:w-[164px] short:w-[130px]">
      {['left-[36%] top-[8%] rotate-12 bg-[#b5ecfa]', 'left-[18%] top-0 rotate-2 bg-[#d9f6fd]', 'left-0 top-[8%] -rotate-[8deg] bg-white'].map((c) => (
        <span
          key={c}
          className={`absolute grid h-[85%] w-[53%] place-items-center text-black shadow-[0_4px_14px_rgb(0_0_0/0.6)] ${c}`}
        >
          <Vote className="size-1/2" />
        </span>
      ))}
    </span>
  )
}
