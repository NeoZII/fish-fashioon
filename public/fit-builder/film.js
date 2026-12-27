// Formats: the same fits, told in another way. film(st) gives the slideshow as it plays; the fits themselves stay as they were made.
import {RATIOS, frame, isBit} from './fit.js';
import {shade} from './draw.js';
export const FORMATS = ['show', 'versus', 'build', 'rank'];
const plain = L => ['solid', 'grad'].includes(L.bg);

// Two fits in one picture: one above the other on a tall video, next to each other on a wide one
function pair(a, b, n, ratio) {
  const [W, H] = RATIOS[ratio], tall = ratio === '9:16', L = {...a.L, name: false, total: false, tags: false, cap: ''}, F = frame(ratio, L), top = tall ? 200 : 0, end = tall ? F.end + 10 : H, mid = tall ? (top + end) / 2 : W / 2;
  const half = q => tall ? {x: W / 2 + 70, y: q ? (mid + end) / 2 + 6 : (top + mid) / 2, w: W - 240, h: (end - top) / 2 - 56} : {x: W * (q ? .75 : .25), y: H / 2 - 10, w: W / 2 - 40, h: H - 250};
  const place = (f, q) => { const R = half(q), z = Math.min(R.w / 800, R.h / 1000) * (tall ? 1.06 : 1); return f.items.map(i => ({...i, x: (R.x + (i.x - 400) * z - F.ox) / F.s, y: (R.y + (i.y - 500) * z - F.oy) / F.s, w: i.w * z / F.s, z: i.z + q * 100})); };
  if (plain(a.L) && plain(b.L)) L.split = {c: b.L.c === a.L.c ? shade(b.L.c) : b.L.c, tall, mid}; else L.split = {tall, mid};
  return {...a, name: '', items: [...place(a, 0), ...place(b, 1)], L, vs: {from: n, fits: [a, b], spots: [half(0), half(1)]}};
}
export function film(st) {
  const f = st.format || 'show'; if (f === 'show') return st;
  if (f === 'rank') return {...st, src: st, fits: st.fits.map((x, n) => ({...x, L: {...x.L, name: x.L.name && !!x.name && !/^\S+ \d+$/.test(x.name), cap: '#' + (st.fits.length - n) + (x.L.cap ? '  ' + x.L.cap : '')}}))};
  if (f === 'build') return {...st, src: st, steps: true, pace: Math.ceil(2.8 / st.pace - .01) * st.pace, fits: st.fits.map(x => ({...x, m: 'layers', items: x.items.map(({m, ...i}) => i)}))}; // whole times the pace, so it stays on the beat
  const fits = []; for (let n = 0; n < st.fits.length; n += 2) fits.push(st.fits[n + 1] ? pair(st.fits[n], st.fits[n + 1], n, st.ratio) : st.fits[n]);
  return {...st, src: st, fits, pace: Math.max(st.pace, Math.ceil(1.8 / st.pace - .01) * st.pace)};
}
// Which moment of the film shows fit n
export const momentOf = (st, n) => st.format === 'versus' ? n >> 1 : n;
export const dressOrder = ['bottom', 'top', 'outer', 'shoes', 'head', 'extra', 'own'];
export const nowOn = (items, pieces) => items.filter(i => !isBit(i.id)).sort((a, b) => dressOrder.indexOf(pieces[a.id].s) - dressOrder.indexOf(pieces[b.id].s) || a.z - b.z);
