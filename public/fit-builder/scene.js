// The slideshow. scene(g, t) draws the moment t, for the preview and for the file.
import {RATIOS, canvas, draw, mark, background} from './draw.js';
import {INK, chance, frame} from './fit.js';
import {edge, openFor, endFor, edgeIds, STILL} from './opening.js';
import {camera, effect} from './effects.js';
import {dressOrder, nowOn} from './film.js';
import {c01, mix, POP, LAND, REST, GLIDE, LEAVE, BOTH, WHIP} from './ease.js';

export const length = st => openFor(st) + st.fits.length * st.pace + endFor(st);
// What is on screen at t: the opening (n = -1), fit n, or the ending (n = the number of fits), and for how long already.
export function where(st, t) {
  const o = openFor(st), N = st.fits.length, e = 1e-6; if (t < o - e) return {n: -1, u: t}; t -= o;
  if (t >= N * st.pace - e) return {n: N, u: Math.max(0, t - N * st.pace)};
  const n = Math.min(N - 1, t / st.pace + e | 0); return {n, u: Math.max(0, t - n * st.pace)};
}
const edgeAt = (st, n) => n < 0 ? 'open' : n >= st.fits.length ? 'end' : null;
// The clothes needed for moment n, so the video never holds more pictures than those of n and the one before.
export const idsFor = (st, n) => { const e = edgeAt(st, n); return e ? e === 'end' || st.open?.on ? edgeIds(st, e) : [] : st.fits[n].items.map(i => i.id); };

const PUSH = 1.08; // how close Zoom gets by the end of a fit
// Each fit, and each piece in it, can have its own animation. Without one it follows the slideshow.
export const motionOf = (st, n) => st.fits[n].m || st.motion;
export const transOf = (st, n) => { if (!n && !openFor(st)) return 'cut'; const q = st.fits[n]?.tr || st.trans || 'flow'; return (!n || edgeAt(st, n)) && q === 'flow' ? 'fade' : q; };

// How long the clothes of one fit take to arrive, in seconds.
function arrive(st, n) {
  const m = motionOf(st, n), d = st.pace; if (st.steps) return d * .8; const q = Math.min({pop: .62, drop: .78, slide: .62, zoom: .45, cut: .3, flip: 0, layers: 1.35, rise: .7, spin: .7, fade: .55, stamp: .8, swing: .9, burst: .6, turn: .7, glitch: .55, orbit: .85}[m], d * (m === 'layers' ? .72 : .55));
  return st.fits[n].items.some(i => i.m) ? Math.max(q, Math.min(.7, d * .55)) : q;
}
// How long the change to fit n takes, and when its clothes start to come in.
function cross(st, n) { const q = transOf(st, n), T = Math.min({fade: .4, push: .5, up: .5, cover: .55, whip: .46, zoom: .5, circle: .55, blinds: .5, flash: .36, rip: .6, glitch: .4, pixel: .5, doors: .55, turn: .55, spin: .55, slices: .55}[q] || 0, st.pace * .45); return {q, T, lag: T * .45}; }

// How one piece comes in. p runs from 0 to 1.
const MOVES = {
  pop: p => ({al: c01(p * 5), sc: .55 + .45 * POP(p), dy: 46 * (1 - GLIDE(p))}),
  drop: (p, i, W, H) => ({al: p ? 1 : 0, dy: -(1 - LAND(p)) * H * 1.1, rot: (1 - REST(p)) * (i % 2 ? .2 : -.2)}),
  slide: (p, i, W) => ({dx: (1 - REST(p)) * W * 1.15}),
  rise: (p, i, W, H) => ({al: p ? 1 : 0, dy: (1 - REST(p)) * H * 1.1}),
  spin: p => ({al: c01(p * 4), rot: (1 - LAND(p)) * -2.8, sc: .3 + .7 * GLIDE(p)}),
  fade: p => ({al: BOTH(p)}),
  cut: p => ({al: p ? 1 : 0}),
  stamp: (p, i) => ({al: c01(p * 6), sc: 1 + 1.5 * (1 - GLIDE(p)), rot: (1 - GLIDE(p)) * (i % 2 ? .3 : -.3)}),
  swing: (p, i) => ({al: c01(p * 5), rot: (1 - POP(p)) * (i % 2 ? 1.1 : -1.1), dy: (1 - GLIDE(p)) * -60}),
  burst: (p, i, W, H, c) => ({al: c01(p * 5), dx: (1 - POP(p)) * c[0], dy: (1 - POP(p)) * c[1], sc: .3 + .7 * GLIDE(p)}),
  turn: p => ({al: c01(p * 6), sx: Math.cos((1 - GLIDE(p)) * Math.PI * 1.5)}),
  glitch: (p, i) => { const q = Math.floor(p * 9), r = n => chance(q + 5, i * 7 + n) - .5; return p >= 1 ? {al: 1} : {al: p ? .35 + .65 * chance(q, i) : 0, dx: r(1) * 170 * (1 - p), dy: r(2) * 50 * (1 - p), sc: 1 + r(3) * .3 * (1 - p)}; },
  orbit: (p, i, W, H) => { const q = 1 - GLIDE(p), a = q * 4 + i; return {al: c01(p * 4), dx: Math.cos(a) * q * W * .6, dy: Math.sin(a) * q * W * .6, rot: q * 3, sc: 1 - .5 * q}; },
  layers: (p, i, W, H) => ({al: c01(p * 4), sc: 1 + .22 * (1 - LAND(p)), dy: -(1 - LAND(p)) * H * .1}),
};
const DRESS = dressOrder; // the way you get dressed

// --- One moment --------------------------------------------------------------------------------
// ctx: {st, qr, shots, opts}. opts is what draw() needs. shots keeps whole pictures for the changes between fits.
// st.fx is an effect over everything, st.idle keeps the clothes moving, st.drift moves the background.
export function scene(g, t, k, ctx) {
  const {st, opts} = ctx, {n, u} = where(st, t), [W, H] = RATIOS[st.ratio].map(v => Math.round(v * k)); g.globalAlpha = 1; ctx.now = t; g.save(); camera(g, t, W, H, st);
  const {q, T, lag} = cross(st, n);
  if (n < 0 || q === 'flow' || q === 'cut') moment(g, u, k, ctx, n, q === 'flow');
  else if (u >= T) moment(g, u - lag, k, ctx, n);
  else {
    const was = shot(ctx, n - 1, k, W, H); let now = ctx.shots.get('now'); if (!now) ctx.shots.set('now', now = canvas(W, H));
    moment(now.getContext('2d'), Math.max(0, u - lag), k, ctx, n); CHANGE[q](g, c01(u / T), was, now, W, H, ctx, T, t); g.globalAlpha = 1;
  }
  g.restore(); effect(g, t, W, H, st); stamp(g, n, k, ctx);
}
const moment = (g, u, k, ctx, n, flow) => { const e = edgeAt(ctx.st, n); if (e) edge(g, u, k, ctx, e); else fitAt(g, u, k, ctx, n, flow); };
// The small "made using fashionsea". Not where the opening or the ending already says it.
function stamp(g, n, k, {st, opts}) { const e = edgeAt(st, n); if (!e || (e === 'open' && !st.open.by)) mark(g, st.fits[Math.max(0, Math.min(st.fits.length - 1, n))], st.ratio, k, opts); }
// Moment n standing still: for the board, the small pictures and separate pictures
export function still(g, n, k, ctx) {
  const {st, opts} = ctx, [W, H] = RATIOS[st.ratio].map(v => Math.round(v * k)), e = edgeAt(st, n), clear = !e && st.fits[n].L.bg === 'none'; ctx.now = 0;
  if (e) edge(g, st[e].secs, k, ctx, e); else draw(g, st.fits[n], st.ratio, k, {...opts, stamp: false}); if (!clear) effect(g, 1.3, W, H, st);
  if (e || !clear) stamp(g, n, k, ctx); else mark(g, st.fits[n], st.ratio, k, {...opts, back: false});
}
// The last look of one moment, kept while the next one takes over.
function shot(ctx, n, k, W, H) {
  let c = ctx.shots.get(n); if (c) return c; for (const [i, o] of ctx.shots) if (typeof i === 'number' && i !== n) { o.width = o.height = 0; ctx.shots.delete(i); }
  c = canvas(W, H); const {st} = ctx; moment(c.getContext('2d'), n < 0 ? st.open.secs : st.pace - cross(st, n).lag, k, ctx, n); ctx.shots.set(n, c); return c;
}

// Fit n on its own ground. flow: the clothes of the last fit leave while these come in.
function fitAt(g, u, k, ctx, n, flow) {
  const {st, opts} = ctx, [W, H] = RATIOS[st.ratio], d = st.pace, f = st.fits[n], m = motionOf(st, n), old = flow && m !== 'cut' && m !== 'flip' ? st.fits[n - 1] : null, tr = arrive(st, n), p = tr ? c01(u / tr) : 1;
  const F = frame(st.ratio, f.L), cx = W * k / 2, cy = (F.oy + 780 * F.s) * k; // zooms towards a low point, so the clothes never reach the name
  const centred = (q, fn) => { g.save(); g.translate(cx, cy); g.scale(q, q); g.translate(-cx, -cy); fn(); g.restore(); };
  const ground = (x, al) => { g.save(); g.globalAlpha = al; if (x.L.bg === 'none') { g.fillStyle = '#fff'; g.fillRect(0, 0, W * k, H * k); } else { g.scale(k, k); background(g, x.L, W, H, opts.photo, st.drift ? ctx.now : 0); } g.restore(); };
  const shown = x => x !== f || !st.count || st.count === 'plain' ? opts.sums(x) : st.count === 'count' ? opts.sums(x) * GLIDE(c01(u / Math.min(1.1, d * .7))) : u < d * .6 ? '$???' : opts.sums(x); // the price counts up, or stays secret for a while
  const clothes = (x, o) => draw(g, x, st.ratio, k, {...opts, sums: shown, back: false, over: true, stamp: false, ...o}), foot = (x, text) => { // Build with me: the name of the piece that lands now, and the price so far
    if (!st.steps || x !== f) return clothes(x, {part: 'foot', text}); const on = nowOn(f.items, opts.pieces), at = Math.min(on.length, Math.floor(c01(u / tr) * on.length * 1.001 + .95)), all = at >= on.length && u > tr; if (!at) return;
    clothes({...x, name: all ? x.name : opts.pieces[on[at - 1].id].t || x.name, items: on.slice(0, at)}, {part: 'foot', text: 1, sums: st.count === 'guess' ? shown : opts.sums});
  };

  const out = Math.min(.3, tr * .5), swap = old ? BOTH(c01(u / Math.min(.5, tr * .8))) : 1; // the last fit is gone before the new one is complete
  ground(old && swap < 1 ? old : f, 1); if (old && swap < 1) ground(f, swap);
  const gone = old ? c01(u / out) : 1, late = old ? c01(p * 2 - 1) : p; // one name leaves, then the next comes
  if (gone < 1) {
    const zoomed = motionOf(st, n - 1) === 'zoom' ? PUSH : 1, away = 1 - .05 * LEAVE(gone);
    centred(zoomed, () => clothes(old, {part: 'clothes', text: 1 - gone, move: () => m === 'slide' ? {dx: -LEAVE(gone) * W * 1.25} : m === 'drop' ? {dy: LEAVE(gone) * H * 1.15} : m === 'rise' ? {dy: -LEAVE(gone) * H * 1.15} : {al: 1 - gone, sc: away}})); foot(old, 1 - gone);
  }

  // When each piece starts, and how long it takes
  const layers = m === 'layers', line = [...f.items].sort((a, b) => (layers ? DRESS.indexOf(opts.pieces[a.id].s) - DRESS.indexOf(opts.pieces[b.id].s) : 0) || a.z - b.z), wait = layers && old ? out * .6 : 0;
  const each = layers ? Math.min(.42, tr * (st.steps ? .8 / Math.max(2, line.length) : .5)) : tr * .62, step = line.length > 1 ? (tr - wait - each) / (line.length - 1) : 0, when = i => each ? c01((u - wait - line.indexOf(i) * step) / each) : 1;
  const beat = u * 10 + 1e-6 | 0, quick = Math.max(1, Math.ceil(f.items.length / Math.max(1, d * 10 * .55))); // Flipbook: laid down one per beat, and trembling like paper
  const from = i => [(400 - i.x) * F.s, (500 - i.y) * F.s]; // the way from the middle, for Burst
  const enter = (i, count, item) => {
    if (item.m && MOVES[item.m]) return MOVES[item.m](when(item), i, W, H, from(item));
    if (m === 'cut') return {al: 1}; if (m === 'zoom') return {al: BOTH(p)};
    if (m !== 'flip') return MOVES[m](when(item), i, W, H, from(item));
    if (i > beat * quick) return {al: 0}; const fresh = i > (beat - 1) * quick, r = q => chance(beat % 3 + 1, i * 5 + q) - .5;
    return {rot: r(0) * .05 + (fresh ? r(3) * .12 : 0), dx: r(1) * 7, dy: r(2) * 7, sc: fresh ? 1.06 : 1};
  };
  // Once a piece has landed it can keep moving a little
  const move = !st.idle || st.idle === 'none' || m === 'flip' ? enter : (i, count, item) => {
    const e = enter(i, count, item) || {}, v = c01((u - tr) / .5), a = u * 2.2 + i * 1.7; if (!v) return e; const o = {al: 1, sc: 1, rot: 0, dx: 0, dy: 0, ...e};
    if (st.idle === 'float') o.dy += Math.sin(a) * 13 * v; if (st.idle === 'sway') o.rot += Math.sin(a) * .06 * v; if (st.idle === 'breathe') o.sc *= 1 + Math.sin(a * 1.3) * .03 * v;
    if (st.idle === 'jitter') { const b = Math.floor(u * 8), r = q => chance(b + 1, i * 5 + q) - .5; o.rot += r(1) * .07 * v; o.dx += r(2) * 9 * v; o.dy += r(3) * 9 * v; } return o;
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
  rip: (g, p, a, b, W, H) => { // torn like paper, the two halves slide apart
    g.drawImage(b, 0, 0); const q = LEAVE(p) * .7 + p * .3, N = 26, x = i => W / 2 + (chance(21, i) - .5) * W * .07; for (const s of [-1, 1]) {
      g.save(); g.translate(s * q * W * .72, q * H * .1); g.rotate(s * q * .16); const path = o => { g.beginPath(); for (let i = 0; i <= N; i++) g.lineTo(x(i) + o, i / N * H); g.lineTo(s < 0 ? -9 : W + 9, H); g.lineTo(s < 0 ? -9 : W + 9, 0); g.closePath(); };
      path(-s * W * .012); g.shadowColor = 'rgba(12,26,31,.4)'; g.shadowBlur = W * .03; g.fillStyle = '#fff'; g.fill(); g.shadowColor = 'transparent'; path(0); g.clip(); g.drawImage(a, 0, 0); g.restore(); } },
  glitch: (g, p, a, b, W, H, ctx, T, t) => { const s = Math.floor(t * 12), N = 16, h = H / N, r = i => chance(s % 89 + 2, i), far = Math.sin(p * Math.PI); for (let i = 0; i < N; i++) { const c = r(i) < p * 1.3 - .15 ? b : a, y = Math.floor(i * h), z = Math.min(H - y, Math.ceil(h)); g.drawImage(c, 0, y, W, z, 0, y, W, z); g.drawImage(c, 0, y, W, z, (r(i + 30) - .5) * W * .3 * far, y, W, z); } g.globalCompositeOperation = 'multiply'; g.globalAlpha = .6 * far; for (let i = 0; i < 4; i++) { g.fillStyle = ['#ff3d5a', '#3de0ff'][i % 2]; g.fillRect(0, r(i + 60) * H, W, H * .03 * (1 + r(i + 70) * 2)); } g.globalCompositeOperation = 'source-over'; },
  pixel: (g, p, a, b, W, H, ctx) => { const z = ctx.shots.get('tiny') || canvas(W / 4, H / 4); ctx.shots.set('tiny', z); const w = Math.min(z.width, Math.round(W / Math.max(4, W / 14 * Math.sin(p * Math.PI)))), h = Math.max(1, Math.round(w * H / W)), y = z.getContext('2d'); if (p < .04 || p > .96 || w >= z.width) { g.drawImage(p < .5 ? a : b, 0, 0); return; } y.drawImage(p < .5 ? a : b, 0, 0, w, h); g.imageSmoothingEnabled = false; g.drawImage(z, 0, 0, w, h, 0, 0, W, H); g.imageSmoothingEnabled = true; },
  doors: (g, p, a, b, W, H) => { const q = BOTH(p), s = .86 + .14 * q, w = Math.round(W / 2), x = Math.round(q * w); g.fillStyle = INK; g.fillRect(0, 0, W, H); g.drawImage(b, W / 2 * (1 - s), H / 2 * (1 - s), W * s, H * s); g.shadowColor = 'rgba(12,26,31,.5)'; g.shadowBlur = W * .04; g.drawImage(a, 0, 0, w, H, -x, 0, w, H); g.drawImage(a, w, 0, W - w, H, w + x, 0, W - w, H); g.shadowColor = 'transparent'; },
  turn: (g, p, a, b, W, H) => { const c = Math.abs(Math.cos(BOTH(p) * Math.PI)), s = 1 - .14 * Math.sin(p * Math.PI); g.fillStyle = INK; g.fillRect(0, 0, W, H); g.drawImage(p < .5 ? a : b, W / 2 * (1 - c * s), H / 2 * (1 - s), Math.max(1, W * c * s), H * s); },
  spin: (g, p, a, b, W, H) => { const s = 1 - LEAVE(p); g.drawImage(b, 0, 0); if (s < .01) return; g.save(); g.translate(W / 2, H / 2); g.rotate(LEAVE(p) * 5); g.scale(s, s); g.shadowColor = 'rgba(12,26,31,.4)'; g.shadowBlur = W * .05; g.drawImage(a, -W / 2, -H / 2); g.restore(); },
  slices: (g, p, a, b, W, H) => { const N = 6; g.drawImage(a, 0, 0); for (let i = 0; i < N; i++) { const y = Math.round(i * H / N), h = Math.round((i + 1) * H / N) - y, q = GLIDE(c01((p - i * .06) / .7)); g.drawImage(b, 0, y, W, h, Math.round((i % 2 ? 1 : -1) * (1 - q) * W), y, W, h); } },
  // The camera swings: both pictures side by side, smeared while it is fast. Ten shifted copies would show
  // as stripes, so the pictures are first squeezed sideways by one shift: that fills the gaps.
  whip: (g, p, a, b, W, H, ctx, T) => {
    const at = q => WHIP(c01(q)), N = 10, from = at(p - .035 / T), to = at(p), slim = Math.ceil(W / Math.max(1, (to - from) * W / (N - 1)));
    const strip = ctx.strip ||= canvas(W * 2, H), z = strip.getContext('2d'); z.imageSmoothingQuality = 'medium'; z.clearRect(0, 0, slim * 2, H); z.drawImage(a, 0, 0, slim, H); z.drawImage(b, slim, 0, slim, H);
    for (let i = 0; i < N; i++) { g.globalAlpha = 1 / (i + 1); g.drawImage(strip, 0, 0, slim * 2, H, -(from + (to - from) * i / (N - 1)) * W, 0, W * 2, H); }
  },
};

// True when this moment looks exactly like the one before, so the video can reuse the picture.
const busy = st => (st.fx && st.fx !== 'none') || st.drift || (st.idle && st.idle !== 'none');
export function same(t, before, st) {
  if (before < 0 || busy(st)) return false; const a = where(st, t), b = where(st, before); if (a.n !== b.n) return false;
  const {T, lag} = cross(st, a.n), e = edgeAt(st, a.n), x = a.u - lag, y = b.u - lag; if (e) return st[e].look !== 'wall' && b.u >= T && y >= STILL;
  const m = motionOf(st, a.n); if (b.u < T || m === 'zoom' || y < arrive(st, a.n) || (st.count === 'count' && y < 1.1) || (st.count === 'guess' && y < st.pace * .6)) return false;
  return m !== 'flip' || (x * 10 + 1e-6 | 0) === (y * 10 + 1e-6 | 0);
}
