// Draws a fit. The board, the saved picture and the video all use this file, so they always match.
// It also runs inside the video worker, where there is no page: only OffscreenCanvas.
import {INK, RATIOS, CAP, frame, chance, isBit} from './fit.js';
import {SITE} from './site.js';
import {face, lead, letter} from './words.js';
import {t as say} from './text.js';
export {INK, RATIOS, frame};
export const FONT = '"Hanken Grotesk",system-ui,sans-serif';
export const canvas = (w, h) => {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
};
// iPhones from before iOS 16 cannot draw round corners by themselves
for (const C of [globalThis.CanvasRenderingContext2D, globalThis.OffscreenCanvasRenderingContext2D]) if (C && !C.prototype.roundRect) C.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
export const money = n => '$' + n.toFixed(2);

const lum = c => { const n = parseInt(c.slice(1), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
export const inkOn = (L, photo) => (photo ? photo.lum : L.bg === 'none' ? 1 : L.bg === 'grad' ? (lum(L.c) + lum(shade(L.c))) / 2 : lum(L.c)) > .52 ? INK : '#ffffff';
export function shade(c) { const n = parseInt(c.slice(1), 16), k = lum(c) > .25 ? .8 : 1.9, f = v => Math.min(255, Math.round((v + (k > 1 ? 14 : 0)) * k)); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); }
const rgba = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

// How far each shadow can reach, in picture units.
const reach = (L, h) => { const d = L.sd / 100; return ({none: 2, soft: 40 + 85 * d, lifted: 110 + 190 * d, hard: 10 + 32 * d, long: 30 + 190 * d, cast: 30 + h * .62, glow: 60 + 150 * d, sticker: 46 + 16 * d})[L.sh]; };

// One piece with its shadow, turned and scaled. Built once, then only moved.
export function sprite(im, w, h, a, flip, L, k) {
  const r = a * Math.PI / 180, bw = Math.abs(w * Math.cos(r)) + Math.abs(h * Math.sin(r)), bh = Math.abs(w * Math.sin(r)) + Math.abs(h * Math.cos(r));
  const pad = reach(L, bh), cw = Math.ceil((bw + 2 * pad) * k), ch = Math.ceil((bh + 2 * pad) * k), out = canvas(cw, ch), g = out.getContext('2d');
  const R = canvas(cw, ch), q = R.getContext('2d'); q.imageSmoothingQuality = 'high';
  q.translate(cw / 2, ch / 2); q.rotate(r); q.scale(flip ? -k : k, k); q.drawImage(im, -w / 2, -h / 2, w, h);
  const st = L.sa / 100, d = L.sd / 100, t = L.dir * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t), far = cw * 3;
  const tint = c => { const T = canvas(cw, ch), z = T.getContext('2d'); z.drawImage(R, 0, 0); z.globalCompositeOperation = 'source-in'; z.fillStyle = c; z.fillRect(0, 0, cw, ch); return T; };
  // The piece itself is drawn off the canvas, so only its shadow lands here.
  const blur = (src, b, dx, dy, al, c = L.sc) => { g.save(); g.shadowColor = rgba(c, al); g.shadowBlur = b * k; g.shadowOffsetX = far + dx * k; g.shadowOffsetY = dy * k; g.drawImage(src, -far, 0); g.restore(); };
  if (L.sh === 'soft') { const o = 5 + 20 * d; blur(R, 12 + 42 * d, ux * o, uy * o, st * .62); }
  if (L.sh === 'lifted') { const o = 22 + 62 * d; blur(R, 7, ux * 3, uy * 3, st * .34); blur(R, 34 + 80 * d, ux * o, uy * o, st * .6); }
  if (L.sh === 'hard') { const o = 5 + 24 * d; g.globalAlpha = st; g.drawImage(tint(L.sc), ux * o * k, uy * o * k); g.globalAlpha = 1; }
  if (L.sh === 'long') {
    let T = tint(L.sc), len = Math.round((22 + 180 * d) * k), done = 1;
    while (done < len) { const step = Math.min(done, len - done), N = canvas(cw, ch), z = N.getContext('2d'); z.drawImage(T, 0, 0); z.drawImage(T, ux * step, uy * step); T = N; done += step; }
    g.globalAlpha = st * .55; g.drawImage(T, 0, 0); g.globalAlpha = 1;
  }
  if (L.sh === 'cast') {
    const yb = (pad + bh) * k, sh = (ux >= 0 ? 1 : -1) * (.25 + .3 * d); g.save(); g.shadowColor = rgba(L.sc, st * .5); g.shadowBlur = (8 + 12 * d) * k; g.shadowOffsetX = far;
    g.setTransform(1, 0, -sh, .3 + .2 * d, sh * yb - far, yb * (.7 - .2 * d)); g.drawImage(R, 0, 0); g.restore(); blur(R, 9, 0, 4, st * .3);
  }
  if (L.sh === 'glow') { const b = 28 + 90 * d; blur(R, b, 0, 0, st, L.gc); blur(R, b * .5, 0, 0, st * .8, L.gc); }
  if (L.sh === 'sticker') {
    const E = canvas(cw, ch), z = E.getContext('2d'), T = tint('#ffffff'), o = (4 + 11 * d) * k, n = Math.max(28, Math.ceil(o * 4));
    for (let i = 0; i < n; i++) z.drawImage(T, Math.cos(i / n * 2 * Math.PI) * o, Math.sin(i / n * 2 * Math.PI) * o);
    blur(E, 13, ux * 6, uy * 6, st * .55); g.drawImage(E, 0, 0);
  }
  g.drawImage(R, 0, 0); return out;
}

// While a piece is being resized or turned, its first sprite is stretched instead of rebuilt.
export const live = {id: null, v: null};
// Phones give a page little canvas memory, so the cache is limited by pixels, not by count.
const ROOM = globalThis.matchMedia && !matchMedia('(pointer:coarse)').matches ? 60e6 : 24e6;
const cache = new Map; let held = 0;
function spriteOf(i, im, pieceRatio, s, L, k) {
  const w = i.w * s, h = w / pieceRatio, key = [i.id, im.width, w.toFixed(1), i.a.toFixed(1), i.f ? 1 : 0, L.sh, L.sa, L.sd, L.dir, L.sc, L.gc, k.toFixed(3)].join();
  if (live.id === i.id && live.v) return live.v;
  let v = cache.get(key); if (v) { cache.delete(key); cache.set(key, v); if (live.id === i.id) Object.assign(live, {v, w: i.w, a: i.a}); return v; }
  v = sprite(im, w, h, i.a, i.f, L, k); cache.set(key, v); held += v.width * v.height; if (live.id === i.id) Object.assign(live, {v, w: i.w, a: i.a});
  for (const [q, o] of cache) { if (held < ROOM || o === v) break; cache.delete(q); held -= o.width * o.height; if (o !== live.v) o.width = o.height = 0; }
  return v;
}

// After a video: hand the memory back at once instead of waiting for the browser.
export function forget() { for (const [q, o] of cache) if (o !== live.v) { cache.delete(q); held -= o.width * o.height; o.width = o.height = 0; } }

// Patterns over the background colour. t moves them in a video.
export function pattern(g, L, W, H, t = 0) {
  if (!L.pat || L.pat === 'none') return; const ink = inkOn(L), al = g.globalAlpha, line = (x, y, u, v) => { g.moveTo(x, y); g.lineTo(u, v); }, on = n => { g.globalAlpha = al * n; };
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.beginPath(); g.fillStyle = g.strokeStyle = ink;
  if (L.pat === 'grid') { on(.15); g.lineWidth = 2; const d = t * 40 % 62; for (let x = d; x < W; x += 62) line(x, 0, x, H); for (let y = d; y < H; y += 62) line(0, y, W, y); g.stroke(); }
  if (L.pat === 'dots') { on(.2); const d = t * 40 % 50; for (let y = d - 25; y < H + 9; y += 50) for (let x = d - 25; x < W + 9; x += 50) { g.moveTo(x + 5, y); g.arc(x, y, 5, 0, 7); } g.fill(); }
  if (L.pat === 'check') { on(.11); const d = t * 60 % 200; for (let y = d - 200, r = 0; y < H; y += 100, r++) for (let x = d - 200 + (r % 2) * 100; x < W; x += 200) g.rect(x, y, 100, 100); g.fill(); }
  if (L.pat === 'stripes') { on(.1); const d = t * 50 % 120; for (let x = -H + d - 120; x < W; x += 120) { g.moveTo(x, H); g.lineTo(x + H, 0); g.lineTo(x + H + 60, 0); g.lineTo(x + 60, H); } g.fill(); }
  if (L.pat === 'rays') { on(.12); const cx = W / 2, cy = H * .44, R = Math.hypot(W, H); for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7 + t * .16; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a + Math.PI / 14) * R, cy + Math.sin(a + Math.PI / 14) * R); } g.fill(); }
  if (L.pat === 'fade') { on(.28); for (let y = 20, r = 0; y < H + 20; y += 36, r++) for (let x = (r % 2) * 18; x < W + 20; x += 36) { const s = 17 * Math.max(0, y / H - .35 + .1 * Math.sin(t * 2 + x / 160)); if (s > .6) { g.moveTo(x + s, y); g.arc(x, y, s, 0, 7); } } g.fill(); }
  if (L.pat === 'stars') { on(.3); for (let i = 0; i < 46; i++) { const x = chance(11, i) * W, y = (chance(12, i) * H + t * 30) % H, s = 8 + 20 * chance(13, i); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, d = q % 2 ? s * .26 : s; g[q ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); } g.fill(); }
  if (L.pat === 'paper') { on(.1); for (let i = 0; i < 420; i++) g.rect(chance(14, i) * W, chance(15, i) * H, 1.5 + 3 * chance(16, i), 1.5 + 2 * chance(17, i)); g.fill(); on(.09); for (const [x, y, u, v] of [[0, H * .5, W, H * .5], [W * .5, 0, W * .5, H]]) { const q = x === u ? g.createLinearGradient(x - 26, 0, x + 26, 0) : g.createLinearGradient(0, y - 26, 0, y + 26); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.49, '#000'); q.addColorStop(.51, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; if (x === u) g.fillRect(x - 26, 0, 52, H); else g.fillRect(0, y - 26, W, 52); } }
  g.restore();
}
export function background(g, L, W, H, photo, t) {
  if (L.bg === 'none') return;
  if (L.bg === 'photo' && photo) { const z = Math.max(W / photo.im.width, H / photo.im.height), w = photo.im.width * z, h = photo.im.height * z; g.drawImage(photo.im, (W - w) / 2, (H - h) / 2, w, h); return; }
  if (L.bg === 'grad') { const q = g.createRadialGradient(W / 2, H * .42, 0, W / 2, H * .42, Math.hypot(W, H) * .62); q.addColorStop(0, L.c); q.addColorStop(1, shade(L.c)); g.fillStyle = q; } else g.fillStyle = L.c;
  g.fillRect(0, 0, W, H); if (L.split?.c) { g.fillStyle = L.split.c; if (L.split.tall) g.fillRect(0, L.split.mid, W, H - L.split.mid); else g.fillRect(L.split.mid, 0, W - L.split.mid, H); } pattern(g, L, W, H, t);
}

// over: the background is already there. part: only the 'clothes', or only the 'foot' (name and price).
// k: canvas pixels per picture unit. move(n, count, item) can shift a piece for the video.
export function draw(g, fit, ratio, k, {pieces, image, photo, move, text = 1, back = true, over = false, part, stamp = true, sums, type}) {
  const L = fit.L, {W, H, s, ox, oy} = frame(ratio, L), P = pieces; g.save(); g.scale(k, k); g.imageSmoothingQuality = 'high';
  const ph = L.bg === 'photo' ? photo : null, seen = back || over; if (back) background(g, L, W, H, ph);
  const items = part === 'foot' ? [] : [...fit.items].sort((a, b) => a.z - b.z);
  items.forEach((i, n) => {
    const im = image(i.id); if (!im) return; const v = spriteOf(i, im, P[i.id].r, s, L, k), held = live.v === v, m = held ? {rot: (i.a - live.a) * Math.PI / 180, sc: i.w / live.w} : move?.(n, items.length, i), w = v.width / k, h = v.height / k;
    let x = ox + i.x * s, y = oy + i.y * s; g.save(); if (m) { x += m.dx || 0; y += m.dy || 0; g.globalAlpha = m.al ?? 1; }
    if (m && ((m.sc ?? 1) !== 1 || m.rot || (m.sx ?? 1) !== 1)) { g.translate(x, y); g.rotate(m.rot || 0); g.scale((m.sc ?? 1) * (m.sx ?? 1), m.sc ?? 1); g.drawImage(v, -w / 2, -h / 2, w, h); }
    else g.drawImage(v, Math.round((x - w / 2) * k) / k, Math.round((y - h / 2) * k) / k, w, h);
    g.restore();
  });
  const ink = inkOn(seen ? L : {...L, bg: 'none'}, seen ? ph : null); g.globalAlpha = text;
  if (L.tags) for (const i of items) { const p = P[i.id].p; if (!p || !image(i.id)) continue; const t = money(p), h = i.w * s / P[i.id].r; g.font = '600 24px ' + FONT; const w = g.measureText(t).width + 28, x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, ox + i.x * s + i.w * s * .28)), y = Math.min(H - 30, oy + i.y * s + h * .36); g.fillStyle = '#ffffff'; g.shadowColor = 'rgba(12,26,31,.25)'; g.shadowBlur = 10 * k; g.shadowOffsetY = 3 * k; g.beginPath(); g.roundRect(x - w / 2, y - 20, w, 40, 20); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = INK; g.textAlign = 'center'; g.fillText(t, x, y + 8.5); }
  // Under the clothes: name and price, then the badge and the number of pieces
  if (part === 'clothes') { g.restore(); return; }
  if (L.cap) g.fillStyle = ink, caption(g, L.cap, W, frame(ratio, L).top, ink, k, type);
  const {base, end, edge: m} = frame(ratio, L), low = end - 22, tall = ratio === '9:16', big = tall ? 56 : 46; g.fillStyle = ink; let room = W - 2 * m; const t = typeof sums(fit) === 'string' ? sums(fit) : money(sums(fit));
  if (L.total) { g.font = `600 ${big}px ` + FONT; g.textAlign = 'right'; g.fillText(t, W - m, base); room -= g.measureText(t).width + 30; }
  // A long name first gets smaller, then loses its last words: tiny letters can't be read on a phone.
  if (L.name) { let n = fit.name || say('untitled'), z = big; const min = tall ? 42 : 34, fits = () => { g.font = `600 ${z}px ` + FONT; return g.measureText(n).width <= room; }; g.textAlign = 'left'; while (!fits() && z > min) z--; while (!fits() && n.includes(' ')) n = n.slice(0, n.lastIndexOf(' ')); while (!fits() && z > 20) z--; g.fillText(n, m, base); }
  if (L.total) { g.globalAlpha = text * .66; g.font = `500 ${tall ? 30 : 25}px ` + FONT; g.textAlign = 'right'; g.fillText(say('pieces', {n: fit.items.filter(i => !isBit(i.id) && !pieces[i.id]?.gone).length}), W - m, low + 9); }
  if (fit.vs) versus(g, fit, L, W, H, sums, k);
  g.restore(); if (stamp) mark(g, fit, ratio, k, {photo, back});
}

// This or that: a number and a price for each half, and VS where they meet
function versus(g, fit, L, W, H, sums, k) {
  const {spots, fits, from} = fit.vs, {tall, mid, c} = L.split, pill = (x, y, t, z, a, ink, on) => { g.font = `650 ${z}px ` + FONT; const w = Math.max(z * 1.9, g.measureText(t).width + z * 1.1); g.fillStyle = ink; g.beginPath(); g.roundRect(a === 'left' ? x : x - w / 2, y - z * .95, w, z * 1.9, z); g.fill(); g.fillStyle = on; g.textAlign = 'center'; g.fillText(t, a === 'left' ? x + w / 2 : x, y + z * .35); };
  fits.forEach((f, q) => {
    const S = spots[q], ink = inkOn(q && c ? {...L, bg: 'solid', c} : L), on = ink === INK ? '#ffffff' : INK, v = sums(f), t = typeof v === 'string' ? v : v ? money(v) : '';
    if (tall) { pill(70, S.y - 60, String(from + q + 1), 54, 'left', ink, on); if (t) { g.fillStyle = ink; g.textAlign = 'left'; g.font = '600 48px ' + FONT; g.fillText(t, 66, S.y + 58); } }
    else { pill(S.x, 74, String(from + q + 1), 40, 'mid', ink, on); if (t) { g.fillStyle = ink; g.textAlign = 'center'; g.font = '600 40px ' + FONT; g.fillText(t, S.x, H - 74); } }
  });
  const x = W / 2, y = tall ? mid : H / 2; g.shadowColor = 'rgba(12,26,31,.35)'; g.shadowBlur = 22 * k; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 56, 0, 7); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = INK; g.textAlign = 'center'; g.font = '700 46px ' + FONT; g.fillText('VS', x, y + 16);
}

// Your own words above the clothes, on one line or two
function caption(g, text, W, top, ink, k, {face: F = 'clean', mode = 'plain', tint} = {}) {
  const w = W - 200, words = text.trim().split(/\s+/), high = lead(F, mode);
  for (let z = /^#\d+$/.test(text) ? 88 : 50; ; z -= 2) {
    g.font = face(F, z); const rows = []; for (const s of words) { const l = rows.length && rows[rows.length - 1] + ' ' + s; if (l && g.measureText(l).width <= w) rows[rows.length - 1] = l; else rows.push(s); }
    if (z > 22 && (rows.length > 2 || rows.some(r => g.measureText(r).width > w))) continue;
    rows.slice(0, 3).forEach((r, n) => { const q = g.measureText(r).width; letter(g, r, W / 2 - q / 2, top - CAP / 2 + z * .35 + (n - (rows.length - 1) / 2) * z * high, z, {mode, ink, tint, k, w: q}); }); return;
  }
}

// "made using fashionsea": small, see-through text in the colour of the name. In a video it is drawn last, so it stays put and sharp while the clothes move.
export function mark(g, {L}, ratio, k, {photo, back = true} = {}) {
  if (!L.mark) return; const {end, edge: x} = frame(ratio, L), ph = back && L.bg === 'photo' ? photo : null, ink = inkOn(back ? L.split?.tall && L.split.c ? {...L, bg: 'solid', c: L.split.c} : L : {...L, bg: 'none'}, ph);
  const a = say('made') + ' ', small = '500 25px ' + FONT; g.save(); g.scale(k, k); g.textAlign = 'left'; g.fillStyle = ink; g.globalAlpha = ph ? .82 : .62;
  if (ph) { g.shadowColor = ink === INK ? 'rgba(255,255,255,.55)' : 'rgba(12,26,31,.55)'; g.shadowBlur = 8 * k; } // a photo can be light and dark in the same corner
  g.font = small; const w = g.measureText(a).width; g.fillText(a, x, end - 13); g.font = '650 25px ' + FONT; g.fillText(SITE.mark, x + w, end - 13); g.restore();
}
