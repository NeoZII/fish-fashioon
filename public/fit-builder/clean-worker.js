// Cleans up a photo somebody adds: takes the background away and sharpens small pictures. Everything runs on their own device,
// the photo is never sent anywhere. cut.onnx finds the piece, sharp.onnx draws a small picture four times as large (see ai1/LICENSES.txt).
import * as ort from './ai1/ort.mjs';
const N = 320, BIG = 1400, SMALL = 900, TILE = 160, PAD = 8, here = p => new URL('./ai1/' + p, import.meta.url).href;
const surface = (w, h) => new OffscreenCanvas(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), ctx = c => { const g = c.getContext('2d', {willReadFrequently: true}); g.imageSmoothingQuality = 'high'; return g; };
const scaled = (im, w, h, x = 0, y = 0, sw = im.width, sh = im.height) => { const c = surface(w, h); ctx(c).drawImage(im, x, y, sw, sh, 0, 0, c.width, c.height); return c; };
const c01 = v => v < 0 ? 0 : v > 1 ? 1 : v;

let ready, cutter, sharper;
const engine = () => ready ||= (async () => {
  const r = await fetch(here('ort-run.wasm.gz')); if (!r.ok) throw Error('engine ' + r.status);
  let b = new Uint8Array(await r.arrayBuffer()); if (b[0] === 0x1f) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); // some servers unpack it on the way
  Object.assign(ort.env.wasm, {numThreads: 1, proxy: false, wasmBinary: b, wasmPaths: {mjs: here('ort-run.mjs')}}); ort.env.logLevel = 'error';
})();
const load = async (file, how) => { await engine(); return ort.InferenceSession.create(here(file), {executionProviders: how, logSeverityLevel: 3}); };

// Where is the piece? One number from 0 to 1 for each pixel of a 320 x 320 version.
async function look(im, x, y, w, h) {
  cutter ||= load('cut.onnx', ['wasm']); const s = await cutter, d = ctx(scaled(im, N, N, x, y, w, h)).getImageData(0, 0, N, N).data, a = new Float32Array(3 * N * N); let top = 1;
  for (let i = 0; i < d.length; i += 4) top = Math.max(top, d[i], d[i + 1], d[i + 2]);
  for (let i = 0; i < N * N; i++) { a[i] = (d[i * 4] / top - .485) / .229; a[i + N * N] = (d[i * 4 + 1] / top - .456) / .224; a[i + 2 * N * N] = (d[i * 4 + 2] / top - .406) / .225; }
  const y0 = (await s.run({x: new ort.Tensor('float32', a, [1, 3, N, N])})).y.data; let lo = 1, hi = 0; for (const v of y0) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return hi < .3 ? null : Float32Array.from(y0, v => (v - lo) / (hi - lo));
}
// The same numbers at another size
function stretch(m, mw, mh, w, h) {
  const o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { const v = Math.min(mh - 1, Math.max(0, (y + .5) * mh / h - .5)), y0 = v | 0, y1 = Math.min(mh - 1, y0 + 1), fy = v - y0; for (let x = 0; x < w; x++) { const u = Math.min(mw - 1, Math.max(0, (x + .5) * mw / w - .5)), x0 = u | 0, x1 = Math.min(mw - 1, x0 + 1), fx = u - x0; o[y * w + x] = (m[y0 * mw + x0] * (1 - fx) + m[y0 * mw + x1] * fx) * (1 - fy) + (m[y1 * mw + x0] * (1 - fx) + m[y1 * mw + x1] * fx) * fy; } }
  return o;
}
const bounds = (m, w, h, t) => { let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x] > t) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return x1 < 0 ? null : {x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1}; };

function box(a, w, h, r) { // average of the neighbours, in steps that cost the same for any r
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) { let s = 0, n = 0; const q = y * w; for (let x = 0; x < Math.min(r, w); x++) { s += a[q + x]; n++; } for (let x = 0; x < w; x++) { if (x + r < w) { s += a[q + x + r]; n++; } if (x - r - 1 >= 0) { s -= a[q + x - r - 1]; n--; } t[q + x] = s / n; } }
  for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let y = 0; y < Math.min(r, h); y++) { s += t[y * w + x]; n++; } for (let y = 0; y < h; y++) { if (y + r < h) { s += t[(y + r) * w + x]; n++; } if (y - r - 1 >= 0) { s -= t[(y - r - 1) * w + x]; n--; } o[y * w + x] = s / n; } }
  return o;
}
// Lets the soft outline follow the edges in the photo (a guided filter)
function follow(m, d, w, h, r, eps) {
  const n = w * h, out = new Float32Array(n);
  for (let c = 0; c < 3; c++) {
    const I = new Float32Array(n), II = new Float32Array(n), Ip = new Float32Array(n); for (let i = 0; i < n; i++) { const v = I[i] = d[i * 4 + c] / 255; II[i] = v * v; Ip[i] = v * m[i]; }
    const mI = box(I, w, h, r), mp = box(m, w, h, r), a = box(II, w, h, r), b = box(Ip, w, h, r), v = new Float32Array(n);
    for (let i = 0; i < n; i++) { v[i] = Math.max(0, a[i] - mI[i] * mI[i]); a[i] = (b[i] - mI[i] * mp[i]) / (v[i] + eps); b[i] = mp[i] - a[i] * mI[i]; }
    const A = box(a, w, h, r), B = box(b, w, h, r); for (let i = 0; i < n; i++) out[i] += (A[i] * I[i] + B[i]) / 3;
  }
  return out;
}

// A photo on one plain colour: the colour itself shows where the edge is, sharper than the search above can
function plain(d, w, h, m) {
  const edge = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  const mid = n => { const a = edge.map(p => d[p * 4 + n]).sort((x, y) => x - y); return a[a.length >> 1]; }, bg = [mid(0), mid(1), mid(2)], far = p => Math.max(Math.abs(d[p * 4] - bg[0]), Math.abs(d[p * 4 + 1] - bg[1]), Math.abs(d[p * 4 + 2] - bg[2]));
  if (edge.filter(p => far(p) < 14).length < edge.length * .7) return null;
  const n = w * h, off = new Uint8Array(n), todo = []; let sure = m ? 0 : 1; if (m) for (let i = 0; i < n; i++) if (m[i] > .9) sure++; if (!sure) return null;
  const spread = (from, near, block) => { todo.push(...from); for (const p of from) off[p] = 1; while (todo.length) { const p = todo.pop(), x = p % w; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < n && !off[q] && far(q) < near && !(m && m[q] > block)) { off[q] = 1; todo.push(q); } } };
  spread(edge.filter(p => far(p) < 14 && !(m && m[p] > .8)), 14, .8);
  if (m) for (let i = 0; i < n; i++) if (!off[i] && m[i] < .5 && far(i) < 7) spread([i], 10, .6); // gaps, such as inside a bracelet
  const seen = new Uint8Array(n); for (let i = 0; i < n; i++) { // a large gap in exactly the background colour. Cloth is never that even
    if (off[i] || seen[i] || far(i) > 3) continue; const all = [i]; let sum = 0, two = 0; seen[i] = 1; for (let k = 0; k < all.length; k++) { const p = all[k], x = p % w, v = far(p); sum += v; two += v * v; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < n && !off[q] && !seen[q] && far(q) <= 3) { seen[q] = 1; all.push(q); } }
    const k = all.length; if (k > n * .03 && sum / k < 2 && two / k - (sum / k) ** 2 < .4) for (const p of all) off[p] = 1;
  }
  if (m) { const near = box(Float32Array.from(m, v => v > .3 ? 1 : 0), w, h, Math.round(Math.max(w, h) / 150)); for (let i = 0; i < n; i++) if (near[i] < .05) off[i] = 1; } // shadows and rails further away
  const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = off[i] ? 0 : 1; const s = box(o, w, h, 1); for (let i = 0; i < n; i++) o[i] = c01((s[i] - .3) / .6) * (off[i] ? .6 : 1); return o;
}
// Loose bits that are much smaller than the piece go
function tidy(m, w, h) {
  const n = w * h, id = new Int32Array(n), size = [0], todo = [];
  for (let i = 0; i < n; i++) { if (id[i] || m[i] < .35) continue; const k = size.length; let s = 0; id[i] = k; todo.push(i); while (todo.length) { const p = todo.pop(), x = p % w; s++; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < n && !id[q] && m[q] >= .35) { id[q] = k; todo.push(q); } } size.push(s); }
  const most = Math.max(...size), near = new Uint8Array(n); for (let i = 0; i < n; i++) if (id[i] && size[id[i]] >= most * .04) near[i] = 1;
  const soft = box(Float32Array.from(near), w, h, 2); for (let i = 0; i < n; i++) if (!near[i] && !soft[i]) m[i] = 0; return most / n;
}

// Holes in the middle of the piece where the search was only unsure, such as the inside of a shoe
function fill(o, m, w, h) {
  const n = w * h, out = new Uint8Array(n), todo = [], step = (p, list, ok) => { const x = p % w; for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < n && !out[q] && ok(q)) { out[q] = 1; list.push(q); } }, low = q => o[q] < .6;
  const start = p => { if (!out[p] && low(p)) { out[p] = 1; todo.push(p); } }; for (let x = 0; x < w; x++) { start(x); start((h - 1) * w + x); } for (let y = 0; y < h; y++) { start(y * w); start(y * w + w - 1); }
  while (todo.length) step(todo.pop(), todo, low);
  for (let i = 0; i < n; i++) { if (out[i] || !low(i)) continue; const all = [i]; out[i] = 1; let s = 0; for (let k = 0; k < all.length; k++) { s += m[all[k]]; step(all[k], all, low); } if (s / all.length > .18) for (const p of all) o[p] = 1; }
  for (let i = 0; i < n; i++) if (!out[i] && o[i] < 1) { const x = i % w; if (x > 1 && x < w - 2 && i > 2 * w && i < n - 2 * w && ![i - 2, i + 2, i - 2 * w, i + 2 * w].some(q => o[q] < .6)) o[i] = 1; }
}

// The outline of the piece, or null when none is found. Returned at the size of c.
async function outline(c) {
  const w = c.width, h = c.height, d = ctx(c).getImageData(0, 0, w, h).data; let m = null;
  const one = await look(c, 0, 0, w, h);
  if (one) {
    m = stretch(one, N, N, w, h); const b = bounds(m, w, h, .5);
    if (b) { // a second, closer look at only the piece
      const p = Math.max(b.w, b.h) * .1, x = Math.max(0, Math.round(b.x - p)), y = Math.max(0, Math.round(b.y - p)), bw = Math.min(w, Math.round(b.x + b.w + p)) - x, bh = Math.min(h, Math.round(b.y + b.h + p)) - y;
      if (bw * bh < w * h * .8 && bw > 20 && bh > 20) {
        const two = await look(c, x, y, bw, bh);
        if (two) { const t = stretch(two, N, N, bw, bh); let both = 0, any = 0; for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) { const A = m[(y + j) * w + x + i] > .5, B = t[j * bw + i] > .5; both += A && B; any += A || B; }
          if (both > any * .75) { const o = new Float32Array(w * h); for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) o[(y + j) * w + x + i] = t[j * bw + i] * .7 + m[(y + j) * w + x + i] * .3; m = o; } }
      }
    }
  }
  const flat = plain(d, w, h, m); let out = flat;
  if (!flat) { if (!m) return null; const r = Math.max(3, Math.round(Math.max(w, h) / 130)); out = follow(m, d, w, h, r, 2e-4); for (let i = 0; i < out.length; i++) { const v = m[i] > .97 ? Math.max(out[i], .9) : m[i] < .03 ? 0 : out[i]; out[i] = c01((v - .25) / .5); } fill(out, m, w, h); }
  const part = tidy(out, w, h); return part < .004 ? null : out;
}

// Edge pixels still carry some of the old background. They take the colour of the cloth next to them.
function bleed(I) {
  const {data: d, width: w, height: h} = I, n = w * h, known = new Uint8Array(n); let ring = [];
  for (let i = 0; i < n; i++) known[i] = d[i * 4 + 3] > 244 ? 1 : 0;
  const around = p => { const x = p % w; return [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w, x ? p - w - 1 : -1, x < w - 1 ? p - w + 1 : -1, x ? p + w - 1 : -1, x < w - 1 ? p + w + 1 : -1].filter(q => q >= 0 && q < n); };
  for (let i = 0; i < n; i++) if (!known[i] && around(i).some(q => known[q])) ring.push(i);
  for (let step = 0; step < 14 && ring.length; step++) {
    const set = ring.map(p => { let r = 0, g = 0, b = 0, k = 0; for (const q of around(p)) if (known[q] === 1) { r += d[q * 4]; g += d[q * 4 + 1]; b += d[q * 4 + 2]; k++; } return [p, r / k, g / k, b / k]; }), next = new Set;
    for (const [p, r, g, b] of set) { d[p * 4] = r; d[p * 4 + 1] = g; d[p * 4 + 2] = b; known[p] = 1; } for (const [p] of set) for (const q of around(p)) if (!known[q]) next.add(q); ring = [...next];
  }
}

// Draws a small picture four times as large, in overlapping squares. Gives up when the device would need too long.
async function enlarge(c) {
  sharper ||= (async () => { try { if (await navigator.gpu?.requestAdapter()) return {s: await load('sharp.onnx', ['webgpu']), gpu: true}; } catch {} return {s: await load('sharp.onnx', ['wasm'])}; })();
  const {s, gpu} = await sharper, w = c.width, h = c.height, g = ctx(c), out = surface(w * 4, h * 4), G = out.getContext('2d'), cols = Math.ceil(w / TILE), rows = Math.ceil(h / TILE), F = TILE + 2 * PAD, wide = surface(w + 2 * PAD, h + 2 * PAD), W = ctx(wide), t0 = performance.now(); let done = 0;
  W.drawImage(c, 0, 0, w, h, 0, 0, wide.width, wide.height); W.drawImage(c, PAD, PAD);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const d = W.getImageData(x * TILE, y * TILE, F, F).data, n = F * F, a = new Float32Array(3 * n); for (let i = 0; i < n; i++) { a[i] = d[i * 4] / 255; a[i + n] = d[i * 4 + 1] / 255; a[i + 2 * n] = d[i * 4 + 2] / 255; }
    const r = await s.run({x: new ort.Tensor('float32', a, [1, 3, F, F])}), o = r.y.data ?? await r.y.getData(), S = TILE * 4, I = new ImageData(S, S), D = I.data, L = F * 4, M = L * L; if (performance.now() - t0 > 25000 && done < cols * rows / 2) return null;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const p = (j + PAD * 4) * L + i + PAD * 4, q = (j * S + i) * 4; D[q] = o[p] * 255; D[q + 1] = o[p + M] * 255; D[q + 2] = o[p + 2 * M] * 255; D[q + 3] = 255; }
    G.putImageData(I, x * S, y * S); done++; if (!gpu && done === 1 && (performance.now() - t0) * cols * rows > 20000) return null;
  }
  G.globalAlpha = .35; G.imageSmoothingQuality = 'high'; G.drawImage(c, 0, 0, w * 4, h * 4); G.globalAlpha = 1; return out; // some of the photo itself, so cloth keeps its texture
}

async function clean(im) {
  const z = Math.min(5, 1000 / Math.max(im.width, im.height)), small = scaled(im, im.width * z, im.height * z), w = small.width, h = small.height, d = ctx(small).getImageData(0, 0, w, h).data; let clear = 0, m;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 20) clear++;
  if (clear > w * h * .05) { m = new Float32Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255; } else m = await outline(small);
  if (!m) return {found: false};
  const b = bounds(m, w, h, .1); if (!b || b.w < 8 || b.h < 8) return {found: false};
  const M = new ImageData(w, h); for (let i = 0; i < m.length; i++) M.data[i * 4 + 3] = m[i] * 255; const mask = surface(w, h); ctx(mask).putImageData(M, 0, 0);
  const sx = im.width / w, sy = im.height / h, cw = b.w * sx, ch = b.h * sy, fit = Math.min(1, BIG / Math.max(cw, ch)); let c = scaled(im, cw * fit, ch * fit, b.x * sx, b.y * sy, cw, ch), sharp = false;
  const cover = to => { const g = to.getContext('2d'); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingQuality = 'high'; g.drawImage(mask, b.x, b.y, b.w, b.h, 0, 0, to.width, to.height); g.globalCompositeOperation = 'source-over'; };
  cover(c); const g = ctx(c), I = g.getImageData(0, 0, c.width, c.height); bleed(I);
  if (Math.max(c.width, c.height) < SMALL) {
    const solid = new ImageData(new Uint8ClampedArray(I.data), I.width, I.height); for (let i = 3; i < solid.data.length; i += 4) solid.data[i] = 255; const base = surface(c.width, c.height); ctx(base).putImageData(solid, 0, 0);
    const big = await enlarge(base).catch(() => null), k = Math.min(4, BIG / Math.max(c.width, c.height)); sharp = !!big; c = scaled(big || base, c.width * k, c.height * k); cover(c);
  } else g.putImageData(I, 0, 0);
  return {found: true, sharp, blob: await c.convertToBlob({type: 'image/png'}), w: c.width, h: c.height};
}

let last = Promise.resolve();
onmessage = ({data: {n, im, warm}}) => { if (warm) { (cutter ||= load('cut.onnx', ['wasm'])).catch(() => { cutter = ready = null; }); return; } last = last.then(async () => { try { postMessage({n, ...await clean(im)}); } catch (e) { cutter = ready = sharper = null; postMessage({n, error: String(e?.message || e)}); } finally { im.close(); } }); };
