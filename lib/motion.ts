/**
 * Devices that get the calm version of the site (no movement, short fades only).
 * Phones and tablets follow their own "reduce motion" setting. Computers always
 * get the animations: Windows PCs often have "Animation effects" switched off
 * for speed, and the site looked frozen there.
 * Same rule in CSS: the `motion-safe` variant and the media queries in app/globals.css.
 */
const CALM = '(prefers-reduced-motion: reduce) and (pointer: coarse)'

export const prefersCalm = () => window.matchMedia(CALM).matches
