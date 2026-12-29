// What a fit is: picture sizes, layouts, and the short code used in links.
// No browser features in here, so the page, the video worker and the server (link previews) share it.
export const RATIOS = {'4:5': [1000, 1250], '9:16': [1000, 1778], '1:1': [1000, 1000], '16:9': [1778, 1000]};
export const INK = '#0c1a1f';
export const SLOTS = ['outer', 'top', 'bottom', 'shoes', 'head', 'extra', 'own'];
export const SHADOWS = ['none', 'soft', 'lifted', 'hard', 'long', 'cast', 'glow', 'sticker'];
export const ARR = ['collage', 'worn', 'grid', 'scatter'];
// New motions go at the end: links store the position in this list.
export const MOTION = ['pop', 'drop', 'slide', 'zoom', 'cut', 'whip', 'flip', 'layers', 'rise', 'spin', 'fade', 'stamp', 'swing', 'burst', 'turn', 'glitch', 'orbit'];
// From one fit to the next. Flow: the old clothes leave while the new ones come in.
export const TRANS = ['flow', 'cut', 'fade', 'push', 'up', 'cover', 'whip', 'zoom', 'circle', 'blinds', 'flash', 'rip', 'glitch', 'pixel', 'doors', 'turn', 'spin', 'slices'];
export const PATTERNS = ['none', 'grid', 'dots', 'check', 'stripes', 'rays', 'fade', 'stars', 'paper'];
// Text, stickers and drawings are pieces too, with their own kind of id. They have no price and are never counted.
export const isBit = id => id[0] === 'b';
export const GROUND = ['#ffffff', '#e3ecee', '#efe7dc', '#d5d8d9', '#e9d3d0', '#b9c8d6', '#1b2a30'];
export const LOOK = {sh: 'soft', sa: 40, sd: 45, dir: 90, sc: INK, gc: '#4fc3e8', bg: 'solid', c: '#ffffff', name: true, total: true, tags: false, mark: true, pat: 'none'};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const newFit = (o = {}) => ({items: [], name: 'Low tide', lock: null, L: {...LOOK}, arr: 'collage', ...o});

// Where TikTok and Reels put their own buttons and captions on a 1080 x 1920 video (the larger of the two).
export const COVERED = {top: 210, bottom: 370, right: 130, left: 60};

export const CAP = 118; // room for two lines of text above the clothes
// Clothes live in an 800 x 1000 space that is fitted into the picture, whatever its size.
// The name, the price and the badge sit under them. In 9:16 everything stays clear of the app buttons.
export function frame(ratio, L) {
  const [W, H] = RATIOS[ratio], tall = ratio === '9:16', u = 1000 / 1080;
  const top = (tall ? COVERED.top * u : 45) + (L.cap ? CAP : 0), end = tall ? H - COVERED.bottom * u - 14 : H - 34, side = tall ? 88 : 45, edge = tall ? COVERED.right * u + 6 : 60;
  const title = L.name || L.total, under = L.mark || L.total, foot = (title ? tall ? 74 : 62 : 0) + (under ? 52 : 0) + (title || under ? 14 : 0);
  const s = Math.min((W - 2 * side) / 800, (end - top - foot) / 1000);
  return {W, H, s, top, ox: (W - 800 * s) / 2, oy: top + (end - top - foot - 1000 * s) / 2, edge, end, base: end - (under ? 66 : 14)};
}

// Per slot: centre x, centre y, box width, box height, layer, turn. Space is 800 x 1000.
const BOX = {
  collage: {outer: [255, 300, 420, 410, 3], top: [575, 325, 350, 345, 2], bottom: [430, 700, 390, 520, 1], shoes: [160, 835, 215, 225, 4], head: [600, 92, 170, 150, 5], extra: [685, 640, 175, 185, 6], own: [400, 500, 320, 320, 7]},
  worn: {outer: [535, 345, 420, 420, 1, 7], top: [350, 340, 400, 380, 3], bottom: [365, 705, 390, 500, 2], shoes: [665, 870, 210, 200, 4], head: [350, 82, 170, 145, 5], extra: [685, 645, 170, 175, 6], own: [400, 500, 320, 320, 7]}};
// Always the same "random" number for the same seed, so a scattered fit looks the same on every device.
export const chance = (seed, n) => { let h = Math.imul(seed * 7919 + n * 104729 + 1, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };

// Places every piece the person has not moved by hand.
export function layout(f, P) {
  const slot = i => P[i.id].s, has = s => f.items.some(i => slot(i) === s), n = {}, free = f.items.filter(i => !i.moved && !isBit(i.id));
  if (f.arr === 'grid' || (f.arr !== 'scatter' && free.length > 1 && f.items.every(i => isBit(i.id) || slot(i) === 'own'))) { // only somebody's own photos: side by side, nobody knows what they show
    const c = free.length > 4 ? 3 : 2, rows = Math.ceil(free.length / c), w = 800 / c, h = Math.min(1000 / rows, w * 1.45), top = (1000 - h * rows) / 2;
    [...free].sort((a, b) => SLOTS.indexOf(slot(a)) - SLOTS.indexOf(slot(b))).forEach((i, q) => {
      const row = q / c | 0, last = row === rows - 1 ? free.length - c * row : c, r = P[i.id].r;
      i.w = Math.min(w * .86, h * .88 * r); i.x = (800 - last * w) / 2 + (q % c + .5) * w; i.y = top + (row + .5) * h; i.z = q; i.a = 0;
    });
    return f;
  }
  for (const i of free) {
    const s = slot(i), r = P[i.id].r, worn = f.arr === 'worn'; let b = [...(BOX[f.arr] || BOX.collage)[s]];
    if (s === 'outer' && !has('top')) b = worn ? [...BOX.worn.top.slice(0, 2), 430, 420, 3, 0] : [400, 320, 450, 430, 3];
    if (s === 'top' && !has('outer') && !worn) b = [400, 320, 450, 430, 3];
    n[s] = (n[s] || 0) + 1; const c = n[s] - 1;
    i.w = Math.min(b[2], b[3] * r); i.x = b[0] + (s === 'extra' && c > 1 ? -560 : 0); i.y = b[1] + (s === 'extra' ? [0, 165, -20, 125][c] ?? 0 : s === 'own' ? c * 40 : 0); i.z = b[4] + c * .01; i.a = b[5] || 0;
    if (f.arr === 'scatter') { const id = +i.id || c + 1, j = q => chance((f.seed || 0) + 1, id * 3 + q) - .5; i.x += j(0) * 110; i.y += j(1) * 80; i.a = j(2) * 46; }
  }
  return f;
}

// --- Links -------------------------------------------------------------------------------------
// A fit is packed bit by bit, so a normal one is about 35 characters. Pieces moved by hand cost 9 more each.
const BGS = ['solid', 'grad', 'none'], FLAGS = ['name', 'total', 'tags', 'mark'];
const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const sum = b => b.reduce((a, v) => (a * 31 + v) & 255, 7);
const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : d;
const scale = (v, a, b, bits) => Math.round((clamp(v, a, b) - a) / (b - a) * (2 ** bits - 1)), back = (v, a, b, bits) => a + v / (2 ** bits - 1) * (b - a);
const SPAN = {x: [-900, 1700, 12], y: [-900, 1900, 12], w: [40, 1300, 11], a: [-180, 180, 10]};

export function pack(f, ratio, P) {
  const bits = [], w = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); }, L = f.L, color = c => { c = parseInt(hex(c, INK).slice(1), 16); w(c >> 12, 12); w(c & 4095, 12); };
  const items = [...f.items].filter(i => P[i.id] && P[i.id].s !== 'own').sort((a, b) => a.z - b.z).slice(0, 15), name = new TextEncoder().encode(f.name || '').slice(0, 112);
  w(2, 4); w(Object.keys(RATIOS).indexOf(ratio), 2); w(Math.max(0, ARR.indexOf(f.arr)), 2); w(SHADOWS.indexOf(L.sh), 3); w(clamp(Math.round(L.sa), 0, 100), 7); w(clamp(Math.round(L.sd), 0, 100), 7); w(Math.round(clamp(L.dir, 0, 360) / 5), 7);
  for (const n of FLAGS) w(L[n] ? 1 : 0, 1);
  w(Math.max(0, BGS.indexOf(L.bg)), 2); const g = GROUND.indexOf(L.c); w(g < 0 ? 15 : g, 4); if (g < 0) color(L.c);
  w(L.sc === INK ? 0 : 1, 1); if (L.sc !== INK) color(L.sc);
  if (L.sh === 'glow') { w(L.gc === LOOK.gc ? 0 : 1, 1); if (L.gc !== LOOK.gc) color(L.gc); }
  if (f.arr === 'scatter') w((f.seed || 0) & 255, 8);
  w(items.length, 4);
  for (const i of items) { w(+i.id, 13); w(i.f ? 1 : 0, 1); w(i.moved ? 1 : 0, 1); if (i.moved) for (const n of ['x', 'y', 'w', 'a']) { const v = n === 'a' ? ((i.a + 180) % 360 + 360) % 360 - 180 : i[n]; w(scale(v, ...SPAN[n]), SPAN[n][2]); } }
  w(name.length, 7); for (const c of name) w(c, 8);
  const out = new Uint8Array(Math.ceil(bits.length / 8) + 1); bits.forEach((b, i) => out[i >> 3] |= b << 7 - (i & 7)); out[out.length - 1] = sum(out.subarray(0, -1)); return b64(out);
}

// A link can come from anyone, so every value is checked. Pieces that left the catalogue are skipped.
export function unpack(code, P) {
  try {
    const b = un64(code); if (b[0] === 91) return unpackOld(b, P); if (b[0] >> 4 !== 2 || sum(b.subarray(0, -1)) !== b[b.length - 1]) return null;
    let at = 0; const end = (b.length - 1) * 8, r = n => { if (at + n > end) throw Error('short'); let v = 0; while (n--) { v = v * 2 + (b[at >> 3] >> 7 - (at & 7) & 1); at++; } return v; }, color = () => '#' + r(24).toString(16).padStart(6, '0');
    r(4); const ratio = Object.keys(RATIOS)[r(2)], arr = ARR[r(2)], L = {...LOOK, sh: SHADOWS[r(3)], sa: clamp(r(7), 5, 100), sd: clamp(r(7), 0, 100), dir: clamp(r(7) * 5, 0, 360)};
    for (const n of FLAGS) L[n] = !!r(1);
    L.bg = BGS[r(2)] || 'solid'; const g = r(4); L.c = g === 15 ? color() : GROUND[g] || '#ffffff'; if (r(1)) L.sc = color(); if (L.sh === 'glow' && r(1)) L.gc = color();
    const f = newFit({arr, L}); if (arr === 'scatter') f.seed = r(8);
    let gone = 0; const n = r(4), seen = new Set;
    for (let q = 0; q < n; q++) {
      const i = {id: String(r(13)), f: !!r(1), moved: !!r(1), a: 0, z: q}; if (i.moved) for (const k of ['x', 'y', 'w', 'a']) i[k] = back(r(SPAN[k][2]), ...SPAN[k]);
      if (!Object.hasOwn(P, i.id)) gone++; else if (!seen.has(i.id)) { seen.add(i.id); f.items.push(i); }
    }
    const name = Uint8Array.from({length: r(7)}, () => r(8)); f.name = [...new TextDecoder().decode(name).replace(/[\u0000-\u001f\ufffd]/g, '')].slice(0, 28).join('');
    if (!f.items.length) return null; const order = [...f.items]; layout(f, P);
    let z = -1; for (const i of order) { if (i.moved) i.z = z + .001; z = i.z; } // keeps the order in which pieces overlap
    return {ratio, f, gone};
  } catch { return null; }
}

// The first links were packed as JSON. They keep working.
function unpackOld(b, P) {
  const [v, ratio, name, arr, l, items] = JSON.parse(new TextDecoder().decode(b)); if (v !== 1 || !Object.hasOwn(RATIOS, ratio)) return null;
  const num = (n, a, z) => Number.isFinite(n) ? clamp(n, a, z) : a, K = ['sh', 'sa', 'sd', 'dir', 'sc', 'gc', 'bg', 'c', 'name', 'total', 'tags', 'mark'], q = Object.fromEntries(K.map((n, i) => [n, l[i]])), seen = new Set;
  const L = {...LOOK, sh: SHADOWS.includes(q.sh) ? q.sh : 'soft', sa: num(q.sa, 5, 100), sd: num(q.sd, 0, 100), dir: num(q.dir, 0, 360), sc: hex(q.sc, INK), gc: hex(q.gc, LOOK.gc), bg: BGS.includes(q.bg) ? q.bg : 'solid', c: hex(q.c, '#ffffff'), name: !!q.name, total: !!q.total, tags: !!q.tags, mark: !!q.mark};
  const all = items.slice(0, 12), list = all.filter(i => Object.hasOwn(P, i[0]) && !seen.has(i[0]) && seen.add(i[0])).map(i => ({id: i[0], x: num(i[1], -900, 1700), y: num(i[2], -900, 1900), w: num(i[3], 40, 1300), a: num(i[4], -360, 360), z: num(i[5], -99, 99), f: !!i[6], moved: !!i[7]}));
  return list.length ? {ratio, f: newFit({name: String(name).slice(0, 28), arr: ARR.includes(arr) ? arr : 'collage', L, items: list}), gone: all.length - list.length} : null;
}

// A whole slideshow: fits joined by dots, then the motion and the time per fit.
export const packAll = (st, P, limit = 1e4) => {
  const tail = '~' + MOTION.indexOf(st.motion).toString(36) + Math.round(st.pace * 10).toString(36) + '~' + Math.max(0, TRANS.indexOf(st.trans)).toString(36); let s = '';
  for (const f of st.fits) { if (!f.items.some(i => P[i.id]?.s !== 'own')) continue; const c = pack(f, st.ratio, P); if (s && s.length + c.length + 1 + tail.length > limit) break; s += (s && '.') + c; }
  return s.includes('.') ? s + tail : s;
};
export function unpackAll(code, P) {
  const m = /^([\w.-]{8,4000})(?:~([0-9a-z])([0-9a-z]{1,2})(?:~([0-9a-z]))?)?$/.exec(code || ''); if (!m) return null;
  const all = m[1].split('.').slice(0, 20).map(c => unpack(c, P)).filter(Boolean); if (!all.length) return null;
  const motion = MOTION[parseInt(m[2], 36)], whip = motion === 'whip'; // whip was once a motion, now it is a change between fits
  return {ratio: all[0].ratio, fits: all.map(a => a.f), gone: all.reduce((a, q) => a + q.gone, 0), motion: whip ? 'cut' : motion, trans: whip ? 'whip' : TRANS[parseInt(m[4], 36)], pace: m[3] ? clamp(parseInt(m[3], 36) / 10, .4, 4) : undefined};
}
