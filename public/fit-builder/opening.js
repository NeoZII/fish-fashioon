// The opening and the ending: the first and last seconds of a video, or the first and last picture of a slideshow.
import {INK, RATIOS, FONT, canvas, draw, background, inkOn} from './draw.js';
import {frame, isBit, chance} from './fit.js';
import {face, lead, letter} from './words.js';
import {SITE} from './site.js';
import {t as say} from './text.js';
import {c01, POP, LAND, GLIDE} from './ease.js';

export const OPEN = {on: true, line: 'under', text: '', look: 'pieces', fx: 'words', by: true, secs: 1.8};
// Every post closes with the same words. Only how they look and move can be changed.
export const END = {look: 'cards', fx: 'words', secs: 1.8};
export const LOOKS = ['pieces', 'cards', 'over', 'wall', 'plain'], FX = ['words', 'type', 'slam', 'bounce', 'glitch', 'still'];
export const STILL = 1.15; // from here on nothing moves
// Ready lines, by subject. The words are in text.js. {n} is the number of fits and {m} a price all of them stay under.
export const LINES = {
  money: ['under', 'nothingOver', 'dressWell', 'looksMore', 'budget'],
  best: ['coldest', 'coldWeek', 'tooHard', 'tomorrow', 'notSeen', 'pov', 'saveThis'],
  ask: ['which', 'rate', 'pickOne', 'cop', 'honest', 'nextFit'],
  style: ['black', 'baggy', 'grunge', 'y2k', 'vintage', 'street', 'layering'],
  season: ['winter', 'coldDay', 'rain', 'spring', 'summer', 'autumn'],
  day: ['school', 'date', 'airport', 'concert', 'night', 'lazy', 'week'],
  series: ['part1', 'day1', 'oneJacket', 'followers'],
};
const PRICED = LINES.money;
// The price in a line follows the fits, so it stays true when somebody changes their clothes.
const ceiling = (st, sums) => { const top = Math.max(0, ...st.fits.map(sums)); if (!top) return 0; const s = top < 50 ? 10 : 25; return (Math.floor(top / s) + 1) * s; };
export const lineText = (id, st, sums) => { const m = ceiling(st, sums); return PRICED.includes(id) && !m ? '' : say('o.' + id, {n: st.fits.length, m: '$' + m}); };
// Your own photos are not in the shop, so then the ending does not say that everything is.
const owned = st => st.fits.some(f => f.items.some(i => i.id.startsWith('own')));
export const endText = st => say(owned(st) ? 'e.most' : 'e.all');
export const titleOf = (st, sums, e = 'open') => { const o = st[e]; return e === 'end' ? endText(st) : !o.line ? o.text : lineText(o.line, st, sums) || say('o.coldest', {n: st.fits.length}); };
export const openFor = st => st.open?.on ? st.open.secs : 0;
export const endFor = st => st.end.secs;

// Up to six different pieces, taken from the fits in turn
function six(st) {
  const lists = st.fits.map(f => f.items.filter(i => !isBit(i.id))), out = []; for (let n = 0; n < 15; n++) for (const [q, l] of lists.entries()) { const i = l[(n + q) % (l.length || 1)]; if (n < l.length && out.length < 6 && !out.some(o => o.id === i.id)) out.push(i); }
  return out;
}
const three = st => st.fits.filter(f => f.items.length).slice(0, 3);
const under = (st, e) => st.fits[e === 'end' ? st.fits.length - 1 : 0]; // the fit whose background it borrows
export const edgeIds = (seen, e) => edgeUses(seen.src || seen, e), edgeUses = (st, e) => ({plain: () => [], wall: () => [], pieces: () => six(st).map(i => i.id), cards: () => three(st).flatMap(f => f.items.map(i => i.id)), over: () => under(st, e).items.map(i => i.id)})[st[e].look]();

// The biggest letters with which the text fits in the box
function setText(g, text, w, h, most, F, mode) {
  const rows = text.trim().split(/\n/).map(r => r.split(/\s+/).filter(Boolean)).filter(r => r.length), high = lead(F, mode);
  for (let z = most; ; z -= 4) {
    g.font = face(F, z); const gap = Math.max(g.measureText(' ').width, z * .22), out = []; let wide = 0;
    for (const r of rows) { let l = null; for (const s of r) { const q = g.measureText(s).width; if (l && l.w + gap + q <= w) { l.items.push({s, x: l.w + gap, w: q}); l.w += gap + q; } else out.push(l = {w: q, items: [{s, x: 0, w: q}]}); } }
    for (const l of out) wide = Math.max(wide, l.w); if ((wide <= w && out.length * z * high <= h) || z <= 32) return {z, lines: out, step: z * high, high: out.length * z * high, tight: Math.min(1, w / (wide || 1)), gap};
  }
}
// How one word arrives. p runs from 0 to 1.
const WORD = {
  words: (p, z) => ({al: c01(p * 2.5), dy: (1 - GLIDE(p)) * z * .5}), slam: p => ({al: c01(p * 5), sc: 1 + 1.5 * (1 - GLIDE(p))}), bounce: (p, z) => ({al: p ? 1 : 0, dy: -(1 - POP(p)) * z * 1.3, sc: .6 + .4 * GLIDE(p)}),
  glitch: (p, z, n, u) => { const q = Math.floor(u * 18), r = i => chance(q + 3, n * 9 + i) - .5; return p >= 1 ? {} : {al: p ? .4 + .6 * chance(q, n) : 0, dx: r(1) * z * .7 * (1 - p), dy: r(2) * z * .3 * (1 - p)}; },
};

// e: 'open' or 'end'. u: seconds since it began.
export function edge(g, u, k, {st: seen, opts, shots, now = 0}, e = 'open') {
  const st = seen.src || seen; // the fits themselves, not the way a format shows them
  const o = st[e], f = under(st, e), [W, H] = RATIOS[st.ratio], wide = st.ratio === '16:9', bare = {name: false, total: false, tags: false, mark: false, cap: ''}, none = {...f.L, ...bare}, F = st.face || 'clean', mode = st.letters || 'plain', tint = st.tint;
  const {s, ox, oy, end, edge: side} = frame(st.ratio, none), top = st.ratio === '9:16' ? 195 : 45, tall = end - top, at = i => c01((u - i * .06) / .5), clear = f.L.bg === 'none';
  g.save(); g.scale(k, k); if (clear) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); } else background(g, f.L, W, H, opts.photo, st.drift ? now : 0);
  let ink = inkOn(clear ? {...f.L, bg: 'solid', c: '#ffffff'} : f.L, f.L.bg === 'photo' ? opts.photo : null), box = {x: W / 2, y: top + tall / 2, w: W - 2 * side - 20, h: tall * .72};
  const part = (fit, move) => { g.save(); g.scale(1 / k, 1 / k); draw(g, fit, st.ratio, k, {...opts, back: false, over: true, part: 'clothes', move}); g.restore(); };

  if (o.look === 'pieces') { // clothes around the text
    const spots = wide ? [[-300, 230, -8], [1100, 770, 8], [1090, 220, 9], [-290, 780, -7], [-20, 520, 6], [820, 500, -6]] : st.ratio === '9:16' ? [[130, 95, -9], [670, 905, 9], [665, 85, 8], [135, 915, -8], [400, 30, 4], [400, 960, -5]] : [[120, 125, -9], [680, 880, 9], [675, 115, 8], [125, 890, -8], [400, 95, 4], [400, 900, -5]], size = wide ? 300 : st.ratio === '1:1' ? 235 : 270;
    const items = six(st).map((i, n) => ({id: i.id, f: i.f, x: spots[n][0], y: spots[n][1], a: spots[n][2], z: n < 4 ? n + 2 : n - 4, w: Math.min(size, size * 1.1 * opts.pieces[i.id].r)}));
    part({name: '', items, L: none}, i => { const q = at(i); return {al: c01(.25 + q * 4), sc: .7 + .3 * POP(q)}; }); box.h = tall * (st.ratio === '9:16' ? .44 : .4); if (wide) { box.w = W * .4; box.h = tall * .7; } else box.y = (oy + 500 * s);
  }
  if (o.look === 'over') { part({name: '', items: f.items, L: none}, () => ({al: 1, sc: 1})); g.fillStyle = 'rgba(12,26,31,.62)'; g.fillRect(0, 0, W, H); ink = '#ffffff'; }
  if (o.look === 'cards') { // the fits themselves, fanned out under the text
    const all = three(st), high = wide ? tall * .74 : tall * .5, w = Math.min(high * W / H, wide ? W * .24 : W * .42), h = w * H / W, x0 = wide ? W * .71 : W / 2, y0 = wide ? H / 2 : end - high / 2 - 20, turn = [[0], [-1, 1], [-1, 0, 1]][all.length - 1] || [];
    const order = all.map((q, n) => n).sort((a, b) => Math.abs(turn[b]) - Math.abs(turn[a]));
    for (const n of order) {
      let c = shots.get('card' + n); const X = all[n];
      if (!c) { const z = w * k / W; c = canvas(w * k, h * k); const q = c.getContext('2d'); if (X.L.bg === 'none') { q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, c.height); } draw(q, {...X, L: {...X.L, ...bare}}, st.ratio, z, opts); if (X.items.every(i => opts.image(i.id))) shots.set('card' + n, c); }
      const q = LAND(at(n + 1)), dx = turn[n] * w * (all.length === 2 ? .36 : wide ? .5 : .62); g.save(); g.translate(x0 + dx, y0 + Math.abs(turn[n]) * 26 + (1 - q) * H * .5); g.rotate(turn[n] * .13 * q);
      g.shadowColor = 'rgba(12,26,31,.34)'; g.shadowBlur = 40 * k; g.shadowOffsetY = 14 * k; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 26); g.fill(); g.shadowColor = 'transparent'; g.clip(); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore();
    }
    box = wide ? {x: W * .27, y: H / 2, w: W * .4, h: tall * .7} : {x: W / 2, y: top + tall * .22, w: box.w, h: tall * .33};
  }

  const text = titleOf(st, opts.sums, e), by = e === 'open' && o.by, note = by ? 74 : 0; g.textAlign = 'left'; g.fillStyle = ink;
  if (o.look === 'wall' && text.trim()) { // the line again and again, row by row, sliding both ways
    const z = wide ? 104 : 112, rows = Math.ceil(H / (z * 1.12)) + 1, s = text.trim().replace(/\s+/g, ' ') + '   '; g.font = face(F, z); const w = g.measureText(s).width; g.globalAlpha = .17;
    for (let r = 0; r < rows; r++) { const d = ((r % 2 ? 1 : -1) * (u + 2) * 110 + r * 170) % w; for (let x = d - w * (d > 0 ? 1 : 0); x < W; x += w) g.fillText(s, x, (r + .85) * z * 1.12); }
    g.globalAlpha = 1; box.h = tall * .5;
  }
  if (o.look !== 'over' && f.L.bg === 'photo') { g.shadowColor = ink === INK ? 'rgba(255,255,255,.6)' : 'rgba(12,26,31,.6)'; g.shadowBlur = 18 * k; }
  const T = setText(g, text, box.w, box.h - note, wide ? 150 : 158, F, mode), count = T.lines.reduce((a, l) => a + l.items.length, 0), step = Math.min(.07, .55 / (count || 1)), chars = [...text].length;
  let y = box.y - (T.high + note) / 2 + T.step * .5 + T.z * .32, n = 0, left = o.fx === 'type' ? Math.floor(u / Math.min(.035, .95 / (chars || 1)) + 1e-6) + 1 : 1e9; const how = WORD[o.fx];
  for (const l of T.lines) {
    for (const i of l.items) {
      const m = how ? how(c01((u - n * step) / .4), T.z, n, u) : {}, w = i.w * T.tight, x = box.x - l.w * T.tight / 2 + i.x * T.tight; let s = i.s; if (left < 1e9) { const c = [...s]; s = c.slice(0, Math.max(0, left)).join(''); left -= c.length + 1; }
      g.globalAlpha = m.al ?? 1; g.save(); g.translate(x + w / 2 + (m.dx || 0), y - T.z * .35 + (m.dy || 0)); g.scale(T.tight * (m.sc || 1), m.sc || 1); letter(g, s, -i.w / 2, T.z * .35, T.z, {mode, ink, tint, k: k * (m.sc || 1), w: s === i.s ? i.w : undefined}); g.restore(); n++;
    }
    y += T.step;
  }
  if (by) { // no web address anywhere in a post: apps can hold back posts that show one
    const a = say('using') + ' ', b = SITE.mark, q = o.fx === 'still' ? 1 : c01((u - .35) / .4), Y = box.y + (T.high - note) / 2 + 58; g.fillStyle = ink; g.font = '500 38px ' + FONT; const wa = g.measureText(a).width; g.font = '650 38px ' + FONT; const x = box.x - (wa + g.measureText(b).width) / 2; g.globalAlpha = q;
    if (o.look === 'wall') { const all = 2 * (box.x - x); g.beginPath(); g.roundRect(x - 26, Y - 42, all + 52, 60, 30); g.fill(); g.fillStyle = ink === INK ? '#ffffff' : INK; } else g.globalAlpha = .85 * q; // on the wall of words it needs its own ground
    g.font = '650 38px ' + FONT; g.fillText(b, x + wa, Y); g.font = '500 38px ' + FONT; g.globalAlpha = .66 * q; g.fillText(a, x, Y);
  }
  g.restore();
}
