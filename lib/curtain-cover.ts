/**
 * True while the curtain covers a section that is being put on screen. Its
 * content then appears without its own entrance: nobody would see it, and all
 * those animations at once make the curtain stutter.
 */
let covering = false

export const curtainCovers = () => covering

export function setCurtainCovers(value: boolean) {
  covering = value
}
