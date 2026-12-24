// Draws a fit. The board, the saved picture and the video all use this file, so they always match.
export const RATIOS = {'4:5': [1000, 1250], '9:16': [1000, 1778], '1:1': [1000, 1000], '16:9': [1778, 1000]};
export const INK = '#0c1a1f';
const FONT = '"Hanken Grotesk",system-ui,sans-serif';
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
export const money = n => '$' + n.toFixed(2);

// Clothes live in an 800 x 1000 space that is fitted into the picture, whatever its size.
export function frame(ratio, L) {
  const [W, H] = RATIOS[ratio], m = 45, foot = L.name || L.total || L.mark ? 105 : 0;
  const s = Math.min((W - 2 * m) / 800, (H - 2 * m - foot) / 1000);
  return {W, H, s, ox: (W - 800 * s) / 2, oy: m + (H - 2 * m - foot - 1000 * s) / 2};
}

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
const ROOM = matchMedia('(pointer:coarse)').matches ? 24e6 : 60e6;
const cache = new Map; let held = 0;
function spriteOf(i, im, pieceRatio, s, L, k) {
  const w = i.w * s, h = w / pieceRatio, key = [i.id, w.toFixed(1), i.a.toFixed(1), i.f ? 1 : 0, L.sh, L.sa, L.sd, L.dir, L.sc, L.gc, k.toFixed(3)].join();
  if (live.id === i.id && live.v) return live.v;
  let v = cache.get(key); if (v) { cache.delete(key); cache.set(key, v); if (live.id === i.id) Object.assign(live, {v, w: i.w, a: i.a}); return v; }
  v = sprite(im, w, h, i.a, i.f, L, k); cache.set(key, v); held += v.width * v.height; if (live.id === i.id) Object.assign(live, {v, w: i.w, a: i.a});
  for (const [q, o] of cache) { if (held < ROOM || o === v) break; cache.delete(q); held -= o.width * o.height; if (o !== live.v) o.width = o.height = 0; }
  return v;
}

export function background(g, L, W, H, photo) {
  if (L.bg === 'none') return;
  if (L.bg === 'photo' && photo) { const z = Math.max(W / photo.im.width, H / photo.im.height), w = photo.im.width * z, h = photo.im.height * z; g.drawImage(photo.im, (W - w) / 2, (H - h) / 2, w, h); return; }
  if (L.bg === 'grad') { const q = g.createRadialGradient(W / 2, H * .42, 0, W / 2, H * .42, Math.hypot(W, H) * .62); q.addColorStop(0, L.c); q.addColorStop(1, shade(L.c)); g.fillStyle = q; } else g.fillStyle = L.c;
  g.fillRect(0, 0, W, H);
}

// k: canvas pixels per picture unit. move(n, count) can shift a piece for the video.
export function draw(g, fit, ratio, k, {pieces, image, photo, move, text = 1, back = true, sums}) {
  const L = fit.L, {W, H, s, ox, oy} = frame(ratio, L), P = pieces; g.save(); g.scale(k, k); g.imageSmoothingQuality = 'high';
  const ph = L.bg === 'photo' ? photo : null; if (back) background(g, L, W, H, ph);
  const items = [...fit.items].sort((a, b) => a.z - b.z);
  items.forEach((i, n) => {
    const im = image(i.id); if (!im) return; const v = spriteOf(i, im, P[i.id].r, s, L, k), held = live.v === v, m = held ? {rot: (i.a - live.a) * Math.PI / 180, sc: i.w / live.w} : move?.(n, items.length), w = v.width / k, h = v.height / k;
    let x = ox + i.x * s, y = oy + i.y * s; g.save(); if (m) { x += m.dx || 0; y += m.dy || 0; g.globalAlpha = m.al ?? 1; }
    if (m && ((m.sc ?? 1) !== 1 || m.rot)) { g.translate(x, y); g.rotate(m.rot || 0); g.scale(m.sc ?? 1, m.sc ?? 1); g.drawImage(v, -w / 2, -h / 2, w, h); }
    else g.drawImage(v, Math.round((x - w / 2) * k) / k, Math.round((y - h / 2) * k) / k, w, h);
    g.restore();
  });
  const ink = inkOn(back ? L : {...L, bg: 'none'}, back ? ph : null); g.globalAlpha = text;
  if (L.tags) for (const i of items) { const p = P[i.id].p; if (!p || !image(i.id)) continue; const t = money(p), h = i.w * s / P[i.id].r; g.font = '600 24px ' + FONT; const w = g.measureText(t).width + 28, x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, ox + i.x * s + i.w * s * .28)), y = Math.min(H - 30, oy + i.y * s + h * .36); g.fillStyle = '#ffffff'; g.shadowColor = 'rgba(12,26,31,.25)'; g.shadowBlur = 10 * k; g.shadowOffsetY = 3 * k; g.beginPath(); g.roundRect(x - w / 2, y - 20, w, 40, 20); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = INK; g.textAlign = 'center'; g.fillText(t, x, y + 8.5); }
  const base = H - 82, m = 60; g.fillStyle = ink; let room = W - 2 * m; const t = money(sums(fit));
  if (L.total) { g.font = '600 46px ' + FONT; g.textAlign = 'right'; g.fillText(t, W - m, base); room -= g.measureText(t).width + 30; }
  if (L.name) { const n = fit.name || 'Untitled'; let z = 46; g.textAlign = 'left'; g.font = `600 ${z}px ` + FONT; while (g.measureText(n).width > room && z > 20) g.font = `600 ${--z}px ` + FONT; g.fillText(n, m, base); }
  g.globalAlpha = text * .66; g.font = '500 25px ' + FONT; if (L.mark) { g.textAlign = 'left'; g.fillText('Fashion Sea', m, base + (L.name ? 37 : 0)); } if (L.total) { g.textAlign = 'right'; g.fillText(fit.items.length + (fit.items.length === 1 ? ' piece' : ' pieces'), W - m, base + 37); }
  g.restore();
}
