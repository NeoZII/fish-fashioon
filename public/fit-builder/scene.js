// The slideshow. scene(g, t) draws the moment t, for the preview and for the file.
import {RATIOS, FONT, canvas, draw, mark, background} from './draw.js';
import {INK, chance, frame} from './fit.js';
import {SITE} from './site.js';
import {t as say} from './text.js';
import {opening, openFor, openIds, STILL} from './opening.js';
import {c01, mix, POP, LAND, REST, GLIDE, LEAVE, BOTH, WHIP} from './ease.js';
export {openFor, openIds};

export const CARD = 1.5; // seconds the end card stays
export const length = st => openFor(st) + st.fits.length * st.pace + (st.card ? CARD : 0);
// What is on screen at t: the opening (n = -1), fit n, or the end card (n = 'card'), and for how long already.
export function where(st, t) {
  const o = openFor(st), all = st.fits.length * st.pace, e = 1e-6; if (t < o - e) return {n: -1, u: t}; t -= o;
  if (st.card && t >= all - e) return {n: 'card', u: Math.max(0, t - all)};
  const n = Math.min(st.fits.length - 1, t / st.pace + e | 0); return {n, u: Math.max(0, t - n * st.pace)};
}
// The clothes needed around fit n, so the video never holds more pictures than that.
export const idsFor = (st, n) => n < 0 ? openIds(st) : (st.fits[n]?.items || []).map(i => i.id);

const PUSH = 1.08; // how close Zoom gets by the end of a fit
// Each fit, and each piece in it, can have its own animation. Without one it follows the slideshow.
export const motionOf = (st, n) => st.fits[n].m || st.motion;
export const transOf = (st, n) => { if (!n && !openFor(st)) return 'cut'; const q = st.fits[n].tr || st.trans || 'flow'; return !n && q === 'flow' ? 'fade' : q; };

// How long the clothes of one fit take to arrive, in seconds.
function arrive(st, n) {
  const m = motionOf(st, n), d = st.pace, q = Math.min({pop: .62, drop: .78, slide: .62, zoom: .45, cut: .3, flip: 0, layers: 1.35, rise: .7, spin: .7, fade: .55}[m], d * (m === 'layers' ? .72 : .55));
  return st.fits[n].items.some(i => i.m) ? Math.max(q, Math.min(.7, d * .55)) : q;
}
// How long the change to fit n takes, and when its clothes start to come in.
function cross(st, n) { const q = transOf(st, n), T = Math.min({fade: .4, push: .5, up: .5, cover: .55, whip: .46, zoom: .5, circle: .55, blinds: .5, flash: .36}[q] || 0, st.pace * .45); return {q, T, lag: T * .45}; }

// How one piece comes in. p runs from 0 to 1.
const MOVES = {
  pop: p => ({al: c01(p * 5), sc: .55 + .45 * POP(p), dy: 46 * (1 - GLIDE(p))}),
  drop: (p, i, W, H) => ({al: p ? 1 : 0, dy: -(1 - LAND(p)) * H * 1.1, rot: (1 - REST(p)) * (i % 2 ? .2 : -.2)}),
  slide: (p, i, W) => ({dx: (1 - REST(p)) * W * 1.15}),
  rise: (p, i, W, H) => ({al: p ? 1 : 0, dy: (1 - REST(p)) * H * 1.1}),
  spin: p => ({al: c01(p * 4), rot: (1 - LAND(p)) * -2.8, sc: .3 + .7 * GLIDE(p)}),
  fade: p => ({al: BOTH(p)}),
  cut: p => ({al: p ? 1 : 0}),
  layers: (p, i, W, H) => ({al: c01(p * 4), sc: 1 + .22 * (1 - LAND(p)), dy: -(1 - LAND(p)) * H * .1}),
};
const DRESS = ['bottom', 'top', 'outer', 'shoes', 'head', 'extra', 'own']; // the way you get dressed

// --- One moment --------------------------------------------------------------------------------
// ctx: {st, qr, shots, opts}. opts is what draw() needs. shots keeps whole pictures for the changes between fits.
export function scene(g, t, k, ctx) {
  const {st, opts} = ctx, {n, u} = where(st, t); g.globalAlpha = 1; if (n === 'card') return endCard(g, u, k, ctx);
  if (n < 0) { opening(g, u, k, ctx); if (!st.open.by) mark(g, st.fits[0], st.ratio, k, opts); return; }
  const {q, T, lag} = cross(st, n);
  if (q === 'flow' || q === 'cut') fitAt(g, u, k, ctx, n, q === 'flow');
  else if (u >= T) fitAt(g, u - lag, k, ctx, n);
  else {
    const [W, H] = RATIOS[st.ratio].map(v => Math.round(v * k)), was = shot(ctx, n - 1, k, W, H); let now = ctx.shots.get('now'); if (!now) ctx.shots.set('now', now = canvas(W, H));
    fitAt(now.getContext('2d'), Math.max(0, u - lag), k, ctx, n); CHANGE[q](g, c01(u / T), was, now, W, H, ctx, T); g.globalAlpha = 1;
  }
  mark(g, st.fits[n], st.ratio, k, opts);
}
// The last moment of the opening or of a fit, kept while the next one takes over.
function shot(ctx, n, k, W, H) {
  let c = ctx.shots.get(n); if (c) return c; for (const [i, o] of ctx.shots) if (typeof i === 'number' && i !== n) { o.width = o.height = 0; ctx.shots.delete(i); }
  c = canvas(W, H); const g = c.getContext('2d'), {st} = ctx; if (n < 0) opening(g, st.open.secs, k, ctx); else fitAt(g, st.pace - cross(st, n).lag, k, ctx, n); ctx.shots.set(n, c); return c;
}

// Fit n on its own ground. flow: the clothes of the last fit leave while these come in.
function fitAt(g, u, k, ctx, n, flow) {
  const {st, opts} = ctx, [W, H] = RATIOS[st.ratio], d = st.pace, f = st.fits[n], m = motionOf(st, n), old = flow && m !== 'cut' && m !== 'flip' ? st.fits[n - 1] : null, tr = arrive(st, n), p = tr ? c01(u / tr) : 1;
  const F = frame(st.ratio, f.L), cx = W * k / 2, cy = (F.oy + 780 * F.s) * k; // zooms towards a low point, so the clothes never reach the name
  const centred = (q, fn) => { g.save(); g.translate(cx, cy); g.scale(q, q); g.translate(-cx, -cy); fn(); g.restore(); };
  const ground = (x, al) => { g.save(); g.globalAlpha = al; if (x.L.bg === 'none') { g.fillStyle = '#fff'; g.fillRect(0, 0, W * k, H * k); } else { g.scale(k, k); background(g, x.L, W, H, opts.photo); } g.restore(); };
  const clothes = (x, o) => draw(g, x, st.ratio, k, {...opts, back: false, over: true, stamp: false, ...o}), foot = (x, text) => clothes(x, {part: 'foot', text});

  const out = Math.min(.3, tr * .5), swap = old ? BOTH(c01(u / Math.min(.5, tr * .8))) : 1; // the last fit is gone before the new one is complete
  ground(old && swap < 1 ? old : f, 1); if (old && swap < 1) ground(f, swap);
  const gone = old ? c01(u / out) : 1, late = old ? c01(p * 2 - 1) : p; // one name leaves, then the next comes
  if (gone < 1) {
    const zoomed = motionOf(st, n - 1) === 'zoom' ? PUSH : 1, away = 1 - .05 * LEAVE(gone);
    centred(zoomed, () => clothes(old, {part: 'clothes', text: 1 - gone, move: () => m === 'slide' ? {dx: -LEAVE(gone) * W * 1.25} : m === 'drop' ? {dy: LEAVE(gone) * H * 1.15} : m === 'rise' ? {dy: -LEAVE(gone) * H * 1.15} : {al: 1 - gone, sc: away}})); foot(old, 1 - gone);
  }

  // When each piece starts, and how long it takes
  const layers = m === 'layers', line = [...f.items].sort((a, b) => (layers ? DRESS.indexOf(opts.pieces[a.id].s) - DRESS.indexOf(opts.pieces[b.id].s) : 0) || a.z - b.z), wait = layers && old ? out * .6 : 0;
  const each = layers ? Math.min(.42, tr * .5) : tr * .62, step = line.length > 1 ? (tr - wait - each) / (line.length - 1) : 0, when = i => each ? c01((u - wait - line.indexOf(i) * step) / each) : 1;
  const beat = u * 10 + 1e-6 | 0, quick = Math.max(1, Math.ceil(f.items.length / Math.max(1, d * 10 * .55))); // Flipbook: laid down one per beat, and trembling like paper
  const move = (i, count, item) => {
    if (item.m && MOVES[item.m]) return MOVES[item.m](when(item), i, W, H);
    if (m === 'cut') return {al: 1}; if (m === 'zoom') return {al: BOTH(p)};
    if (m !== 'flip') return MOVES[m](when(item), i, W, H);
    if (i > beat * quick) return {al: 0}; const fresh = i > (beat - 1) * quick, r = q => chance(beat % 3 + 1, i * 5 + q) - .5;
    return {rot: r(0) * .05 + (fresh ? r(3) * .12 : 0), dx: r(1) * 7, dy: r(2) * 7, sc: fresh ? 1.06 : 1};
  };
  const near = m === 'cut' ? 1 + .045 * (1 - GLIDE(p)) : m === 'zoom' ? 1 + (PUSH - 1) * (1 - (1 - c01(u / d)) ** 1.7) : 1;
  const text = m === 'cut' ? 1 : m === 'flip' ? +(beat * quick >= f.items.length - 1) : layers ? c01((u - tr * .6) / (tr * .35)) : late;
  centred(near, () => clothes(f, {part: 'clothes', text, move})); foot(f, text);
}

// --- From one fit to the next ------------------------------------------------------------------
// a is the picture before, b the one after, p runs from 0 to 1.
const CHANGE = {
  fade: (g, p, a, b) => { g.drawImage(a, 0, 0); g.globalAlpha = BOTH(p); g.drawImage(b, 0, 0); },
  push: (g, p, a, b, W) => { const x = Math.round(BOTH(p) * W); g.drawImage(a, -x, 0); g.drawImage(b, W - x, 0); },
  up: (g, p, a, b, W, H) => { const y = Math.round(BOTH(p) * H); g.drawImage(a, 0, -y); g.drawImage(b, 0, H - y); },
  cover: (g, p, a, b, W, H) => { const q = GLIDE(p); g.drawImage(a, 0, -q * H * .12); g.fillStyle = `rgba(12,26,31,${.45 * q})`; g.fillRect(0, 0, W, H); g.save(); g.shadowColor = 'rgba(12,26,31,.4)'; g.shadowBlur = W * .05; g.drawImage(b, 0, Math.round((1 - q) * H)); g.restore(); },
  zoom: (g, p, a, b, W, H) => { const at = (c, s, al) => { g.globalAlpha = al; g.drawImage(c, W / 2 * (1 - s), H / 2 * (1 - s), W * s, H * s); }; at(b, 1 + .3 * (1 - GLIDE(p)), 1); at(a, 1 + 1.7 * LEAVE(p), 1 - c01((p - .25) / .45)); },
  circle: (g, p, a, b, W, H) => { g.drawImage(a, 0, 0); g.save(); g.beginPath(); g.arc(W / 2, H / 2, BOTH(p) * Math.hypot(W, H) / 2 + .01, 0, 7); g.clip(); g.drawImage(b, 0, 0); g.restore(); },
  blinds: (g, p, a, b, W, H) => { const n = 7, w = Math.ceil(W / n); g.drawImage(a, 0, 0); for (let i = 0; i < n; i++) { const q = Math.round(w * BOTH(c01((p - i * .05) / .7))), x = i * w, s = Math.min(q, W - x); if (s > 0) g.drawImage(b, x, 0, s, H, x, 0, s, H); } },
  flash: (g, p, a, b, W, H) => { g.drawImage(p < .35 ? a : b, 0, 0); g.globalAlpha = p < .35 ? c01(p / .35) : 1 - GLIDE(c01((p - .35) / .65)); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); },
  // The camera swings: both pictures side by side, smeared while it is fast. Ten shifted copies would show
  // as stripes, so the pictures are first squeezed sideways by one shift: that fills the gaps.
  whip: (g, p, a, b, W, H, ctx, T) => {
    const at = q => WHIP(c01(q)), N = 10, from = at(p - .035 / T), to = at(p), slim = Math.ceil(W / Math.max(1, (to - from) * W / (N - 1)));
    const strip = ctx.strip ||= canvas(W * 2, H), z = strip.getContext('2d'); z.imageSmoothingQuality = 'medium'; z.clearRect(0, 0, slim * 2, H); z.drawImage(a, 0, 0, slim, H); z.drawImage(b, slim, 0, slim, H);
    for (let i = 0; i < N; i++) { g.globalAlpha = 1 / (i + 1); g.drawImage(strip, 0, 0, slim * 2, H, -(from + (to - from) * i / (N - 1)) * W, 0, W * 2, H); }
  },
};

// True when this moment looks exactly like the one before, so the video can reuse the picture.
export function same(t, before, st) {
  if (before < 0) return false; const a = where(st, t), b = where(st, before); if (a.n !== b.n) return false; if (a.n === 'card') return b.u >= .85; if (a.n < 0) return b.u >= STILL;
  const {T, lag} = cross(st, a.n), m = motionOf(st, a.n), x = a.u - lag, y = b.u - lag; if (b.u < T || m === 'zoom' || y < arrive(st, a.n)) return false;
  return m !== 'flip' || (x * 10 + 1e-6 | 0) === (y * 10 + 1e-6 | 0);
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
