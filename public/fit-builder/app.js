import * as dc from './discord.js';
import {live, RATIOS, INK, canvas, money, frame, draw, background, shade} from './draw.js';
const $ = i => document.getElementById(i);
const P = Object.fromEntries((await (await fetch('pieces.json')).json()).map(p => [p.id, {...p, src: `p/${p.id}.webp`, thumb: `t/${p.id}.webp`}]));
const PIECES = Object.values(P), OWN = [];
const SLOTS = [['outer', 'Jackets'], ['top', 'Tops'], ['bottom', 'Trousers'], ['shoes', 'Shoes'], ['head', 'Hats'], ['extra', 'Extras'], ['own', 'Yours']];
const MODES = [['free', 'Free build'], ['budget', 'Under $150'], ['lock', 'Piece of the day']];
const SHADOWS = [['none', 'None'], ['soft', 'Soft'], ['lifted', 'Lifted'], ['hard', 'Hard'], ['long', 'Long'], ['cast', 'Cast'], ['glow', 'Glow'], ['sticker', 'Sticker']];
const GROUND = ['#ffffff', '#e3ecee', '#efe7dc', '#d5d8d9', '#e9d3d0', '#b9c8d6', '#1b2a30'];
const ARR = [['collage', 'Collage'], ['worn', 'Worn'], ['grid', 'Grid'], ['scatter', 'Scatter']];
const MOTION = [['pop', 'Pop in'], ['drop', 'Drop'], ['slide', 'Slide'], ['zoom', 'Zoom'], ['cut', 'Cut']];
// Per slot: centre x, centre y, box width, box height, layer, turn. Space is 800 x 1000.
const BOX = {
  collage: {outer: [255, 300, 420, 410, 3], top: [575, 325, 350, 345, 2], bottom: [430, 700, 390, 520, 1], shoes: [160, 835, 215, 225, 4], head: [600, 92, 170, 150, 5], extra: [685, 640, 175, 185, 6], own: [400, 500, 320, 320, 7]},
  worn: {outer: [535, 345, 420, 420, 1, 7], top: [350, 340, 400, 380, 3], bottom: [365, 705, 390, 500, 2], shoes: [665, 870, 210, 200, 4], head: [350, 82, 170, 145, 5], extra: [685, 645, 170, 175, 6], own: [400, 500, 320, 320, 7]}};
const LOOK = {sh: 'soft', sa: 40, sd: 45, dir: 90, sc: INK, gc: '#4fc3e8', bg: 'solid', c: '#ffffff', name: true, total: true, tags: false, mark: true};
const newFit = (o = {}) => ({items: [], name: 'Low tide', lock: null, L: {...LOOK}, arr: 'collage', ...o});
let st = {v: 5, mode: 'free', ratio: '4:5', cur: 0, motion: 'pop', pace: 1.6, fits: [newFit()]};
let tab = 'outer', pane = 'clothes', sel = null, undo = [], redo = [], hue = '', photo = null, busy = false, playing = 0, drag = null, need = false, k = 1;
const fit = () => st.fits[st.cur];
const total = f => f.items.reduce((a, i) => a + (P[i.id]?.p || 0), 0), pick = a => a[Math.random() * a.length | 0];
const esc = s => s.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const copy = o => JSON.parse(JSON.stringify(o));
const keep = (s = JSON.stringify(st)) => { redo = []; undo.push(s); if (undo.length > 80) undo.shift(); };
const slot = i => P[i.id].s, has = (f, s) => f.items.some(i => slot(i) === s);
const pressed = (id, on, t) => `<button id="${id}" aria-pressed="${on}">${t}</button>`;

// Pictures
const imgs = new Map;
function image(id) { const e = imgs.get(id); if (e) return e.im; get(id); return null; }
function get(id) {
  let e = imgs.get(id); if (e) return e.p;
  e = {im: null}; imgs.set(id, e);
  e.p = (async () => { for (const wait of [0, 900]) { try { if (wait) await new Promise(r => setTimeout(r, wait)); const m = new Image; m.src = P[id].src; await m.decode(); e.im = m; paint(); return; } catch {} } imgs.delete(id); })();
  return e.p;
}
const ready = f => Promise.all(f.items.map(i => get(i.id)));
const opts = o => ({pieces: P, image, photo, sums: total, ...o});

// Arranging
function layout(f) {
  const n = {}, free = f.items.filter(i => !i.moved);
  if (f.arr === 'grid') {
    const c = free.length > 4 ? 3 : 2, rows = Math.ceil(free.length / c), w = 800 / c, h = Math.min(1000 / rows, w * 1.45), top = (1000 - h * rows) / 2, order = SLOTS.map(s => s[0]);
    [...free].sort((a, b) => order.indexOf(slot(a)) - order.indexOf(slot(b))).forEach((i, q) => {
      const row = q / c | 0, last = row === rows - 1 ? free.length - c * row : c, r = P[i.id].r;
      i.w = Math.min(w * .86, h * .88 * r); i.x = (800 - last * w) / 2 + (q % c + .5) * w; i.y = top + (row + .5) * h; i.z = q; i.a = 0;
    }); return;
  }
  for (const i of free) {
    const s = slot(i), r = P[i.id].r; let b = [...(BOX[f.arr] || BOX.collage)[s]];
    if (s === 'outer' && !has(f, 'top')) b = f.arr === 'worn' ? [...BOX.worn.top.slice(0, 2), 430, 420, 3, 0] : [400, 320, 450, 430, 3];
    if (s === 'top' && !has(f, 'outer') && f.arr !== 'worn') b = [400, 320, 450, 430, 3];
    n[s] = (n[s] || 0) + 1; const c = n[s] - 1;
    i.w = Math.min(b[2], b[3] * r); i.x = b[0] + (s === 'extra' && c > 1 ? -560 : 0); i.y = b[1] + (s === 'extra' ? [0, 165, -20, 125][c] ?? 0 : s === 'own' ? c * 40 : 0); i.z = b[4] + c * .01; i.a = b[5] || 0;
    if (f.arr === 'scatter') { i.j ??= [Math.random() - .5, Math.random() - .5, Math.random() - .5]; i.x += i.j[0] * 110; i.y += i.j[1] * 80; i.a = i.j[2] * 46; }
  }
}
function add(id) {
  const f = fit(), s = P[id].s, on = f.items.find(i => i.id === id), many = {extra: 4, own: 8}[s] || 1;
  if (id === f.lock || (f.lock && !on && slot({id: f.lock}) === s && many === 1)) return;
  keep(); if (on) f.items = f.items.filter(i => i !== on);
  else { const same = f.items.filter(i => slot(i) === s); if (same.length >= many) f.items = f.items.filter(i => i !== same[0]); f.items.push({id, a: 0}); }
  sel = null; layout(f); ui();
}
function mix(f) {
  const cap = st.mode === 'budget' ? 150 : 1e9;
  for (let t = 0; t < 500; t++) {
    const ids = f.lock ? [f.lock] : [];
    for (const [s] of SLOTS) { if (s === 'own' || (f.lock && P[f.lock].s === s)) continue; if (cap < 1e9 && (s === 'outer' || s === 'extra') && Math.random() < .6) continue; ids.push(pick(PIECES.filter(p => p.s === s)).id); }
    if (ids.reduce((a, i) => a + P[i].p, 0) <= cap) { f.items = ids.map(id => ({id, a: 0})); break; }
  }
  layout(f);
}
// The same piece for everyone each day, counted from the UTC date.
const daily = () => { const a = PIECES.filter(p => p.s === 'outer' || p.s === 'bottom'), d = Math.floor(Date.now() / 864e5); return a[(d * 7919) % a.length].id; };
function mode(m) {
  keep(); const f = fit(); st.mode = m; sel = null; f.lock = m === 'lock' ? daily() : null;
  if (f.lock) { f.items = [{id: f.lock, a: 0}]; tab = P[f.lock].s === 'bottom' ? 'outer' : 'top'; $('q').value = ''; layout(f); } else if (m === 'budget' && total(f) > 150) { f.items = []; mix(f); }
  ui();
}

// Board
function paint() { if (need || playing) return; need = true; requestAnimationFrame(() => { need = false; if (!playing) board(); }); }
function board() {
  const B = $('board'), [W, H] = RATIOS[st.ratio], c = $('cv'), w = B.clientWidth; if (!w) return; const px = Math.min(1800, Math.round(w * Math.min(2, devicePixelRatio || 1)));
  if (c.width !== px || c.height !== Math.round(px * H / W)) { c.width = px; c.height = Math.round(px * H / W); } k = px / W;
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, fit(), st.ratio, k, opts()); c.classList.toggle('clear', fit().L.bg === 'none');
  $('empty').hidden = !!fit().items.length; select();
}
function select() {
  const i = fit().items.find(q => q.id === sel), e = $('sel'); e.hidden = !i || !!playing; if (!i) return;
  const {W, H, s, ox, oy} = frame(st.ratio, fit().L), h = i.w / P[i.id].r;
  e.style.cssText = `width:${i.w * s / W * 100}%;height:${h * s / H * 100}%;left:${(ox + (i.x - i.w / 2) * s) / W * 100}%;top:${(oy + (i.y - h / 2) * s) / H * 100}%;transform:rotate(${i.a}deg)`;
}
const maps = new Map;
function solid(id, u, v) { // is there cloth at this point of the picture (0..1)?
  const im = image(id); if (!im || u < 0 || v < 0 || u > 1 || v > 1) return false; let m = maps.get(id);
  if (!m) { const w = 72, h = Math.max(8, Math.round(72 / P[id].r)), c = canvas(w, h), g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0, w, h); m = {w, h, d: g.getImageData(0, 0, w, h).data}; maps.set(id, m); }
  for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) { const a = Math.round(u * m.w) + x, b = Math.round(v * m.h) + y; if (a >= 0 && b >= 0 && a < m.w && b < m.h && m.d[(b * m.w + a) * 4 + 3] > 60) return true; }
  return false;
}
const spot = ev => { const r = $('cv').getBoundingClientRect(), {W, H, s, ox, oy} = frame(st.ratio, fit().L); return [((ev.clientX - r.left) / r.width * W - ox) / s, ((ev.clientY - r.top) / r.height * H - oy) / s]; };
function hit([x, y]) {
  for (const i of [...fit().items].sort((a, b) => b.z - a.z)) { const t = -i.a * Math.PI / 180, dx = x - i.x, dy = y - i.y, h = i.w / P[i.id].r; let u = (dx * Math.cos(t) - dy * Math.sin(t)) / i.w; const v = (dx * Math.sin(t) + dy * Math.cos(t)) / h; if (i.f) u = -u; if (solid(i.id, u + .5, v + .5)) return i; }
}
const B = $('board'), fingers = new Map, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turn = a => { a = ((a % 360) + 540) % 360 - 180; const q = Math.round(a / 90) * 90; return Math.abs(a - q) < 4 ? q : Math.round(a); };
const pair = () => { const [a, b] = [...fingers.values()]; return [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI]; };
B.addEventListener('pointerdown', ev => {
  if (playing) { stop(); return; } const p = spot(ev); fingers.set(ev.pointerId, p); B.setPointerCapture(ev.pointerId);
  if (fingers.size === 2 && drag) { const [d, a] = pair(); drag = {...drag, kind: 'pinch', d, a, w0: drag.i.w, a0: drag.i.a}; live.id = drag.i.id; return; } if (fingers.size > 1) return;
  if (ev.target.id === 'grip') { const i = fit().items.find(q => q.id === sel); drag = {kind: 'grip', i, d: Math.hypot(p[0] - i.x, p[1] - i.y), a: Math.atan2(p[1] - i.y, p[0] - i.x) * 180 / Math.PI, w0: i.w, a0: i.a, was: JSON.stringify(st)}; live.id = i.id; return; }
  const i = hit(p); sel = i?.id || null; if (i) drag = {kind: 'move', i, p, x: i.x, y: i.y, was: JSON.stringify(st), sx: ev.clientX, sy: ev.clientY}; tools(); select();
});
B.addEventListener('pointermove', ev => {
  if (!drag || !fingers.has(ev.pointerId)) { if (ev.pointerType === 'mouse') B.style.cursor = hit(spot(ev)) ? 'grab' : ''; return; }
  const p = spot(ev), i = drag.i; fingers.set(ev.pointerId, p);
  if (drag.kind === 'move' && !drag.go && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 4) return;
  if (!drag.go) { drag.go = true; keep(drag.was); } i.moved = true;
  if (drag.kind === 'move') {
    const {W, H, s, ox, oy} = frame(st.ratio, fit().L), cx = (W / 2 - ox) / s, cy = (H / 2 - oy) / s; let x = drag.x + p[0] - drag.p[0], y = drag.y + p[1] - drag.p[1]; const vx = Math.abs(x - cx) < 9, vy = Math.abs(y - cy) < 9;
    i.x = clamp(vx ? cx : x, -ox / s, (W - ox) / s); i.y = clamp(vy ? cy : y, -oy / s, (H - oy) / s); B.querySelector('.snap.v').hidden = !vx; B.querySelector('.snap.h').hidden = !vy;
  } else {
    let d, a; if (drag.kind === 'grip') { d = Math.hypot(p[0] - i.x, p[1] - i.y); a = Math.atan2(p[1] - i.y, p[0] - i.x) * 180 / Math.PI; } else if (fingers.size === 2) [d, a] = pair(); else return;
    i.w = clamp(drag.w0 * d / drag.d, 40, 1300); i.a = turn(drag.a0 + a - drag.a);
  }
  paint();
});
for (const n of ['pointerup', 'pointercancel']) B.addEventListener(n, ev => { fingers.delete(ev.pointerId); if (!drag) return; live.id = live.v = null; if (drag.kind === 'pinch' && fingers.size) { drag = null; ui(); return; } drag = null; B.querySelectorAll('.snap').forEach(e => e.hidden = true); ui(); });
B.addEventListener('wheel', ev => { const i = fit().items.find(q => q.id === sel); if (!i) return; ev.preventDefault(); if (!B.wheel) { keep(); live.id = i.id; } clearTimeout(B.wheel); B.wheel = setTimeout(() => { B.wheel = 0; live.id = live.v = null; ui(); }, 300); i.moved = true; i.w = clamp(i.w * (ev.deltaY < 0 ? 1.04 : 1 / 1.04), 40, 1300); paint(); }, {passive: false});
$('keys').addEventListener('focusin', ev => { sel = ev.target.dataset.id; tools(); select(); });
addEventListener('keydown', ev => {
  if (ev.target.closest('input') || $('dlg').open || busy) return;
  if ((ev.ctrlKey || ev.metaKey) && /^[zy]$/i.test(ev.key)) { ev.preventDefault(); step(ev.shiftKey || ev.key.toLowerCase() === 'y'); return; } if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const i = fit().items.find(q => q.id === sel); if (!i) return; const m = {ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8]}[ev.key], z = {'+': 1.06, '=': 1.06, '-': 1 / 1.06}[ev.key], r = {'[': -5, ']': 5}[ev.key], del = ev.key === 'Delete' || ev.key === 'Backspace';
  if (!m && !z && !r && !del) return; ev.preventDefault(); if (del) { act.Remove(i); return; } keep(); i.moved = true; if (m) { i.x += m[0]; i.y += m[1]; } if (z) i.w = clamp(i.w * z, 40, 1300); if (r) i.a += r; save(); paint();
});
function step(on) { const [from, to] = on ? [redo, undo] : [undo, redo]; if (!from.length) return; stop(); to.push(JSON.stringify(st)); st = JSON.parse(from.pop()); sel = null; ui(); }
const act = {
  Flip: i => { keep(); i.f = !i.f; }, Front: i => { keep(); i.moved = true; i.z = Math.max(...fit().items.map(q => q.z)) + 1; }, Back: i => { keep(); i.moved = true; i.z = Math.min(...fit().items.map(q => q.z)) - 1; },
  Reset: i => { keep(); i.moved = false; i.f = false; i.a = 0; layout(fit()); }, Remove: i => { if (i.id === fit().lock) return; keep(); fit().items = fit().items.filter(q => q !== i); sel = null; ui(); }};

// Panels
function tools() { hold(bar); }
// Panels are rebuilt on each change. This puts the keyboard focus back where it was.
function hold(fn) {
  const e = document.activeElement, d = e?.dataset, n = d && ['a', 'bg', 's', 'm', 'r', 'arr', 'hue', 'id'].find(q => d[q] !== undefined), css = e?.id ? '#' + CSS.escape(e.id) : n ? `[data-${n}="${CSS.escape(d[n])}"]` : ''; fn();
  if (css && !e.isConnected) document.querySelector(css)?.focus({preventScroll: true});
}
function bar() {
  $('bar').innerHTML = sel ? Object.keys(act).map(n => `<button data-a="${n}" ${n === 'Remove' && sel === fit().lock ? 'disabled' : ''}>${n}</button>`).join('')
    : `<button id="undo" ${undo.length ? '' : 'disabled'}>Undo</button>${redo.length ? '<button id="redo">Redo</button>' : ''}` + GROUND.slice(0, redo.length ? 3 : 4).map(c => `<button class="set" data-bg="${c}" aria-label="Background ${c}" aria-pressed="${fit().L.c === c && fit().L.bg !== 'photo' && fit().L.bg !== 'none'}"><span style="background:${c}"></span></button>`).join('') + `<button id="clear" ${fit().items.length ? '' : 'disabled'}>Clear</button>`;
}
function tray() {
  const T = $('tray'), q = $('q').value.trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean), key = tab + '|' + q + '|' + hue + '|' + OWN.length;
  if (!$('cols').firstChild) $('cols').innerHTML = [['k', 'Black', '#15191b'], ['g', 'Grey', '#9aa3a6'], ['w', 'White', '#fff'], ['b', 'Blue', '#4d7fb8'], ['c', 'Other colours', 'conic-gradient(#d9534a,#e6b43c,#5b9a55,#c86a9a,#d9534a)']].map(([h, n, c]) => `<button data-hue="${h}" title="${n}" aria-label="${n}"><span style="background:${c}"></span></button>`).join('');
  $('cols').hidden = tab === 'own'; for (const e of $('cols').children) e.setAttribute('aria-pressed', e.dataset.hue === hue);
  if (T.dataset.t !== key) {
    T.innerHTML = (tab === 'own' ? '<button class="it" id="up"><figure style="display:grid;place-items:center;background:var(--fill);border-radius:12px">Add photo</figure><span>Your own clothes</span><b>Plain background</b></button>' : '')
      + (tab === 'own' ? OWN : PIECES.filter(p => p.s === tab && (!hue || p.c.includes(hue)))).filter(p => words.every(w => p.t.toLowerCase().includes(w))).map(p => `<button class="it" id="i-${p.id}"><figure><img src="${p.thumb}" alt="" loading="lazy" decoding="async"></figure><span>${esc(p.t)}</span><b>${p.p ? money(p.p) : 'Yours'}</b></button>`).join('') || '<p id="nothing">Nothing here matches</p>';
    T.dataset.t = key; T.scrollTo(0, 0);
  }
  for (const e of T.querySelectorAll('.it')) e.classList.toggle('in', fit().items.some(i => 'i-' + i.id === e.id));
}
let shKey = '';
function look(quick) {
  const L = fit().L, one = PIECES.find(p => p.id === '498') || PIECES[0], im = image(one.id);
  if (!$('sh-soft')) { $('shs').innerHTML = SHADOWS.map(([s, t]) => `<button id="sh-${s}"><canvas width="132" height="132"></canvas>${t}</button>`).join(''); $('ratios').innerHTML = Object.keys(RATIOS).map(r => `<button data-r="${r}">${r}</button>`).join(''); $('arrs').innerHTML = ARR.map(([a, t]) => `<button data-arr="${a}">${t}</button>`).join(''); $('sws').innerHTML = GROUND.map(c => `<button class="set" data-bg="${c}" aria-label="Background ${c}"><span style="background:${c}"></span></button>`).join('') + '<input id="c" type="color" aria-label="Any background colour">'; }
  for (const [s] of SHADOWS) $('sh-' + s).setAttribute('aria-pressed', L.sh === s);
  const q = [L.sa, L.sd, L.dir, L.sc, L.gc, !!im].join(); if (im && q !== shKey && !quick) { shKey = q; for (const [s] of SHADOWS) { const c = $('sh-' + s).firstChild, g = c.getContext('2d'); g.clearRect(0, 0, 132, 132); draw(g, {name: '', items: [{id: one.id, x: 400, y: 500, w: 660, a: 0, z: 1}], L: {...L, sh: s, name: false, total: false, mark: false, tags: false, bg: 'solid', c: s === 'sticker' || s === 'glow' ? '#c9d6d9' : '#f3f6f6'}}, '1:1', .132, opts()); } }
  for (const n of ['sa', 'sd', 'dir']) $(n).value = L[n]; if (document.activeElement !== $('nm')) $('nm').value = fit().name; $('sc').value = L.sh === 'glow' ? L.gc : L.sc; $('c').value = L.c;
  $('r-sa').hidden = $('r-sc').hidden = $('r-sd').hidden = L.sh === 'none'; $('r-dir').hidden = ['none', 'glow'].includes(L.sh); $('r-sc').hidden ||= false;
  for (const e of document.querySelectorAll('#sws [data-bg]')) e.setAttribute('aria-pressed', L.c === e.dataset.bg && ['solid', 'grad'].includes(L.bg));
  $('grad').setAttribute('aria-pressed', L.bg === 'grad'); $('none').setAttribute('aria-pressed', L.bg === 'none'); $('photo').setAttribute('aria-pressed', L.bg === 'photo');
  for (const e of document.querySelectorAll('[data-r]')) e.setAttribute('aria-pressed', st.ratio === e.dataset.r); for (const e of document.querySelectorAll('[data-arr]')) e.setAttribute('aria-pressed', fit().arr === e.dataset.arr);
  for (const n of ['name', 'total', 'tags', 'mark']) $('x-' + n).checked = L[n];
}
function video() {
  $('slides').innerHTML = st.fits.map((f, n) => `<button data-s="${n}" aria-pressed="${n === st.cur}" aria-label="Fit ${n + 1}"><canvas></canvas></button>`).join('') + (st.fits.length < 20 ? '<button id="plus">New fit</button>' : '');
  const [W, H] = RATIOS[st.ratio]; st.fits.forEach((f, n) => { const c = document.querySelector(`[data-s="${n}"] canvas`); c.width = 180; c.height = Math.round(180 * H / W); ready(f).then(() => draw(c.getContext('2d'), {...f, L: {...f.L, tags: false}}, st.ratio, 180 / W, opts())); });
  $('left').disabled = !st.cur || busy; $('right').disabled = st.cur >= st.fits.length - 1 || busy; $('del').disabled = st.fits.length < 2 || busy; $('same').disabled = st.fits.length < 2 || busy;
  $('motions').innerHTML = MOTION.map(([m, t]) => `<button data-m="${m}" aria-pressed="${st.motion === m}">${t}</button>`).join('');
  $('pace').value = st.pace; $('paceb').textContent = st.pace.toFixed(1) + ' s'; $('play').textContent = playing ? 'Stop' : 'Play'; $('mk').textContent = busy ? 'Cancel' : 'Make video';
  if (!busy && !$('vmsg').dataset.keep) $('vmsg').textContent = `${st.fits.length} ${st.fits.length === 1 ? 'fit' : 'fits'}, ${(st.fits.length * st.pace).toFixed(1)} seconds. Add your sound in TikTok, Reels or your editor.`;
}
function save() { try { const own = new Set(OWN.map(p => p.id)); localStorage.setItem('fit', JSON.stringify({...st, fits: st.fits.map(f => ({...f, items: f.items.filter(i => !own.has(i.id)), L: {...f.L, bg: f.L.bg === 'photo' ? 'solid' : f.L.bg}}))})); } catch {} }
function ui() { hold(render); }
function render() {
  const f = fit(), t = total(f), b = st.mode === 'budget', over = b && t > 150, [W, H] = RATIOS[st.ratio];
  if (!$('m-free')) $('modes').innerHTML = MODES.map(([m, n]) => pressed('m-' + m, false, n)).join('');
  MODES.forEach(([m], n) => { $('m-' + m).setAttribute('aria-pressed', st.mode === m); if (st.mode === m) $('modes').style.setProperty('--m', n); });
  $('panes').innerHTML = [['clothes', 'Clothes'], ['look', 'Look'], ['video', 'Video']].map(([p, n]) => pressed('p-' + p, pane === p, n)).join('');
  for (const p of ['clothes', 'look', 'video']) $(p).hidden = pane !== p;
  $('tabs').innerHTML = SLOTS.map(([s, n]) => pressed('t-' + s, tab === s, n)).join('');
  B.style.setProperty('--ar', W / H); if (pane === 'clothes') tray(); if (pane === 'look') look(); if (pane === 'video') video(); tools(); more();
  $('keys').innerHTML = f.items.map(i => `<button data-id="${i.id}">${esc(P[i.id].t)}. Arrows move, plus and minus resize, brackets turn, Delete removes</button>`).join('');
  $('total').textContent = money(t); $('total').className = over ? 'over' : '';
  $('info').textContent = over ? money(t - 150) + ' over budget' : b ? money(150 - t) + ' left' : f.lock ? 'Today: ' + P[f.lock].t : f.items.length + (f.items.length === 1 ? ' piece' : ' pieces');
  $('done').disabled = f.items.length < 1 || over; save(); paint();
}

// Clicks
$('app').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || b.id === 'grip') return; const id = b.id, d = b.dataset, f = fit(); if (busy && id !== 'mk') return; if (playing && id !== 'play') stop();
  if (id.startsWith('m-')) mode(id.slice(2)); else if (id.startsWith('p-')) { pane = id.slice(2); ui(); } else if (id.startsWith('t-')) { tab = id.slice(2); $('q').value = ''; ui(); }
  else if (id.startsWith('i-')) add(id.slice(2)); else if (id === 'up') $('own').click();
  else if (id.startsWith('sh-')) { keep(); const L = f.L, side = ['long', 'hard']; L.sh = id.slice(3); if (side.includes(L.sh) && L.dir === 90) L.dir = 45; else if (!side.includes(L.sh) && L.dir === 45) L.dir = 90; ui(); }
  else if (d.hue) { hue = hue === d.hue ? '' : d.hue; tray(); } else if (d.a) { const i = f.items.find(q => q.id === sel); if (i) { act[d.a](i); if (d.a !== 'Remove') { save(); tools(); paint(); } } }
  else if (d.bg) { keep(); f.L.c = d.bg; if (f.L.bg !== 'grad') f.L.bg = 'solid'; ui(); } else if (id === 'grad') { keep(); f.L.bg = f.L.bg === 'grad' ? 'solid' : 'grad'; ui(); } else if (id === 'none') { keep(); f.L.bg = f.L.bg === 'none' ? 'solid' : 'none'; ui(); }
  else if (id === 'photo') { if (photo && f.L.bg !== 'photo') { keep(); f.L.bg = 'photo'; ui(); } else $('bgfile').click(); }
  else if (d.r) { keep(); st.ratio = d.r; ui(); } else if (d.arr) { keep(); f.arr = d.arr; sel = null; f.items.forEach(i => { i.moved = false; i.a = 0; delete i.j; }); layout(f); ui(); }
  else if (d.s) { st.cur = +d.s; sel = null; ui(); } else if (id === 'plus') { keep(); const n = newFit({L: copy(f.L), arr: f.arr, name: 'Fit ' + (st.fits.length + 1), lock: f.lock}); mix(n); st.fits.push(n); st.cur = st.fits.length - 1; sel = null; ui(); }
  else if (id === 'left' || id === 'right') { keep(); const n = st.cur + (id === 'left' ? -1 : 1); [st.fits[st.cur], st.fits[n]] = [st.fits[n], st.fits[st.cur]]; st.cur = n; ui(); } else if (id === 'del') { keep(); st.fits.splice(st.cur, 1); st.cur = Math.min(st.cur, st.fits.length - 1); sel = null; ui(); } else if (id === 'same') { keep(); st.fits.forEach(q => q.L = copy(f.L)); ui(); }
  else if (d.m) { st.motion = d.m; ui(); play(); } else if (id === 'play') playing ? stop() : play(); else if (id === 'mk') busy ? busy.stop = true : make();
  else if (id === 'undo' || id === 'redo') step(id === 'redo'); else if (id === 'clear') { keep(); f.items = f.items.filter(i => i.id === f.lock); layout(f); ui(); } else if (id === 'shuf') { keep(); f.arr = f.arr || 'collage'; mix(f); sel = null; ui(); } else if (id === 'done') finish();
});
let held = false; const slide = (id, fn) => { $(id).addEventListener('input', ev => { if (!held) { keep(); held = true; } fn(ev.target.value); save(); if (pane === 'look') look(true); if (pane === 'video') $('paceb').textContent = st.pace.toFixed(1) + ' s'; paint(); }); $(id).addEventListener('change', () => { held = false; if (pane === 'look') look(); if (pane === 'video') video(); tools(); }); };
look(); for (const n of ['sa', 'sd', 'dir']) slide(n, v => fit().L[n] = +v); slide('sc', v => fit().L[fit().L.sh === 'glow' ? 'gc' : 'sc'] = v); slide('c', v => { fit().L.c = v; if (fit().L.bg !== 'grad') fit().L.bg = 'solid'; }); slide('pace', v => { stop(); st.pace = +v; });
for (const n of ['name', 'total', 'tags', 'mark']) $('x-' + n).addEventListener('change', ev => { keep(); fit().L[n] = ev.target.checked; ui(); });
$('q').addEventListener('input', tray); let named = false; $('nm').addEventListener('input', ev => { if (!named) { keep(); named = true; } fit().name = ev.target.value.trim(); save(); paint(); }); $('nm').addEventListener('change', () => { named = false; tools(); }); addEventListener('resize', paint); new ResizeObserver(paint).observe($('fit'));

// Your own photos stay in this browser tab
async function read(file, max) { const u = URL.createObjectURL(file); try { const m = new Image; m.src = u; await m.decode(); const z = Math.min(1, max / Math.max(m.naturalWidth, m.naturalHeight)), c = canvas(m.naturalWidth * z, m.naturalHeight * z), g = c.getContext('2d', {willReadFrequently: true}); g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, c.width, c.height); return c; } catch { return null; } finally { URL.revokeObjectURL(u); } }
function cutout(c) { // clears a plain background by filling in from the edges
  const w = c.width, h = c.height, g = c.getContext('2d'), I = g.getImageData(0, 0, w, h), d = I.data, edge = []; let clear = 0;
  for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1);
  for (const p of edge) if (d[p * 4 + 3] < 20) clear++;
  if (clear < edge.length * .2) {
    const mid = n => { const a = edge.map(p => d[p * 4 + n]).sort((x, y) => x - y); return a[a.length >> 1]; }, bg = [mid(0), mid(1), mid(2)], far = p => Math.max(Math.abs(d[p * 4] - bg[0]), Math.abs(d[p * 4 + 1] - bg[1]), Math.abs(d[p * 4 + 2] - bg[2]));
    if (edge.filter(p => far(p) < 26).length < edge.length * .7) return null;
    const out = new Uint8Array(w * h), todo = edge.filter(p => far(p) < 26); todo.forEach(p => out[p] = 1);
    while (todo.length) { const p = todo.pop(), x = p % w; for (const n of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (n >= 0 && n < w * h && !out[n] && far(n) < 26) { out[n] = 1; todo.push(n); } }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = x + i, b = y + j; if (a < 0 || b < 0 || a >= w || b >= h) continue; n++; s += out[b * w + a]; } d[(y * w + x) * 4 + 3] = clamp(255 - 330 * s / n, 0, 255); }
    g.putImageData(I, 0, 0);
  }
  let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 30) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 - x0 < 10 || y1 - y0 < 10) return null; const o = canvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); return o;
}
$('own').addEventListener('change', async ev => {
  const files = [...ev.target.files].slice(0, 8); ev.target.value = '';
  for (const file of files) {
    const c = await read(file, 1100); if (!c) { $('info').textContent = 'That photo could not be opened'; continue; } const o = cutout(c) || c, id = 'own' + Date.now() + OWN.length, src = o.toDataURL('image/png');
    P[id] = {id, s: 'own', t: file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Your piece', p: 0, r: o.width / o.height, src, thumb: src}; OWN.push(P[id]); add(id);
  }
});
$('bgfile').addEventListener('change', async ev => { const c = ev.target.files[0] && await read(ev.target.files[0], 2200); ev.target.value = ''; if (!c) return; const t = canvas(12, 12), g = t.getContext('2d'); g.drawImage(c, 0, c.height * .85, c.width, c.height * .15, 0, 0, 12, 12); const d = g.getImageData(0, 0, 12, 12).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255; photo = {im: c, lum: s / 144}; keep(); fit().L.bg = 'photo'; ui(); });

// Finished picture
const slug = () => fit().name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'fit';
const canShare = t => { if (dc.inside) return false; try { return matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({files: [new File(['x'], 'x', {type: t})]}); } catch { return false; } };
let run = 0, pic = null;
async function card() {
  const me = ++run, [W, H] = RATIOS[st.ratio], z = 2000 / Math.max(1000, Math.min(W, H)) * .9, c = canvas(W * z, H * z), clear = $('cut').checked; pic = null; for (const n of ['send', 'save', 'copy']) $(n).disabled = true; await ready(fit()); await document.fonts.load('600 40px "Hanken Grotesk"').catch(() => {}); if (me !== run) return;
  draw(c.getContext('2d'), fit(), st.ratio, z, opts({back: !clear})); const b = await new Promise(r => c.toBlob(r, 'image/png')); if (me !== run) return; pic = b; for (const n of ['send', 'save', 'copy']) $(n).disabled = false; if (fit().items.some(i => !image(i.id))) $('msg').textContent = 'A piece did not load. Check your connection, then open this again.'; URL.revokeObjectURL($('card').src); $('card').src = URL.createObjectURL(b); $('wrap').style.background = clear || fit().L.bg === 'none' ? 'repeating-conic-gradient(#fff 0 25%,#e3e8e8 0 50%) 0/24px 24px' : '#e9eeee';
}
async function finish() {
  sel = null; ui(); $('msg').textContent = ''; $('name').value = fit().name; $('cut').checked = false; $('save').textContent = canShare('image/png') ? 'Share picture' : 'Save picture'; $('copy').hidden = dc.inside || canShare('image/png') || !window.ClipboardItem; $('send').hidden = !dc.canSend(); $('save').className = dc.canSend() ? 'line' : 'go';
  $('list').innerHTML = SLOTS.flatMap(([s]) => fit().items.filter(i => slot(i) === s)).map(i => { const p = P[i.id]; return `<li><span>${p.l ? `<a href="${esc(p.l)}" target="_blank" rel="noopener">${esc(p.t)}</a>` : esc(p.t)}</span><span>${p.p ? money(p.p) : ''}</span></li>`; }).join('') + `<li><span>Total</span><span>${money(total(fit()))}</span></li>`;
  $('card').src = $('cv').toDataURL('image/jpeg', .85); $('dlg').showModal(); card(); $('back').focus({preventScroll: true}); $('dlg').scrollTop = 0;
}
$('name').addEventListener('input', () => { fit().name = $('name').value.trim(); save(); card(); }); $('cut').addEventListener('change', card);
$('back').addEventListener('click', () => $('dlg').close()); $('dlg').addEventListener('close', ui);
async function give(blob, name, say) {
  if (dc.inside) return dc.keep(blob, name, say);
  if (canShare(blob.type)) { try { await navigator.share({files: [new File([blob], name, {type: blob.type})]}); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); say('Saved to your downloads.');
}
$('send').addEventListener('click', () => pic && dc.send(pic, slug() + '.png', t => $('msg').textContent = t));
$('save').addEventListener('click', () => pic && give(pic, slug() + '.png', t => $('msg').textContent = t));
$('copy').addEventListener('click', async () => { try { await navigator.clipboard.write([new ClipboardItem({'image/png': pic})]); $('msg').textContent = 'Copied. Paste it in Discord with Ctrl+V.'; } catch { $('msg').textContent = 'Copying did not work here. Use Save picture.'; } });
$('link').addEventListener('click', async () => { const u = HOME + '#f=' + pack(fit()); try { await navigator.clipboard.writeText(u); $('msg').textContent = 'Link copied. Whoever opens it can change your fit and make their own.'; } catch { $('msg').textContent = u; } });

// "There is more below" buttons: gone once the panel is scrolled, or the Save button is in view
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', seen = new Set, dn = $('tosave').firstElementChild;
const more = () => { const e = $(pane); $('more').hidden = pane === 'clothes' || seen.has(pane) || e.scrollHeight - e.clientHeight < 40; };
for (const id of ['look', 'video']) $(id).addEventListener('scroll', () => { if ($(id).scrollTop > 16) { seen.add(id); more(); } }, {passive: true});
$('more').addEventListener('click', ev => { ev.stopPropagation(); const e = $(pane); e.scrollBy({top: e.clientHeight * .8, behavior: calm}); });
new ResizeObserver(more).observe($('side')); new IntersectionObserver(([e]) => { dn.hidden = e.isIntersecting; }, {root: $('dlg')}).observe($('save'));
dn.addEventListener('click', () => $('save').scrollIntoView({block: 'center', behavior: calm}));

// Video: scene(t) draws the moment t, for the preview and for the file
const out3 = t => 1 - (1 - t) ** 3, back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, c01 = t => clamp(t, 0, 1);
function scene(g, t, kk) {
  const d = st.pace, n = Math.min(st.fits.length - 1, t / d | 0), u = t - n * d, f = st.fits[n], [W, H] = RATIOS[st.ratio], tr = Math.min(.55, d * .38), m = st.motion, p = c01(u / tr), old = st.fits[n - 1], gone = old ? c01(u / (tr * .6)) : 1; // the last fit leaves while the next one arrives
  if (m === 'zoom' || (m !== 'cut' && old && u < tr)) { g.save(); g.scale(kk, kk); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); if (old && u < tr) background(g, old.L, W, H, photo); g.restore(); }
  if (f.L.bg === 'none') { g.save(); g.fillStyle = '#fff'; if (!old || u >= tr || m === 'cut') g.fillRect(0, 0, W * kk, H * kk); g.restore(); }
  if (m === 'cut') { const q = 1 + .035 * (1 - out3(c01(u / .22))); g.save(); background2(g, f, W, H, kk, 1); g.translate(W * kk / 2, H * kk / 2); g.scale(q, q); g.translate(-W * kk / 2, -H * kk / 2); draw(g, f, st.ratio, kk, opts({back: false})); g.restore(); return; }
  background2(g, f, W, H, kk, old ? p : 1);
  if (gone < 1) draw(g, old, st.ratio, kk, opts({back: false, text: 1 - gone, move: () => m === 'slide' ? {dx: -(gone ** 2) * W * 1.25} : {al: 1 - gone, sc: m === 'zoom' ? 1.07 : 1 - .06 * gone}}));
  if (m === 'zoom') { const q = 1 + .07 * u / d; g.save(); g.translate(W * kk / 2, H * kk / 2); g.scale(q, q); g.translate(-W * kk / 2, -H * kk / 2); draw(g, f, st.ratio, kk, opts({back: false, text: p, move: () => ({al: p})})); g.restore(); return; }
  draw(g, f, st.ratio, kk, opts({back: false, text: p, move: (i, all) => {
    const wait = all > 1 ? i / (all - 1) * tr * .7 : 0, q = c01((u - wait) / (tr * .75));
    if (m === 'pop') return {al: c01(q * 2.5), sc: .72 + .28 * back(q), dy: 40 * (1 - out3(q))};
    if (m === 'drop') return {dy: -(1 - back(q)) * H * 1.05 + (q === 0 ? -H * 2 : 0), rot: (1 - out3(q)) * (i % 2 ? .22 : -.22)};
    return {dx: (1 - out3(q)) * W * 1.15};
  }}));
}
function background2(g, f, W, H, kk, al) { g.save(); g.globalAlpha = al; g.scale(kk, kk); background(g, f.L, W, H, photo); g.restore(); }
async function play() { stop(); sel = null; await Promise.all(st.fits.map(ready)); const t0 = performance.now(), me = playing = t0; $('sel').hidden = true; $('empty').hidden = true; if (pane === 'video') $('play').textContent = 'Stop'; const c = $('cv'), g = c.getContext('2d'), step = now => { if (playing !== me) return; const t = Math.max(0, (now - t0) / 1000) % (st.fits.length * st.pace); g.clearRect(0, 0, c.width, c.height); scene(g, t, k); requestAnimationFrame(step); }; requestAnimationFrame(step); }
function stop() { if (!playing) return; playing = 0; if ($('play')) $('play').textContent = 'Play'; paint(); }
async function make() {
  stop(); const job = busy = {stop: false}, size = {'4:5': [1080, 1350], '9:16': [1080, 1920], '1:1': [1080, 1080], '16:9': [1920, 1080]}[st.ratio], fps = 30, len = st.fits.length * st.pace, N = Math.round(len * fps), c = canvas(...size), g = c.getContext('2d'), kk = size[0] / RATIOS[st.ratio][0], rate = dc.inside ? Math.min(12e6, dc.LIMIT * 8 * .8 / len) : 12e6, bar = $('prog').firstChild;
  delete $('vmsg').dataset.keep; $('prog').hidden = false; bar.style.width = 0; video(); $('vmsg').textContent = 'Making your video. Keep this page open.'; let blob = null, ext = 'mp4';
  try {
    await Promise.all(st.fits.map(ready)); await document.fonts.load('600 40px "Hanken Grotesk"').catch(() => {}); const tell = n => bar.style.width = n / N * 100 + '%';
    let cfg = null; if (window.VideoEncoder) for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'vp09.00.40.08']) { const q = {codec, width: size[0], height: size[1], bitrate: rate, framerate: fps}; try { if ((await VideoEncoder.isConfigSupported(q)).supported) { cfg = q; break; } } catch {} }
    if (cfg) {
      const {Muxer, ArrayBufferTarget} = await import('./mp4-muxer.mjs'), mux = new Muxer({target: new ArrayBufferTarget, video: {codec: cfg.codec[0] === 'a' ? 'avc' : 'vp9', width: size[0], height: size[1], frameRate: fps}, fastStart: 'in-memory'}); let bad = null; const enc = new VideoEncoder({output: (a, b) => mux.addVideoChunk(a, b), error: e => bad = e}); enc.configure(cfg);
      for (let n = 0; n < N && !job.stop; n++) { if (bad) throw bad; scene(g, n / fps, kk); const v = new VideoFrame(c, {timestamp: n * 1e6 / fps, duration: 1e6 / fps}); enc.encode(v, {keyFrame: n % 60 === 0}); v.close(); tell(n); if (n % 3 === 0 || enc.encodeQueueSize > 6) do await new Promise(r => setTimeout(r)); while (enc.encodeQueueSize > 6 && !bad); }
      if (job.stop) enc.close(); else { await enc.flush(); if (bad) throw bad; mux.finalize(); blob = new Blob([mux.target.buffer], {type: 'video/mp4'}); }
    } else if (window.MediaRecorder && c.captureStream) {
      const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(q => MediaRecorder.isTypeSupported(q)), s = c.captureStream(fps), r = new MediaRecorder(s, {mimeType: type, videoBitsPerSecond: rate}), parts = []; r.ondataavailable = e => parts.push(e.data); const done = new Promise(q => r.onstop = q); scene(g, 0, kk); r.start(); const t0 = performance.now();
      await new Promise(q => { const f = () => { const t = (performance.now() - t0) / 1000; if (t >= len || job.stop) return q(); scene(g, t, kk); tell(t * fps); requestAnimationFrame(f); }; f(); }); r.stop(); await done; if (!job.stop) { ext = type.includes('mp4') ? 'mp4' : 'webm'; blob = new Blob(parts, {type: 'video/' + ext}); }
    } else throw Error('unsupported');
    if (blob) { $('vmsg').dataset.keep = 1; $('vmsg').textContent = `Your video is ready (${(blob.size / 1e6).toFixed(1)} MB). `; const b = document.createElement('button'); b.className = 'line'; b.id = 'vsave'; b.textContent = canShare(blob.type) ? 'Share video' : 'Save video'; const say = t => { let n = $('vnote'); if (!n) { n = document.createElement('span'); n.id = 'vnote'; $('vmsg').append(n); } n.textContent = ' ' + t; }; b.onclick = () => give(blob, slug() + '.' + ext, say);
      if (dc.canSend()) { const q = document.createElement('button'); q.className = 'go'; q.id = 'vsend'; q.textContent = 'Send to Discord'; q.onclick = () => dc.send(blob, slug() + '.' + ext, say); $('vmsg').append(q, ' '); } $('vmsg').append(b); }
    else $('vmsg').textContent = 'Cancelled.';
  } catch (e) { console.error(e); $('vmsg').dataset.keep = 1; $('vmsg').textContent = 'This browser could not make the video. Try the latest Chrome, Edge or Safari.'; }
  busy = false; $('prog').hidden = true; video();
}

// A fit as a link: pieces, places and look. Your own photos are not in it.
const HOME = dc.inside ? 'https://v0-fashionsea.vercel.app/fit-builder/index.html' : location.origin + location.pathname;
const LK = ['sh', 'sa', 'sd', 'dir', 'sc', 'gc', 'bg', 'c', 'name', 'total', 'tags', 'mark'];
function pack(f) {
  const a = [1, st.ratio, f.name, f.arr, LK.map(n => n === 'bg' && f.L.bg === 'photo' ? 'solid' : f.L[n]), f.items.filter(i => slot(i) !== 'own').map(i => [i.id, ...[i.x, i.y, i.w, i.a, i.z].map(v => Math.round(v * 100) / 100), i.f ? 1 : 0, i.moved ? 1 : 0])];
  return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(a)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unpack(s) { // the link can come from anyone, so every value is checked
  try {
    const [v, ratio, name, arr, l, items] = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); if (v !== 1 || !Object.hasOwn(RATIOS, ratio)) return null;
    const num = (n, a, b) => Number.isFinite(n) ? clamp(n, a, b) : a, hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d, q = Object.fromEntries(LK.map((n, i) => [n, l[i]])), seen = new Set;
    const L = {...LOOK, sh: SHADOWS.some(x => x[0] === q.sh) ? q.sh : 'soft', sa: num(q.sa, 5, 100), sd: num(q.sd, 0, 100), dir: num(q.dir, 0, 360), sc: hex(q.sc, INK), gc: hex(q.gc, LOOK.gc), bg: ['solid', 'grad', 'none'].includes(q.bg) ? q.bg : 'solid', c: hex(q.c, '#ffffff'), name: !!q.name, total: !!q.total, tags: !!q.tags, mark: !!q.mark};
    const list = items.slice(0, 12).filter(i => Object.hasOwn(P, i[0]) && !seen.has(i[0]) && seen.add(i[0])).map(i => ({id: i[0], x: num(i[1], -900, 1700), y: num(i[2], -900, 1900), w: num(i[3], 40, 1300), a: num(i[4], -360, 360), z: num(i[5], -99, 99), f: !!i[6], moved: !!i[7]}));
    return list.length ? {ratio, f: newFit({name: String(name).slice(0, 28), arr: ARR.some(x => x[0] === arr) ? arr : 'collage', L, items: list})} : null;
  } catch { return null; }
}
let old = null; try { old = JSON.parse(localStorage.getItem('fit')); } catch {}
if (old?.v === 5 && old.fits?.length && old.fits[old.cur] && RATIOS[old.ratio] && old.fits.every(f => f.items.every(i => P[i.id]) && (!f.lock || f.lock === daily()))) st = old;
else { fit().items = ['885', '498', '240', '1321', '1137', '1267'].filter(id => P[id]).map(id => ({id, a: 0})); layout(fit()); }
function open() { const m = location.hash.match(/^#f=([\w-]+)$/), s = m && unpack(m[1]); if (!s) return; keep();
  const own = old && st.ratio === s.ratio && st.mode === 'free' && st.fits.length < 12, same = f => JSON.stringify([f.name, f.L, f.items]), n = own ? st.fits.findIndex(f => same(f) === same(s.f)) : -1; // a visitor's own fits stay: the linked one goes next to them
  st = n >= 0 ? {...st, cur: n} : own ? {...st, cur: st.fits.length, fits: [...st.fits, s.f]} : {...st, mode: 'free', ratio: s.ratio, cur: 0, fits: [s.f]}; sel = null; history.replaceState(null, '', location.pathname + location.search); }
open(); addEventListener('hashchange', () => { open(); ui(); }); if (dc.inside) $('where').hidden = true;
dc.start().catch(e => console.error(e));
ui(); document.fonts.load('600 40px "Hanken Grotesk"').then(paint).catch(() => {});
