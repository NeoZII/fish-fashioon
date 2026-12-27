// The opening: the first seconds of a video, or the first picture of a slideshow. Text decides whether people keep watching.
import {INK, RATIOS, FONT, canvas, draw, background, inkOn} from './draw.js';
import {frame} from './fit.js';
import {SITE} from './site.js';
import {t as say} from './text.js';
import {c01, POP, LAND, GLIDE} from './ease.js';

export const OPEN = {on: true, line: 'under', text: '', look: 'pieces', fx: 'words', by: true, secs: 1.8};
export const LOOKS = ['pieces', 'cards', 'over', 'plain'], FX = ['words', 'type', 'still'];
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
export const titleOf = (st, sums) => st.open.line ? lineText(st.open.line, st, sums) || say('o.coldest', {n: st.fits.length}) : st.open.text;
export const openFor = st => st.open?.on ? st.open.secs : 0;

// Up to six different pieces, taken from the fits in turn
function six(st) {
  const lists = st.fits.map(f => f.items), out = []; for (let n = 0; n < 15; n++) for (const [q, l] of lists.entries()) { const i = l[(n + q) % (l.length || 1)]; if (n < l.length && out.length < 6 && !out.some(o => o.id === i.id)) out.push(i); }
  return out;
}
const three = st => st.fits.filter(f => f.items.length).slice(0, 3);
export const openIds = st => ({plain: () => [], pieces: () => six(st).map(i => i.id), cards: () => three(st).flatMap(f => f.items.map(i => i.id)), over: () => st.fits[0].items.map(i => i.id)})[st.open.look]();

// The biggest letters with which the text fits in the box
function setText(g, text, w, h, most) {
  const rows = text.trim().split(/\n/).map(r => r.split(/\s+/).filter(Boolean)).filter(r => r.length);
  for (let z = most; ; z -= 4) {
    g.font = `650 ${z}px ` + FONT; const gap = g.measureText(' ').width, out = []; let wide = 0;
    for (const r of rows) { let l = null; for (const s of r) { const q = g.measureText(s).width; if (l && l.w + gap + q <= w) { l.items.push({s, x: l.w + gap}); l.w += gap + q; } else out.push(l = {w: q, items: [{s, x: 0}]}); } }
    for (const l of out) wide = Math.max(wide, l.w); if ((wide <= w && out.length * z * 1.04 <= h) || z <= 32) return {z, lines: out, high: out.length * z * 1.04, tight: Math.min(1, w / (wide || 1))};
  }
}

export function opening(g, u, k, {st, opts, shots}) {
  const o = st.open, f = st.fits[0], [W, H] = RATIOS[st.ratio], wide = st.ratio === '16:9', none = {...f.L, name: false, total: false, tags: false, mark: false, cap: ''};
  const {s, ox, oy, end, edge} = frame(st.ratio, none), top = st.ratio === '9:16' ? 195 : 45, tall = end - top, at = i => c01((u - i * .06) / .5);
  g.save(); g.scale(k, k); if (f.L.bg === 'none') { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); } else background(g, f.L, W, H, opts.photo);
  let ink = inkOn(f.L.bg === 'none' ? {...f.L, bg: 'solid', c: '#ffffff'} : f.L, f.L.bg === 'photo' ? opts.photo : null), box = {x: W / 2, y: top + tall / 2, w: W - 2 * edge - 20, h: tall * .72};
  const part = (fit, move) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); draw(g, fit, st.ratio, k, {...opts, back: false, over: true, part: 'clothes', move}); g.restore(); };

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
      let c = shots.get('card' + n); const F = all[n];
      if (!c) { const z = w * k / W; c = canvas(w * k, h * k); const q = c.getContext('2d'); if (F.L.bg === 'none') { q.fillStyle = '#fff'; q.fillRect(0, 0, c.width, c.height); } draw(q, {...F, L: {...F.L, name: false, total: false, tags: false, mark: false, cap: ''}}, st.ratio, z, opts); if (F.items.every(i => opts.image(i.id))) shots.set('card' + n, c); }
      const q = LAND(at(n + 1)), dx = turn[n] * w * (all.length === 2 ? .36 : wide ? .5 : .62); g.save(); g.translate(x0 + dx, y0 + Math.abs(turn[n]) * 26 + (1 - q) * H * .5); g.rotate(turn[n] * .13 * q);
      g.shadowColor = 'rgba(12,26,31,.34)'; g.shadowBlur = 40 * k; g.shadowOffsetY = 14 * k; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 26); g.fill(); g.shadowColor = 'transparent'; g.clip(); g.drawImage(c, -w / 2, -h / 2, w, h); g.restore();
    }
    box = wide ? {x: W * .27, y: H / 2, w: W * .4, h: tall * .7} : {x: W / 2, y: top + tall * .22, w: box.w, h: tall * .33};
  }

  const text = titleOf(st, opts.sums), by = o.by ? 74 : 0; g.textAlign = 'left'; g.fillStyle = ink;
  if (o.look !== 'over' && f.L.bg === 'photo') { g.shadowColor = ink === INK ? 'rgba(255,255,255,.6)' : 'rgba(12,26,31,.6)'; g.shadowBlur = 18 * k; }
  const T = setText(g, text, box.w, box.h - by, wide ? 150 : 158), count = T.lines.reduce((a, l) => a + l.items.length, 0), step = Math.min(.07, .55 / (count || 1)), chars = [...text].length; let y = box.y - (T.high + by) / 2 + T.z * .82, n = 0, left = o.fx === 'type' ? Math.floor(u / Math.min(.035, .95 / (chars || 1)) + 1e-6) + 1 : 1e9;
  for (const l of T.lines) {
    for (const i of l.items) {
      const q = o.fx === 'words' ? c01((u - n * step) / .4) : 1, x = box.x - l.w * T.tight / 2 + i.x * T.tight; let s = i.s; if (left < 1e9) { const c = [...s]; s = c.slice(0, Math.max(0, left)).join(''); left -= c.length + 1; }
      g.globalAlpha = c01(q * 2.5); g.save(); g.translate(x, y + (1 - GLIDE(q)) * T.z * .5); g.scale(T.tight, 1); g.fillText(s, 0, 0); g.restore(); n++;
    }
    y += T.z * 1.04;
  }
  if (o.by) { const a = say('using') + ' ', q = o.fx === 'still' ? 1 : c01((u - .35) / .4); y += (T.lines.length ? 0 : T.z) - T.z * .82 + 46; g.font = '500 38px ' + FONT; const wa = g.measureText(a).width; g.font = '650 38px ' + FONT; const x = box.x - (wa + g.measureText(SITE.mark).width) / 2; g.globalAlpha = .85 * q; g.fillText(SITE.mark, x + wa, y); g.font = '500 38px ' + FONT; g.globalAlpha = .66 * q; g.fillText(a, x, y); }
  g.restore();
}
