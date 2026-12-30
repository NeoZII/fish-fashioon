// The weekly selection: which pieces come first this week. Everyone sees the same ones, and it changes by itself
// on Monday (UTC). Nothing is stored or fetched: it follows from the date and the list of pieces.
import {chance} from './fit.js';
const MOST = 40, SMALL = 24, WEEKS = 25; // pieces per section in one week. A small section shows all of its pieces, a huge one shows more than MOST so that everything had its turn within half a year.
export const week = (now = Date.now()) => Math.floor((Math.floor(now / 864e5) + 3) / 7); // 1 January 1970 was a Thursday
// A section is one shuffled deck in a circle, and each week takes the next cards. So no piece is there two weeks in
// a row, every piece gets its turn, and the same pieces rarely come back together.
export function weekly(pieces, w = week()) {
  const n = pieces.length; if (n <= SMALL) return pieces;
  const size = Math.floor(n / Math.min(WEEKS, Math.max(2, Math.ceil(n / MOST)))), from = w * size % n;
  const deck = pieces.map(p => [chance(3, +p.id), p]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id).map(x => x[1]);
  return [...deck, ...deck].slice(from, from + size);
}
