// The slideshow. scene(g, t) draws the moment t, for the preview and for the file.
import {RATIOS, FONT, canvas, draw, mark, background} from './draw.js';
import {INK, clamp, chance, frame} from './fit.js';
import {SITE} from './site.js';
import {t as say} from './text.js';

export const CARD = 1.5; // seconds the end card stays
export const length = st => st.fits.length * st.pace + (st.card ? CARD : 0);

// --- Easing ------------------------------------------------------------------------------------
const c01 = t => clamp(t, 0, 1), c2 = v => Math.round(v), mix = (a, b, p) => a + (b - a) * p;
// The same curves as CSS cubic-bezier()
function bezier(x1, y1, x2, y2) {
  const f = (a, b, t) => ((1 - 3 * b + 3 * a) * t + 3 * b - 6 * a) * t * t + 3 * a * t;
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1, t = x; for (let i = 0; i < 18; i++) { if (f(x1, x2, t) < x) lo = t; else hi = t; t = (lo + hi) / 2; } return f(y1, y2, t); };
}
// A weight on a spring, from 0 to 1. bounce: 0 stops dead, 1 swings a lot. Scaled so that it rests at t = 1.
function spring(bounce) {
  const z = mix(1, .42, bounce), w = 6.6 / z, d = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
  const s = t => 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + z * w / d * Math.sin(d * t)), end = s(1);
  return t => t <= 0 ? 0 : t >= 1 ? 1 : s(t) + (1 - end) * t;
}
const POP = spring(.62), LAND = spring(.38), REST = spring(.12), GLIDE = bezier(.16, 1, .3, 1), LEAVE = bezier(.5, 0, .85, .3), BOTH = bezier(.65, 0, .35, 1), WHIP = bezier(.62, 0, .16, 1);

const PUSH = 1.08; // how close Zoom gets by the end of a fit

// How long the clothes of one fit take to arrive, in seconds.
const arrive = (m, d) => Math.min({pop: .62, drop: .78, slide: .62, zoom: .45, cut: .3, whip: .46, flip: 0, layers: 1.35}[m], d * (m === 'layers' ? .72 : .55));

// --- One moment --------------------------------------------------------------------------------
// ctx: {st, qr, shots, opts}. opts is what draw() needs. shots keeps whole pictures for the whip pan.
export function scene(g, t, k, ctx) {
  const {st, opts} = ctx, all = st.fits.length * st.pace; g.globalAlpha = 1; if (st.card && t >= all) return endCard(g, t - all, k, ctx);
  const n = Math.min(st.fits.length - 1, t / st.pace + 1e-6 | 0); clothing(g, t, k, ctx, n); mark(g, st.fits[n], st.ratio, k, opts);
}
function clothing(g, t, k, ctx, n) {
  const {st, opts} = ctx, [W, H] = RATIOS[st.ratio], d = st.pace, u = Math.max(0, t - n * d), f = st.fits[n], old = st.fits[n - 1], m = st.motion, tr = arrive(m, d), p = c01(u / tr);
  const F = frame(st.ratio, f.L), cx = W * k / 2, cy = (F.oy + 780 * F.s) * k; // zooms towards a low point, so the clothes never reach the name
  const centred = (q, fn) => { g.save(); g.translate(cx, cy); g.scale(q, q); g.translate(-cx, -cy); fn(); g.restore(); };
  const ground = (x, al) => { if (x.L.bg === 'none') { g.save(); g.globalAlpha = al; g.fillStyle = '#fff'; g.fillRect(0, 0, W * k, H * k); g.restore(); return; } g.save(); g.globalAlpha = al; g.scale(k, k); background(g, x.L, W, H, opts.photo); g.restore(); };
  const clothes = (x, o) => draw(g, x, st.ratio, k, {...opts, back: false, over: true, stamp: false, ...o}), foot = (x, text) => clothes(x, {part: 'foot', text});

  if (m === 'cut') { ground(f, 1); centred(1 + .045 * (1 - GLIDE(p)), () => clothes(f, {part: 'clothes'})); foot(f, 1); return; }

  if (m === 'whip') { // the camera swings from one fit to the next: both pictures side by side, smeared while it is fast
    const shot = i => { let c = ctx.shots.get(i); if (!c) { for (const [q, o] of ctx.shots) if (q < i - 1 || q > i) { o.width = o.height = 0; ctx.shots.delete(q); } c = canvas(W * k, H * k); const a = c.getContext('2d'), keep = g; g = a; ground(st.fits[i], 1); clothes(st.fits[i]); g = keep; ctx.shots.set(i, c); } return c; };
    const now = shot(n); if (p >= 1 || !old) { if (old || p >= 1) { g.drawImage(now, 0, 0); return; } ground(f, 1); }
    // Ten shifted copies would show as stripes, so the pictures are first squeezed sideways by one shift: that fills the gaps.
    const wide = c2(W * k), high = c2(H * k), at = q => WHIP(c01(q)), was = old && shot(n - 1), N = 10, from = at(p - .035 / tr), to = at(p), q = Math.max(1, (to - from) * wide / (N - 1)), slim = Math.ceil(wide / q);
    const strip = ctx.strip ||= canvas(wide * 2, high), z = strip.getContext('2d'); z.imageSmoothingQuality = 'medium'; z.clearRect(0, 0, slim * 2, high); if (was) z.drawImage(was, 0, 0, slim, high); z.drawImage(now, slim, 0, slim, high);
    for (let i = 0; i < N; i++) { const x = (from + (to - from) * i / (N - 1)) * wide; g.globalAlpha = 1 / (i + 1); if (!was && i === 0) ground(f, 1); g.drawImage(strip, 0, 0, slim * 2, high, -x, 0, wide * 2, high); }
    g.globalAlpha = 1; return;
  }

  if (m === 'flip') { // stop motion: the pieces are laid down one per beat and keep trembling like paper
    const beat = u * 10 + 1e-6 | 0; ground(f, 1); const quick = Math.max(1, Math.ceil(f.items.length / Math.max(1, d * 10 * .55)));
    clothes(f, {text: beat * quick >= f.items.length - 1 ? 1 : 0, move: i => {
      if (i > beat * quick) return {al: 0}; const fresh = i > (beat - 1) * quick, r = q => chance(beat % 3 + 1, i * 5 + q) - .5;
      return {rot: r(0) * .05 + (fresh ? r(3) * .12 : 0), dx: r(1) * 7, dy: r(2) * 7, sc: fresh ? 1.06 : 1};
    }}); return;
  }

  const out = Math.min(.3, tr * .5), swap = old ? BOTH(c01(u / Math.min(.5, tr * .8))) : 1; // the last fit is gone before the new one is complete
  ground(old && swap < 1 ? old : f, 1); if (old && swap < 1) ground(f, swap);
  const gone = old ? c01(u / out) : 1, late = old ? c01(p * 2 - 1) : p; // one name leaves, then the next comes
  if (gone < 1) centred(m === 'zoom' ? PUSH + .05 * gone : 1, () => clothes(old, {part: 'clothes', text: 1 - gone, move: () => m === 'slide' ? {dx: -LEAVE(gone) * W * 1.25} : m === 'drop' ? {dy: LEAVE(gone) * H * 1.15} : {al: 1 - gone, sc: m === 'zoom' ? 1 : 1 - .05 * LEAVE(gone)}})), foot(old, 1 - gone);

  if (m === 'zoom') { centred(1 + (PUSH - 1) * (1 - (1 - u / d) ** 1.7), () => clothes(f, {part: 'clothes', text: p, move: () => ({al: BOTH(p)})})); foot(f, late); return; }

  if (m === 'layers') { // trousers, top, jacket, shoes, hat, extras: the way you get dressed
    const dress = ['bottom', 'top', 'outer', 'shoes', 'head', 'extra', 'own'], line = [...f.items].sort((a, b) => dress.indexOf(opts.pieces[a.id].s) - dress.indexOf(opts.pieces[b.id].s) || a.z - b.z), each = Math.min(.42, tr * .5), wait = old ? out * .6 : 0, step = line.length > 1 ? (tr - wait - each) / (line.length - 1) : 0;
    clothes(f, {text: c01((u - tr * .6) / (tr * .35)), move: (i, count, item) => { const q = c01((u - wait - line.indexOf(item) * step) / each), r = LAND(q); return {al: c01(q * 4), sc: 1 + .22 * (1 - r), dy: -(1 - r) * H * .1}; }}); return;
  }

  clothes(f, {text: late, move: (i, count) => {
    const each = tr * .62, wait = count > 1 ? i / (count - 1) * (tr - each) : 0, q = c01((u - wait) / each);
    if (m === 'pop') { const r = POP(q); return {al: c01(q * 5), sc: .55 + .45 * r, dy: 46 * (1 - GLIDE(q))}; }
    if (m === 'drop') { const r = LAND(q); return {al: q ? 1 : 0, dy: -(1 - r) * H * 1.1, rot: (1 - REST(q)) * (i % 2 ? .2 : -.2)}; }
    return {dx: (1 - REST(q)) * W * 1.15};
  }});
}

// True when this moment looks exactly like the one before, so the video can reuse the picture.
export function same(t, before, st) {
  const d = st.pace, all = st.fits.length * d; if (st.card && t >= all) return before >= all + .85;
  const n = t / d + 1e-6 | 0; if (before < 0 || (before / d + 1e-6 | 0) !== n) return false; const u = t - n * d, w = before - n * d;
  if (st.motion === 'zoom') return false; if (st.motion === 'flip') return (u * 10 + 1e-6 | 0) === (w * 10 + 1e-6 | 0);
  return w >= arrive(st.motion, d);
}

// --- End card ----------------------------------------------------------------------------------
function endCard(g, u, k, ctx) {
  const {st, qr} = ctx, [W, H] = RATIOS[st.ratio], {end} = frame(st.ratio, {}), top = st.ratio === '9:16' ? 195 : 0, mid = st.ratio === '9:16' ? (top + end) / 2 : H / 2, z = st.ratio === '9:16' ? 1.08 : .94, up = (at, by) => { const q = REST(c01((u - at) / .55)); g.globalAlpha = c01((u - at) / .22); return (1 - q) * by; };
  g.save(); g.scale(k, k); g.fillStyle = '#06323e'; g.fillRect(0, 0, W, H); g.translate(W / 2, mid); g.scale(z, z); g.textAlign = 'center';
  let y = -310; const box = 300;
  if (qr) {
    const o = up(0, 60), n = qr.length, c = (box - 52) / n; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-box / 2, y + o, box, box, 40); g.fill(); g.fillStyle = INK;
    // Drawn on whole pixels: thin lines between the squares would confuse a camera
    const m = g.getTransform(), cell = Math.max(1, Math.round(c * m.a)), X = Math.round(m.e - cell * n / 2), Y = Math.round(m.f + (y + o + box / 2) * m.d - cell * n / 2);
    g.save(); g.setTransform(1, 0, 0, 1, X, Y); for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (qr[a][b]) g.fillRect(b * cell, a * cell, cell, cell); g.restore();
  } else y = -470;
  g.fillStyle = '#fff'; let o = up(.08, 50); g.font = '650 92px ' + FONT; g.fillText(say('card.title'), 0, y + box + 124 + o);
  o = up(.15, 50); g.font = '500 50px ' + FONT; g.fillText(SITE.show, 0, y + box + 198 + o);
  o = up(.22, 50); g.font = '600 32px ' + FONT; const s = say('card.link'), w = g.measureText(s).width + 56; g.beginPath(); g.roundRect(-w / 2, y + box + 244 + o, w, 64, 32); g.fill(); g.fillStyle = INK; g.fillText(s, 0, y + box + 287 + o); g.restore(); g.globalAlpha = 1;
}
