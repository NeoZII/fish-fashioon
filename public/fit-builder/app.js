import * as dc from './discord.js';
import {SITE} from './site.js';
import {t, lang, translate} from './text.js';
import {live, RATIOS, canvas, money, frame, draw, inkOn} from './draw.js';
import {SLOTS, SHADOWS, ARR, MOTION, TRANS, PATTERNS, GROUND, isBit, LOOK, clamp, newFit, layout as place, pack, packAll, unpackAll} from './fit.js';
import {scene, still, length, idsFor, motionOf} from './scene.js';
import {OPEN, END, LOOKS, FX, LINES, lineText, endText, titleOf, openFor} from './opening.js';
import {FACES, LETTERS, css, against, loadFaces} from './words.js';
import {EFFECTS} from './effects.js';
import {STYLES, IDLE, COUNT, TINTS, typeOf, applyStyle, surprise} from './style.js';
import {STICKERS, bitCanvas, goodBit, stroke, lineBox} from './bits.js';
import {week, weekly} from './week.js';
import {doneTyping} from './keyboard.js';
import {warm, clean} from './clean.js';
import {FORMATS, film as asFilm, momentOf} from './film.js';
import {IDEAS, dress, least, swap, understand} from './ideas.js';
import * as store from './store.js';
import * as song from './sound.js';
import {write, broken} from './caption.js';
import {SIZE, rateFor, codecFor, encode} from './render.js';
const $ = i => document.getElementById(i);
const WORDS = {tee: 't-shirt tshirt shirt', shirt: 'tee t-shirt tshirt', jeans: 'denim trousers pants', denim: 'jeans', pants: 'trousers', sweatpants: 'joggers trousers', hoodie: 'hoody sweatshirt', zipup: 'zip up hoodie', longsleeve: 'long sleeve', cap: 'hat', beanie: 'hat', boots: 'shoes', puffer: 'jacket coat', sweater: 'jumper knit', necklace: 'chain jewelry jewellery', bracelet: 'jewelry jewellery'};
const piece = p => ({...p, src: `p/${p.id}.webp`, thumb: `t/${p.id}.webp`, k: (p.t + ' ' + Object.keys(WORDS).filter(w => p.t.toLowerCase().includes(w)).map(w => WORDS[w]).join(' ')).toLowerCase()});
// Today's prices from the shop. Without them the tool works with the prices it came with, and says from which day they are.
const shop = async () => { try { const r = await fetch('/api/fit-prices', {signal: AbortSignal.timeout(3000)}); if (!r.ok) throw Error(r.status); const q = await r.json(), a = Object.values(q.prices); if (a.length < 100 || a.filter(p => p > 0).length < a.length * .7) throw Error('odd'); return q; } catch (e) { console.info('Prices:', e.message); return null; } };
const [came, today] = await Promise.all([fetch('pieces.json').then(r => r.json()), shop()]);
if (today) for (const p of came) if (p.id in today.prices) { p.p = today.prices[p.id] || 0; p.gone = !p.p; } // gone: the shop doesn't have it any more
const P = Object.fromEntries(came.map(p => [p.id, piece(p)]));
const PIECES = Object.values(P).filter(p => !p.gone), OWN = [], MODES = ['free', 'budget', 'lock'], BUDGET = 150;
const PRICE = {low: p => p < 30, mid: p => p >= 30 && p <= 60, high: p => p > 60, left: (p, s) => p <= BUDGET - total(fit()) + (s === 'extra' ? 0 : fit().items.reduce((a, i) => a + (slot(i) === s ? P[i.id].p : 0), 0))}; // a new top takes the place of the old one, so that money comes back
const day = new Intl.DateTimeFormat(lang, {month: 'short', day: 'numeric', timeZone: 'UTC'}).format(new Date(today?.day || SITE.prices));
const phone = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
const fresh = () => ({v: 5, id: 'p' + Date.now().toString(36), format: 'show', sound: null, rule: null, mode: 'free', ratio: '4:5', cur: 0, motion: 'pop', trans: 'flow', kind: 'video', open: {...OPEN}, pace: 1.6, fps: 60, face: 'clean', letters: 'plain', tint: '#ff5b45', fx: 'none', idle: 'none', count: 'plain', drift: false, end: {...END}, zone: false, fits: [newFit()]});
let st = fresh(), sound = null, tidying = false; // sound: the file behind st.sound, opened
let tab = 'outer', pane = 'clothes', sel = null, undo = [], redo = [], hue = '', price = '', photo = null, busy = null, playing = 0, drag = null, need = false, every = false, k = 1;
let atEdge = false, which = 'open', cat = 'money', scope = 'all'; // the opening or ending is on the board, which of the two, the subject of the ready lines, and whether an animation is for every fit
let brush = {c: '', tint: '#ffd23d', face: 'clean', mode: 'plain', w: 14}, pen = false, line = null; // for new text, stickers and drawings; line is the one being drawn
const fit = () => st.fits[st.cur];
const total = f => f.items.reduce((a, i) => a + (P[i.id]?.p || 0), 0), pick = a => a[Math.random() * a.length | 0];
const esc = s => s.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const copy = o => JSON.parse(JSON.stringify(o));
const keep = (s = JSON.stringify(st)) => { $('hello').hidden = true; redo = []; undo.push(s); if (undo.length > 80) undo.shift(); };
const slot = i => P[i.id].s;
const layout = f => place(f, P);
// This week's pieces of a section, worked out once until the week changes
const picked = new Map, now = s => { const w = week(); let e = picked.get(s); if (e?.w !== w) picked.set(s, e = {w, list: weekly(PIECES.filter(p => p.s === s), w)}); return e.list; };
const pressed = (id, on, s, n) => `<button id="${id}" aria-pressed="${on}">${s}${n === undefined ? '' : ` <i>${n}</i>`}</button>`;

// Pictures. The small one from the list stands in until the sharp one is there, so a piece lands at once.
// Only so many full pictures stay, so trying on hundreds of pieces doesn't run a phone out of memory. What a fit wears always stays.
const imgs = new Map, maps = new Map, ROOM_PICS = matchMedia('(pointer:coarse)').matches ? 80e6 : 240e6; // bytes once decoded
function used(id) { const e = imgs.get(id); if (e) { imgs.delete(id); imgs.set(id, e); } return e; } // the Map's order is oldest first
function trim() {
  const worn = new Set(st.fits.flatMap(f => f.items.map(i => i.id))), spare = []; let held = 0;
  for (const [id, e] of imgs) if (e.sharp && P[id]?.s !== 'own') { const n = e.im.width * e.im.height * 4; held += n; if (!worn.has(id)) spare.push([id, n]); }
  for (const [id, n] of spare) { if (held <= ROOM_PICS) break; imgs.delete(id); maps.delete(id); held -= n; }
}
function image(id) { const e = used(id); if (e) return e.im; get(id); return imgs.get(id)?.im || null; }
function get(id) {
  let e = used(id); if (e) return e.p;
  e = {im: null, sharp: false}; imgs.set(id, e);
  const load = async src => { const m = new Image; m.src = src; await m.decode(); return m; };
  if (P[id].thumb !== P[id].src) load(P[id].thumb).then(m => { if (!e.sharp) { e.im = m; paint(); } }).catch(() => {});
  e.p = (async () => { for (const wait of [0, 900]) { try { if (wait) await new Promise(r => setTimeout(r, wait)); e.im = await load(P[id].src); e.sharp = true; trim(); paint(); return; } catch {} } imgs.delete(id); })();
  return e.p;
}
const intro = () => atEdge && pane === 'video' && (which === 'end' || st.open.on) ? which : null;
const both = () => pane === 'video' && st.format === 'versus' && !intro() && st.fits.length > (st.cur | 1); // two fits share the board
const edgeN = e => e === 'end' ? st.fits.length : -1;
const ready = f => Promise.all((f?.items || []).map(i => get(i.id)));
const opts = o => ({pieces: P, image, photo, sums: total, type: typeOf(st), ...o});

// Text, stickers and drawings. The recipe is saved, the picture is made from it.
let bitNr = 0;
function makeBit(spec, id = 'b' + Date.now().toString(36) + '-' + ++bitNr) {
  const c = bitCanvas(spec); let thumb = ''; imgs.set(id, {im: c, sharp: true, p: Promise.resolve()});
  P[id] = {id, s: 'own', spec, t: spec.kind === 'text' ? t('aText', {t: spec.text.replace(/\n/g, ' ').slice(0, 24)}) : t(spec.kind === 'line' ? 'aDrawing' : 'aSticker'), k: '', p: 0, r: c.width / c.height, src: '', get thumb() { return thumb ||= c.toDataURL(); }}; return id;
}
function addBit(spec, at) {
  const f = fit(); if (f.items.filter(i => isBit(i.id)).length >= 30) { tell(t('fullBits')); return; } keep(); const id = makeBit(spec), r = P[id].r;
  f.items.push({id, a: 0, moved: true, z: Math.max(50, ...f.items.map(i => i.z || 0)) + 1, ...(at || {x: 400 + (Math.random() - .5) * 120, y: 460 + (Math.random() - .5) * 160, w: spec.kind === 'text' ? Math.min(620, 150 * r) : 210})}); return id;
}
const inkNow = () => brush.c || inkOn(fit().L.bg === 'none' ? {bg: 'none'} : fit().L, fit().L.bg === 'photo' ? photo : null); // until a colour is picked: one that shows up on this background
const bitSel = kind => { const s = sel && P[sel]?.spec; return s && (!kind || s.kind === kind) ? s : null; };
// A changed text is a new picture in the same place, so Undo can bring the old one back
function redoBit(change, step = true) {
  const i = fit().items.find(q => q.id === sel), old = P[sel]; if (!i || !old?.spec) return; if (step) keep(); const id = makeBit({...old.spec, ...change}); if (old.spec.kind === 'text') i.w = i.w * P[id].r / old.r * (P[id].spec.text.split('\n').length / old.spec.text.split('\n').length); if (!step) { imgs.delete(sel); delete P[sel]; } i.id = sel = id;
}

// Arranging
function add(id) {
  const f = fit(); if (P[id].alt && f.items.some(i => i.id === P[id].alt)) id = P[id].alt; // the same photo, with or without its background
  const s = P[id].s, on = f.items.find(i => i.id === id), many = {extra: 4, own: 8}[s] || 1, bit = i => isBit(i.id);
  if (id === f.lock || (f.lock && !on && slot({id: f.lock}) === s && many === 1)) return;
  keep(); if (on) f.items = f.items.filter(i => i !== on);
  else { const same = f.items.filter(i => slot(i) === s && !bit(i)); if (same.length >= many) f.items = f.items.filter(i => i !== same[0]); f.items.push({id, a: 0}); }
  sel = null; layout(f); ui();
}
// Each layout remembers what was moved by hand in it. Tapping the layout that is already on tidies it up.
function arrange(f, to) {
  const spots = f.items.filter(i => i.moved).map(({id, x, y, w, a, z}) => [id, {x, y, w, a, z}]), at = f.at || {};
  if (to === f.arr) { delete at[to]; if (to === 'scatter') f.seed = Math.random() * 256 | 0; } else at[f.arr] = Object.fromEntries(spots);
  f.at = at; f.arr = to; for (const i of f.items) { if (isBit(i.id)) continue; const p = at[to]?.[i.id]; i.moved = !!p; i.a = 0; if (p) Object.assign(i, p); } layout(f);
}
function mix(f) { // new clothes that go together
  const ids = dress(PIECES, {max: st.mode === 'budget' ? BUDGET : 1e9, fixed: f.lock ? [f.lock] : []}, new Set(st.fits.flatMap(q => q.items.map(i => i.id))));
  if (ids) { f.items = [...ids.map(id => ({id, a: 0})), ...f.items.filter(i => isBit(i.id))]; f.at = {}; } layout(f);
}
// The same piece for everyone each day, counted from the UTC date.
const daily = () => { const a = PIECES.filter(p => p.s === 'outer' || p.s === 'bottom'), d = Math.floor(Date.now() / 864e5); return a[(d * 7919) % a.length].id; };
// Each round keeps its own clothes, so trying another one never costs you your fit.
function mode(m) {
  if (m === st.mode) return; keep(); const f = fit(); f.was = {...f.was, [st.mode]: copy({items: f.items, at: f.at, lock: f.lock})}; st.mode = m; sel = null; f.lock = m === 'lock' ? daily() : null; if (m !== 'budget' && price === 'left') price = '';
  const was = f.was[m];
  if (was && was.items.length && (was.lock || null) === f.lock) { f.items = was.items; f.at = was.at; layout(f); }
  else if (f.lock) { f.items = [{id: f.lock, a: 0}]; f.at = {}; tab = P[f.lock].s === 'bottom' ? 'outer' : 'top'; $('q').value = ''; layout(f); }
  else if (m === 'budget' && total(f) > BUDGET) mix(f);
  ui();
}

// Board
function paint() { if (need || playing) return; need = true; requestAnimationFrame(() => { need = false; if (!playing) board(); }); }
function board() {
  const B = $('board'), [W, H] = RATIOS[st.ratio], c = $('cv'), w = B.clientWidth; if (!w) return; const px = Math.min(1800, Math.round(w * Math.min(2, devicePixelRatio || 1)));
  if (c.width !== px || c.height !== Math.round(px * H / W)) { c.width = px; c.height = Math.round(px * H / W); } k = px / W;
  const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); if (both()) still(g, momentOf(st, st.cur), k, {st: asFilm(st), shots: new Map, opts: opts()}); else if (intro() || (pane === 'video' && st.fx !== 'none')) still(g, intro() ? edgeN(which) : st.cur, k, {st, shots: new Map, opts: opts()}); else draw(g, fit(), st.ratio, k, opts()); c.classList.toggle('clear', !intro() && fit().L.bg === 'none');
  if (line) { const {s, ox, oy} = frame(st.ratio, fit().L); g.save(); g.scale(k, k); g.translate(ox, oy); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; g.lineWidth = brush.w; g.strokeStyle = inkNow(); stroke(g, line); g.restore(); }
  c.parentNode.classList.toggle('pen', pen); $('empty').hidden = pen || intro() || !!fit().items.length; select();
}
function select() {
  const i = fit().items.find(q => q.id === sel), e = $('sel'); e.hidden = !i || !!playing || intro() || both(); if (e.hidden) return;
  const {W, H, s, ox, oy} = frame(st.ratio, fit().L), h = i.w / P[i.id].r;
  e.style.cssText = `width:${i.w * s / W * 100}%;height:${h * s / H * 100}%;left:${(ox + (i.x - i.w / 2) * s) / W * 100}%;top:${(oy + (i.y - h / 2) * s) / H * 100}%;transform:rotate(${i.a}deg)`;
}
function solid(id, u, v) { // is there cloth at this point of the picture (0..1)?
  const im = image(id); if (!im || u < 0 || v < 0 || u > 1 || v > 1) return false; let m = maps.get(id);
  if (!m) { const w = 72, h = Math.max(8, Math.round(72 / P[id].r)), c = canvas(w, h), g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(im, 0, 0, w, h); m = {w, h, d: g.getImageData(0, 0, w, h).data}; maps.set(id, m); }
  for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) { const a = Math.round(u * m.w) + x, b = Math.round(v * m.h) + y; if (a >= 0 && b >= 0 && a < m.w && b < m.h && m.d[(b * m.w + a) * 4 + 3] > 60) return true; }
  return false;
}
const spot = ev => { const r = $('cv').getBoundingClientRect(), {W, H, s, ox, oy} = frame(st.ratio, fit().L); return [((ev.clientX - r.left) / r.width * W - ox) / s, ((ev.clientY - r.top) / r.height * H - oy) / s]; };
function hit([x, y]) {
  for (const i of [...fit().items].sort((a, b) => b.z - a.z)) { const q = -i.a * Math.PI / 180, dx = x - i.x, dy = y - i.y, h = i.w / P[i.id].r; let u = (dx * Math.cos(q) - dy * Math.sin(q)) / i.w; const v = (dx * Math.sin(q) + dy * Math.cos(q)) / h; if (i.f) u = -u; if (solid(i.id, u + .5, v + .5)) return i; }
}
const B = $('board'), fingers = new Map, turn = a => { a = ((a % 360) + 540) % 360 - 180; const q = Math.round(a / 90) * 90; return Math.abs(a - q) < 4 ? q : Math.round(a); };
// Two fingers: how far apart, which angle, and the point between them
const pair = () => { const [a, b] = [...fingers.values()]; return {d: Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])), a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]}; };
const buzz = () => { try { navigator.vibrate?.(6); } catch {} };
let last = null;
B.addEventListener('pointerdown', ev => {
  if (playing) { stop(); return; } if (intro() || both()) return; const p = spot(ev); if (pen) { if (!line) { line = [p]; line.by = ev.pointerId; B.setPointerCapture(ev.pointerId); paint(); } return; } fingers.set(ev.pointerId, p); B.setPointerCapture(ev.pointerId); if (fingers.size > 2) return;
  if (fingers.size === 2) { // pinch and turn works anywhere on the board: on the piece under the fingers, or the one that was picked last
    const {d, a, m} = pair(), i = drag?.i || hit(p) || hit(m) || fit().items.find(q => q.id === last); if (!i) return;
    drag = {kind: 'pinch', i, d, a, m, x: i.x, y: i.y, w0: i.w, a0: i.a, go: drag?.go, was: drag?.was || JSON.stringify(st)}; live.id = i.id; if (sel !== i.id) { sel = i.id; tools(); select(); } return;
  }
  if (ev.target.id === 'grip') { const i = fit().items.find(q => q.id === sel); drag = {kind: 'grip', i, d: Math.max(1, Math.hypot(p[0] - i.x, p[1] - i.y)), a: Math.atan2(p[1] - i.y, p[0] - i.x) * 180 / Math.PI, w0: i.w, a0: i.a, was: JSON.stringify(st)}; live.id = i.id; return; }
  const i = hit(p); last = i?.id || sel; sel = i?.id || null; if (i) drag = {kind: 'move', i, p, x: i.x, y: i.y, was: JSON.stringify(st), sx: ev.clientX, sy: ev.clientY}; tools(); select();
});
B.addEventListener('pointermove', ev => {
  if (line) { if (line.by === ev.pointerId) for (const e of ev.getCoalescedEvents?.() || [ev]) { const p = spot(e), q = line[line.length - 1]; if (line.length < 900 && Math.hypot(p[0] - q[0], p[1] - q[1]) > 3) line.push(p); } paint(); return; }
  if (!drag || !fingers.has(ev.pointerId)) { if (ev.pointerType === 'mouse') B.style.cursor = !intro() && !pen && hit(spot(ev)) ? 'grab' : ''; return; }
  const p = spot(ev), i = drag.i; fingers.set(ev.pointerId, p);
  if (drag.kind === 'move' && !drag.go && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 4) return;
  if (!drag.go) { drag.go = true; keep(drag.was); } i.moved = true;
  const {W, H, s, ox, oy} = frame(st.ratio, fit().L), inX = x => clamp(x, -ox / s, (W - ox) / s), inY = y => clamp(y, -oy / s, (H - oy) / s);
  if (drag.kind === 'move') {
    const cx = (W / 2 - ox) / s, cy = (H / 2 - oy) / s, x = drag.x + p[0] - drag.p[0], y = drag.y + p[1] - drag.p[1], vx = Math.abs(x - cx) < 9, vy = Math.abs(y - cy) < 9;
    if ((vx && !drag.vx) || (vy && !drag.vy)) buzz(); drag.vx = vx; drag.vy = vy;
    i.x = inX(vx ? cx : x); i.y = inY(vy ? cy : y); B.querySelector('.snap.v').hidden = !vx; B.querySelector('.snap.h').hidden = !vy;
  } else {
    let d, a; if (drag.kind === 'grip') { d = Math.hypot(p[0] - i.x, p[1] - i.y); a = Math.atan2(p[1] - i.y, p[0] - i.x) * 180 / Math.PI; }
    else if (fingers.size === 2) { const q = pair(); d = q.d; a = q.a; i.x = inX(drag.x + q.m[0] - drag.m[0]); i.y = inY(drag.y + q.m[1] - drag.m[1]); } else return;
    i.w = clamp(drag.w0 * d / drag.d, 40, 1300); i.a = turn(drag.a0 + a - drag.a);
  }
  paint();
});
for (const n of ['pointerup', 'pointercancel']) B.addEventListener(n, ev => { if (line) { if (line.by !== ev.pointerId) return; const b = {kind: 'line', pts: line.map(q => q.map(v => Math.round(v * 10) / 10)), c: inkNow(), w: brush.w}; line = null; if (n === 'pointerup') addBit(b, lineBox(b)); ui(); return; }
  fingers.delete(ev.pointerId); if (!drag) return; live.id = live.v = null; drag = null; B.querySelectorAll('.snap').forEach(e => e.hidden = true); ui(); });
B.addEventListener('wheel', ev => { const i = fit().items.find(q => q.id === sel); if (!i) return; ev.preventDefault(); if (!B.wheel) { keep(); live.id = i.id; } clearTimeout(B.wheel); B.wheel = setTimeout(() => { B.wheel = 0; live.id = live.v = null; ui(); }, 300); i.moved = true; i.w = clamp(i.w * (ev.deltaY < 0 ? 1.04 : 1 / 1.04), 40, 1300); paint(); }, {passive: false});
// Safari would zoom the page with the same two fingers. Outside the board, zooming the page keeps working
for (const n of ['gesturestart', 'gesturechange']) B.addEventListener(n, ev => ev.preventDefault(), {passive: false});
$('keys').addEventListener('focusin', ev => { sel = ev.target.dataset.id; tools(); select(); });
addEventListener('keydown', ev => {
  if (ev.target.closest?.('input,select,textarea') || document.querySelector('dialog[open]') || busy) return;
  if ((ev.ctrlKey || ev.metaKey) && /^[zy]$/i.test(ev.key)) { ev.preventDefault(); step(ev.shiftKey || ev.key.toLowerCase() === 'y'); return; } if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const i = fit().items.find(q => q.id === sel); if (!i) return; const m = {ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8]}[ev.key], z = {'+': 1.06, '=': 1.06, '-': 1 / 1.06}[ev.key], r = {'[': -5, ']': 5}[ev.key], del = ev.key === 'Delete' || ev.key === 'Backspace';
  if (!m && !z && !r && !del) return; ev.preventDefault(); if (del) { act.remove(i); return; } keep(); i.moved = true; if (m) { i.x += m[0]; i.y += m[1]; } if (z) i.w = clamp(i.w * z, 40, 1300); if (r) i.a += r; save(); paint();
});
function step(on) { const [from, to] = on ? [redo, undo] : [undo, redo]; if (!from.length) return; stop(); to.push(JSON.stringify(st)); st = JSON.parse(from.pop()); sel = null; ui(); }
const swapped = new Set, act = {
  flip: i => { keep(); i.f = !i.f; }, front: i => { keep(); i.moved = true; i.z = Math.max(...fit().items.map(q => q.z)) + 1; }, back: i => { keep(); i.moved = true; i.z = Math.min(...fit().items.map(q => q.z)) - 1; },
  swap: i => { const id = swap(PIECES, i.id, fit().items.filter(q => q !== i).map(q => q.id), {seen: swapped, max: st.mode === 'budget' ? BUDGET - total(fit()) + P[i.id].p : 1e9}); if (!id) return; keep(); swapped.add(i.id); if (swapped.size > 60) swapped.clear(); const h = i.w / P[i.id].r; if (i.moved) i.w = Math.min(i.w * 1.3, Math.sqrt(i.w * h * P[id].r)); i.id = sel = id; get(id); layout(fit()); ui(); },
  original: i => { keep(); i.id = sel = P[i.id].alt; get(i.id); layout(fit()); ui(); },
  reset: i => { keep(); i.moved = false; i.f = false; i.a = 0; layout(fit()); }, remove: i => { if (i.id === fit().lock) return; keep(); fit().items = fit().items.filter(q => q !== i); sel = null; ui(); }};

// Panels
function tools() { hold(bar); }
// Panels are rebuilt on each change. This puts the keyboard focus back where it was.
function hold(fn) {
  const e = document.activeElement, d = e?.dataset, n = d && ['a', 'bg', 's', 'm', 'r', 'arr', 'hue', 'id', 'f', 'tr', 'line', 'cat', 'ol', 'oe', 'kind', 'scope', 'e', 'st', 'face', 'let', 'tint', 'idle', 'count', 'fx', 'pat', 'wf', 'wm', 'wc', 'wt', 'sk'].find(q => d[q] !== undefined), css = e?.id ? '#' + CSS.escape(e.id) : n ? `[data-${n}="${CSS.escape(d[n])}"]` : ''; fn();
  if (css && !e.isConnected) document.querySelector(css)?.focus({preventScroll: true});
}
function bar() {
  $('bar').innerHTML = sel ? Object.keys(act).filter(n => n === 'original' ? P[sel].alt : n !== 'swap' || (P[sel].p && sel !== fit().lock)).map(n => `<button data-a="${n}" ${n === 'remove' && sel === fit().lock ? 'disabled' : ''}>${t(n === 'original' && P[sel].raw ? 'cutOut' : n)}</button>`).join('')
    : `<button id="undo" ${undo.length ? '' : 'disabled'}>${t('undo')}</button>${redo.length ? `<button id="redo">${t('redo')}</button>` : ''}` + GROUND.slice(0, redo.length ? 3 : 4).map(c => `<button class="set" data-bg="${c}" aria-label="${t('bg', {c})}" aria-pressed="${fit().L.c === c && fit().L.bg !== 'photo' && fit().L.bg !== 'none'}"><span style="background:${c}"></span></button>`).join('') + `<button id="clear" ${fit().items.length ? '' : 'disabled'}>${t('clear')}</button>`;
}

// The list. Every piece gets one button that is kept, so pictures never load twice or flicker.
const nodes = new Map, node = p => {
  let e = nodes.get(p.id); if (e) return e;
  e = document.createElement('button'); e.className = 'it' + (p.wait ? ' wait' : ''); e.id = 'i-' + p.id; e.innerHTML = `<figure><img src="${p.thumb}" alt="" width="120" height="120" loading="lazy" decoding="async"></figure><span>${esc(p.t)}</span><b>${p.p ? money(p.p) : t('yours')}</b>`;
  const m = e.querySelector('img'); if (m.complete && m.naturalWidth) m.className = 'ok'; else { m.onload = () => m.className = 'ok'; m.onerror = () => { m.onerror = null; setTimeout(() => m.src = p.thumb, 1500); }; }
  nodes.set(p.id, e); return e;
};
const find = s => { const words = $('q').value.trim().toLowerCase().split(/\s+/).filter(Boolean); return (s === 'own' ? OWN : PIECES.filter(p => p.s === s && (!hue || p.c.includes(hue)) && (!price || PRICE[price](p.p, s) || fit().items.some(i => i.id === p.id)))).filter(p => words.every(w => p.k.includes(w))); };
function tabs() { $('tabs').innerHTML = SLOTS.map(s => pressed('t-' + s, tab === s, t('slot.' + s), s === 'own' ? OWN.length || undefined : find(s).length)).join(''); }
function tray() {
  const T = $('tray'), q = $('q').value.trim(), list = find(tab), filtered = !!(q || hue || price), key = [tab, q.toLowerCase(), hue, price, OWN.map(p => p.id).join(), tidying, every, week(), price === 'left' ? list.map(p => p.id) : ''].join('|');
  if (!$('cols').firstChild) $('cols').innerHTML = [['k', '#15191b'], ['g', '#9aa3a6'], ['w', '#fff'], ['b', '#4d7fb8'], ['c', 'conic-gradient(#d9534a,#e6b43c,#5b9a55,#c86a9a,#d9534a)']].map(([h, c]) => `<button data-hue="${h}" title="${t('hue.' + h)}" aria-label="${t('hue.' + h)}"><span style="background:${c}"></span></button>`).join('');
  const own = tab === 'own'; $('cols').hidden = $('priceBox').hidden = own; for (const e of $('cols').children) e.setAttribute('aria-pressed', e.dataset.hue === hue);
  $('q').placeholder = t('find');
  const P$ = $('price'), kinds = ['', 'low', 'mid', 'high', ...(st.mode === 'budget' ? ['left'] : [])]; if (P$.options.length !== kinds.length) P$.innerHTML = kinds.map(v => `<option value="${v}">${t('price.' + (v || 'any'))}</option>`).join(''); P$.value = price; $('priceBox').classList.toggle('on', !!price);
  if (!own || !OWN.length) tidying = false; T.classList.toggle('tidy', tidying);
  if (T.dataset.t !== key) {
    const extra = html => { const e = document.createElement('div'); e.innerHTML = html; return e.firstElementChild; }, all = [];
    if (own) all.push(extra(`<button class="it" id="up"><figure class="plus">${t('addPhoto')}</figure><span>${t('ownClothes')}</span><b>${t('plain')}</b></button>`)); if (own && list.length) all.splice(1, 0, extra(`<div class="wk"><button id="tidy" aria-pressed="${tidying}">${t(tidying ? 'tidyOff' : 'tidyOn')}</button></div>`));
    const first = own || filtered ? list : now(tab), rest = first.length < list.length ? list.filter(p => !first.includes(p)) : [];
    if (rest.length) all.push(extra(`<div class="wk"><b>${t('week')}</b><span>${t('weekNew')}</span>${every ? '' : `<button id="every">${t('seeAll', {n: list.length})}</button>`}</div>`));
    all.push(...first.map(node));
    if (rest.length) all.push(...(every ? [extra(`<div class="wk" id="rest"><b>${t('theRest')}</b></div>`), ...rest.map(node)] : [extra(`<div class="wk end"><button data-every="1">${t('seeAll', {n: list.length})}</button></div>`)]));
    if (tab === 'shoes' && !filtered) all.push(extra(`<p class="soon">${t('shoesSoon')}</p>`));
    if (!list.length && !own) { const other = SLOTS.filter(s => s !== tab && s !== 'own').map(s => [s, find(s).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 2); all.push(extra(`<div id="nothing"><p>${t('nothing')}</p><div class="chips">${other.map(([s, n]) => `<button id="t-${s}" data-stay="1">${t('elsewhere', {n, s: t('slot.' + s)})}</button>`).join('')}<button id="unfilter">${t('unfilter')}</button></div></div>`)); }
    T.replaceChildren(...all); T.dataset.t = key; T.scrollTo(0, 0);
  }
  const worn = new Set(fit().items.map(i => i.id)); for (const p of list) nodes.get(p.id)?.classList.toggle('in', worn.has(p.id) || worn.has(p.alt));
}
let shKey = '';
function look(quick) {
  const L = fit().L, one = P['498'] || PIECES[0], im = image(one.id);
  if (!$('sh-soft')) { $('shs').innerHTML = SHADOWS.map(s => `<button id="sh-${s}"><canvas width="132" height="132"></canvas>${t('sh.' + s)}</button>`).join(''); $('arrs').innerHTML = ARR.map(a => `<button data-arr="${a}">${t('arr.' + a)}</button>`).join(''); $('sws').innerHTML = GROUND.map(c => `<button class="set" data-bg="${c}" aria-label="${t('bg', {c})}"><span style="background:${c}"></span></button>`).join('') + `<input id="c" type="color" aria-label="${t('anyColour')}">`; }
  if (!$('ratios').firstChild) { $('ratios').innerHTML = Object.keys(RATIOS).map(r => `<button data-r="${r}">${r}</button>`).join(''); $('sizes').innerHTML = ['9:16', '4:5', '1:1', '16:9'].map(r => `<button data-r="${r}">${r === '9:16' ? t('r.916') : r}</button>`).join(''); }
  for (const s of SHADOWS) $('sh-' + s).setAttribute('aria-pressed', L.sh === s);
  const q = [L.sa, L.sd, L.dir, L.sc, L.gc, im?.width].join(); if (im && q !== shKey && !quick) { shKey = q; for (const s of SHADOWS) { const c = $('sh-' + s).firstChild, g = c.getContext('2d'); g.clearRect(0, 0, 132, 132); draw(g, {name: '', items: [{id: one.id, x: 400, y: 500, w: 660, a: 0, z: 1}], L: {...L, sh: s, name: false, total: false, mark: false, tags: false, cap: '', pat: 'none', bg: 'solid', c: s === 'sticker' || s === 'glow' ? '#c9d6d9' : '#f3f6f6'}}, '1:1', .132, opts()); } }
  for (const n of ['sa', 'sd', 'dir']) $(n).value = L[n]; if (document.activeElement !== $('nm')) $('nm').value = fit().name; caps(); $('sc').value = L.sh === 'glow' ? L.gc : L.sc; $('c').value = L.c;
  $('r-sa').hidden = $('r-sc').hidden = $('r-sd').hidden = L.sh === 'none'; $('r-dir').hidden = ['none', 'glow'].includes(L.sh);
  for (const e of document.querySelectorAll('#sws [data-bg]')) e.setAttribute('aria-pressed', L.c === e.dataset.bg && ['solid', 'grad'].includes(L.bg));
  $('grad').setAttribute('aria-pressed', L.bg === 'grad'); $('none').setAttribute('aria-pressed', L.bg === 'none'); $('photo').setAttribute('aria-pressed', L.bg === 'photo');
  for (const e of document.querySelectorAll('[data-r]')) e.setAttribute('aria-pressed', st.ratio === e.dataset.r); for (const e of document.querySelectorAll('[data-arr]')) e.setAttribute('aria-pressed', fit().arr === e.dataset.arr);
  $('same').hidden = st.fits.length < 2 || room.look === 'arr'; for (const n of ['name', 'total', 'tags', 'mark']) $('x-' + n).checked = L[n]; chips('pats', PATTERNS, 'pat', L.pat || 'none', v => t('pat.' + v));
}
function chips(id, list, d, on, word, style) { $(id).innerHTML = list.map(v => `<button data-${d}="${v}" aria-pressed="${v === on}"${style ? ` style="${style(v)}"` : ''}>${esc(word(v))}</button>`).join(''); }
function colours(id, list, d, on) { // swatches, and a picker for any other colour
  if (!$(id).firstChild) $(id).innerHTML = list.map(c => `<button class="set" data-${d}="${c}" aria-label="${t('colourIs', {c})}"><span style="background:${c}"></span></button>`).join('') + `<input type="color" data-any="${d}" aria-label="${t('anyColour')}">`;
  for (const e of $(id).querySelectorAll('button')) e.setAttribute('aria-pressed', e.dataset[d] === on); $(id).lastChild.value = on;
}
// Text, stickers and drawing
let wrote = ''; // the text piece in the box. Words that are not on the fit yet stay there
function adding() {
  const b = bitSel(), x = bitSel('text'), now = {...brush, c: inkNow(), ...b}; colours('inks', ['#0c1a1f', '#ffffff', ...TINTS.slice(0, 5)], 'wc', now.c);
  chips('wfaces', FACES, 'wf', now.face, v => t('f.' + v), css); chips('wmodes', LETTERS, 'wm', now.mode, v => t('l.' + v)); $('wtints').hidden = !['box', 'glow', 'deep'].includes(now.mode); colours('wtints', TINTS, 'wt', now.tint);
  const mineNow = x ? sel : ''; if (mineNow !== wrote && document.activeElement !== $('wt')) $('wt').value = x ? x.text : ''; wrote = mineNow; $('wadd').textContent = t(x ? 'newText' : 'addText'); $('pen').textContent = t(pen ? 'penOff' : 'penOn'); $('pen').setAttribute('aria-pressed', pen); $('pw').value = brush.w;
  if ($('stickers').dataset.c !== now.c) { $('stickers').dataset.c = now.c; $('stickers').replaceChildren(...STICKERS.map((n, q) => { const e = document.createElement('button'), c = canvas(96, 96); e.dataset.sk = n; e.setAttribute('aria-label', t('aSticker') + ' ' + (q + 1)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(bitCanvas({kind: 'sticker', name: n, c: now.c}), 0, 0, 96, 96); e.append(c); return e; })); }
}
function video() {
  const pics = st.kind === 'pics', o = st[which], ending = which === 'end', one = scope === 'one', f = fit();
  chips('formats', FORMATS, 'form', st.format, v => t('form.' + v)); $('formNote').textContent = t('form.' + st.format + '.x'); $('again').hidden = !st.rule; soundUi();
  chips('kinds', ['video', 'pics'], 'kind', st.kind, v => t('kind.' + v)); for (const e of document.querySelectorAll('#video .film')) e.hidden = pics; caps();
  if (!$('styles').firstChild) $('styles').innerHTML = `<button id="surprise">${t('surprise')}</button>` + Object.entries(STYLES).map(([n, s]) => `<button data-st="${n}" style="${css(s.face)};background:${s.colours[0]};color:${against(s.colours[0])};box-shadow:inset 0 0 0 1px #0c1a1f1f">${t('style.' + n)}</button>`).join('');
  chips('edges', ['open', 'end'], 'e', which, v => t('edge.' + v)); for (const n of ['edgeRow', 'otBox', 'cats', 'lines', 'byRow']) $(n).hidden = ending; $('endNote').hidden = !ending; $('endNote').textContent = t('endNote', {s: endText(st)});
  chips('faces', FACES, 'face', st.face, v => t('f.' + v), css); chips('letters', LETTERS, 'let', st.letters, v => t('l.' + v)); colours('tints', TINTS, 'tint', st.tint);
  chips('idles', IDLE, 'idle', st.idle, v => t('idle.' + v)); chips('counts', COUNT, 'count', st.count, v => t('count.' + v)); chips('effects', EFFECTS, 'fx', st.fx, v => t('fxl.' + v)); $('x-drift').checked = st.drift;
  $('x-edge').checked = st.open.on; $('openBox').hidden = !ending && !o.on; $('x-by').checked = st.open.by; $('secs').value = o.secs; $('secsb').textContent = sec(o.secs) + ' s'; if (document.activeElement !== $('ot')) $('ot').value = titleOf(st, total, which);
  chips('cats', Object.keys(LINES), 'cat', cat, v => t('cat.' + v)); if (!ending) chips('lines', LINES[cat].filter(v => lineText(v, st, total)), 'line', o.line, v => lineText(v, st, total)); chips('looks', LOOKS, 'ol', o.look, v => t('look.' + v)); chips('fxs', FX, 'oe', o.fx, v => t('fx.' + v));
  chips('scopeBox', ['all', 'one'], 'scope', scope, v => v === 'all' ? t('scopeAll') : t('scopeOne', {n: st.cur + 1})); $('scopeBox').hidden = st.fits.length < 2; chips('transes', TRANS, 'tr', one ? f.tr || st.trans : st.trans, v => t('tr.' + v));
  $('eachList').innerHTML = [...f.items].sort((a, b) => a.z - b.z).map(i => `<label class="pc"><img src="${P[i.id].thumb}" alt=""><span>${esc(P[i.id].t)}</span><select data-im="${i.id}">${['', ...EACH].map(m => `<option value="${m}"${(i.m || '') === m ? ' selected' : ''}>${t(m ? 'm.' + m : 'likeFit')}</option>`).join('')}</select></label>`).join('');
  const tile = e => e === 'end' || st.open.on ? `<button data-s="${e}" aria-pressed="${intro() === e}" aria-label="${t(e + 'Tile')}"><canvas></canvas></button>` : ''; $('slides').innerHTML = tile('open') + st.fits.map((f, n) => `<button data-s="${n}" aria-pressed="${n === st.cur && !intro()}" aria-label="${t('fitN', {n: n + 1})}"><canvas></canvas></button>`).join('') + tile('end') + (st.fits.length < 20 ? `<button id="plus">${t('newFit')}</button>` : '');
  const [W, H] = RATIOS[st.ratio];
  for (const e of ['open', 'end']) { const c = document.querySelector(`[data-s="${e}"] canvas`); if (!c) continue; c.width = 180; c.height = Math.round(180 * H / W); edgeReady(e).then(() => { if (c.isConnected) still(c.getContext('2d'), edgeN(e), 180 / W, {st, shots: new Map, opts: opts()}); }); }
  st.fits.forEach((f, n) => { const c = document.querySelector(`[data-s="${n}"] canvas`); c.width = 180; c.height = Math.round(180 * H / W); ready(f).then(() => { if (c.isConnected) draw(c.getContext('2d'), {...f, L: {...f.L, tags: false}}, st.ratio, 180 / W, opts()); }); });
  $('left').disabled = !st.cur || intro() || !!busy; $('left').parentNode.hidden = st.fits.length < 2; $('right').disabled = intro() || st.cur >= st.fits.length - 1 || !!busy; $('del').disabled = st.fits.length < 2 || intro() || !!busy; $('capBox').hidden = intro();
  chips('motions', INS, 'm', one ? motionOf(st, st.cur) : st.motion, v => t('m.' + v));
  $('speeds').innerHTML = [30, 60].map(n => `<button data-f="${n}" aria-pressed="${(dc.inside ? 30 : st.fps) === n}">${t('fps', {n})}</button>`).join(''); $('speeds').hidden = dc.inside || pics;
  $('pace').value = st.pace; $('paceb').textContent = sec(st.pace) + ' s'; $('x-zone').checked = st.zone; $('zoneRow').hidden = st.ratio !== '9:16';
}
const sec = v => (+v).toFixed(2).replace(/0$/, '');
const INS = MOTION.filter(m => m !== 'whip'), EACH = INS.filter(m => !['zoom', 'flip', 'layers'].includes(m)); // for a whole fit, and for one piece
const caps = () => { for (const e of document.querySelectorAll('.cap')) if (document.activeElement !== e) e.value = fit().L.cap || ''; };
const edgeReady = e => ready({items: idsFor(st, edgeN(e)).map(id => ({id}))}), openReady = () => Promise.all([edgeReady('open'), edgeReady('end'), loadFaces(document.fonts, [st.face])]);
const shown = () => st.fits.filter(f => f.items.length), pictures = () => asFilm(st).fits.filter(f => f.items.length).length + (st.open.on ? 1 : 0) + 1;
let saver = 0, touched = false;
function packed() { const bits = {}; for (const f of st.fits) for (const i of f.items) if (P[i.id]?.spec) bits[i.id] = P[i.id].spec; return JSON.stringify({...st, bits, fits: st.fits.map(f => ({...f, was: undefined, L: {...f.L, bg: f.L.bg === 'photo' ? 'solid' : f.L.bg}}))}); }
function save() { try { localStorage.setItem('fit', packed()); } catch {} touched ||= undo.length > 0; if (touched) { clearTimeout(saver); saver = setTimeout(putPost, 1200); } }
// The post you are working on is kept in the list "My posts"
async function putPost() {
  clearTimeout(saver); if (!touched || !shown().length) return; const f = shown()[0], [W, H] = RATIOS[st.ratio], c = canvas(200, 200 * H / W), data = packed(), id = st.id, name = st.open.on && titleOf(st, total).trim() || f.name || t('untitled'), n = st.fits.length; await ready(f); draw(c.getContext('2d'), {...f, L: {...f.L, tags: false, bg: f.L.bg === 'none' ? 'solid' : f.L.bg}}, st.ratio, 200 / W, opts());
  await store.put('posts', {id, at: Date.now(), name, n, data, thumb: c.toDataURL('image/jpeg', .8)});
}
function ui() { hold(render); }
const dear = () => { const x = broken(st, total); return x ? t('dear', {m: '$' + x.m, s: '$' + x.s}) : ''; };
function sums() {
  const f = fit(), n = total(f), b = st.mode === 'budget', over = b && n > BUDGET, film = pane === 'video', pics = film && st.kind === 'pics';
  $('shuf').hidden = $('done').hidden = film; $('mk').hidden = !film; $('play').hidden = !film || pics; $('prog').hidden = !busy;
  $('play').textContent = playing ? t(big() ? 'edit' : 'stop') : t('play'); $('done').textContent = t(st.fits.length > 1 ? 'toVideo' : 'finish'); $('new').classList.toggle('tight', st.mode !== 'free'); $('play').disabled = !!busy; $('mk').textContent = busy ? t('cancel') : t(pics ? 'makePics' : 'make'); $('total').className = over && !film ? 'over' : '';
  if (film) { $('total').textContent = busy ? Math.round((busy.p || 0) * 100) + '%' : t('fits', {n: st.fits.length}); $('info').textContent = busy ? t('making') : dear() || note || (cleaning && t('cleaning')) || (pics ? t('nPics', {n: pictures()}) : '') || t('seconds', {n: length(asFilm(st)).toFixed(1)}); }
  else { $('total').textContent = money(n); $('info').textContent = note || (cleaning ? t('cleaning') : f.items.some(i => P[i.id].gone) ? t('goneHere', {n: f.items.filter(i => P[i.id].gone).length}) : over ? t('over', {m: money(n - BUDGET)}) : b ? t('left', {m: money(BUDGET - n)}) : f.lock ? t('today', {t: P[f.lock].t}) : t('asOf', {d: day})); }
  $('done').disabled = st.fits.length < 2 && (f.items.length < 1 || over); $('mk').disabled = !busy && !st.fits.some(q => q.items.length);
}
let note = '', noteEnd = 0, cleaning = 0; const tell = s => { note = s; clearTimeout(noteEnd); noteEnd = setTimeout(() => { note = ''; sums(); }, 5000); sums(); };
const PANES = ['clothes', 'add', 'look', 'video'], ROOMS = {add: ['words', 'stickers', 'draw'], look: ['ground', 'shadow', 'arr', 'text', 'ratio'], video: ['style', 'fits', 'title', 'form', 'sound', 'cuts', 'moves', 'type', 'fx', 'size']}, room = {add: 'words', look: 'ground', video: 'style'}; // every panel shows one small section at a time
const svg = d => `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`, ARROW = svg('m7 3 6 6-6 6'), PLUS = svg('M9 3v12M3 9h12'), CROSS = svg('m4 4 10 10M14 4 4 14');
function rooms() {
  const list = ROOMS[pane]?.filter(r => st.kind !== 'pics' || pane !== 'video' || !['sound', 'cuts', 'moves'].includes(r)); if (!list) return; if (!list.includes(room[pane])) room[pane] = list[0]; const now = room[pane], N = document.querySelector(`#${pane} .rooms`), key = list.join();
  if (N.dataset.k !== key) { N.dataset.k = key; N.innerHTML = list.map(r => `<button data-room="${r}">${t('room.' + r)}</button>`).join(''); }
  for (const e of N.children) e.setAttribute('aria-pressed', e.dataset.room === now); for (const e of document.querySelectorAll(`#${pane} .room`)) e.hidden = !e.dataset.in.split(' ').includes(now);
}
function enter(r) { room[pane] = r; if (pane === 'video') { atEdge = r === 'title' || r === 'type'; if (r === 'type') which = 'open'; } if (r !== 'draw') pen = false; ui(); $(pane).scrollTop = 0; const e = document.querySelector(`#${pane} [data-room="${r}"]`), N = e.parentNode; N.scrollTo({left: e.offsetLeft - (N.clientWidth - e.offsetWidth) / 2, behavior: calm}); }
// Where the arrows next to the board go
const stops = () => { const a = st.fits.map((f, n) => n).filter(n => pane !== 'video' || st.format !== 'versus' || n % 2 === 0); return pane === 'video' ? [...(st.open.on ? ['open'] : []), ...a, 'end'] : a; }, spotNow = () => intro() || (pane === 'video' && st.format === 'versus' ? st.cur - st.cur % 2 : st.cur);
const goTo = v => { atEdge = v === 'open' || v === 'end'; if (atEdge) which = v; else st.cur = +v; sel = null; ui(); };
function plus() { const f = fit(); keep(); const n = newFit({L: {...copy(f.L), cap: ''}, arr: f.arr, name: t('fitN', {n: st.fits.length + 1}), lock: f.lock}); mix(n); atEdge = false; st.fits.push(n); st.cur = st.fits.length - 1; sel = null; ui(); }
function render() {
  const f = fit(), [W, H] = RATIOS[st.ratio];
  $('m-free').hidden = st.mode === 'free'; $('mine').hidden = st.mode !== 'free'; $('m-free').innerHTML = st.mode === 'free' ? '' : `${t('mode.' + st.mode)} ${CROSS}`; $('m-free').setAttribute('aria-label', t('leave', {m: t('mode.' + st.mode)}));
  rooms(); const s = stops(), at = s.indexOf(spotNow()); $('prev').hidden = at < 1; $('next').hidden = at === s.length - 1 && (pane === 'video' || st.fits.length > 19); $('next').innerHTML = at < s.length - 1 ? ARROW : PLUS; $('next').setAttribute('aria-label', t(at < s.length - 1 ? 'next' : 'newFit')); $('nth').textContent = intro() ? t(intro() + 'Tile') : st.fits.length > 1 ? `${+spotNow() + 1}${both() ? ' + ' + (+spotNow() + 2) : ''} / ${st.fits.length}` : '';
  $('panes').innerHTML = PANES.map(p => pressed('p-' + p, pane === p, t('pane.' + p))).join('');
  for (const p of PANES) $(p).hidden = pane !== p;
  B.style.setProperty('--ar', W / H); $('zone').toggleAttribute('hidden', !(st.zone && pane === 'video' && st.ratio === '9:16'));
  if (pane !== 'add') pen = false; if (pane === 'clothes') { tabs(); tray(); } else if (pane === 'add') adding(); else { look(pane !== 'look'); if (pane === 'video') video(); } tools(); more(); sums();
  $('keys').innerHTML = f.items.map(i => `<button data-id="${i.id}">${esc(t('keys', {t: P[i.id].t}))}</button>`).join(''); save(); paint();
}

// Clicks
$('app').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || b.id === 'grip') return; const id = b.id, d = b.dataset, f = fit(); if (busy && id !== 'mk') return; if (playing && id !== 'play') stop();
  if (id.startsWith('m-')) mode(id.slice(2)); else if (id.startsWith('p-')) { doneTyping(); pane = id.slice(2); ui(); if (pane !== 'clothes') $(pane).scrollTop = 0; } else if (id.startsWith('t-')) { tab = id.slice(2); ui(); reveal(); }
  else if (id.startsWith('i-')) { if (tidying && P[id.slice(2)].s === 'own') forgetOwn(id.slice(2)); else add(id.slice(2)); } else if (id === 'up') { warm(); $('own').click(); } else if (id === 'every' || d.every) { every = true; ui(); const T = $('tray'), e = $('rest'); if (e) T.scrollTo({left: e.offsetLeft - T.offsetLeft - 6, top: e.offsetTop - T.offsetTop - 4, behavior: calm}); } else if (id === 'unfilter') { $('q').value = hue = price = ''; ui(); }
  else if (id.startsWith('sh-')) { keep(); const L = f.L, side = ['long', 'hard']; L.sh = id.slice(3); if (side.includes(L.sh) && L.dir === 90) L.dir = 45; else if (!side.includes(L.sh) && L.dir === 45) L.dir = 90; ui(); }
  else if (d.hue) { hue = hue === d.hue ? '' : d.hue; ui(); } else if (d.a) { const i = f.items.find(q => q.id === sel); if (i) { act[d.a](i); if (d.a !== 'remove') { save(); tools(); paint(); } } }
  else if (d.bg) { keep(); f.L.c = d.bg; if (f.L.bg !== 'grad') f.L.bg = 'solid'; ui(); } else if (id === 'grad') { keep(); f.L.bg = f.L.bg === 'grad' ? 'solid' : 'grad'; ui(); } else if (id === 'none') { keep(); f.L.bg = f.L.bg === 'none' ? 'solid' : 'none'; ui(); }
  else if (id === 'photo') { if (photo && f.L.bg !== 'photo') { keep(); f.L.bg = 'photo'; ui(); } else $('bgfile').click(); }
  else if (d.form) { keep(); st.format = d.form; if (d.form !== 'show') atEdge = false; ui(); if (st.kind === 'video') play(st.cur); } else if (id === 'again') again(); else if (id === 'sadd') $('sfile').click(); else if (id === 'sgone') { keep(); st.sound = sound = null; ui(); } else if (id === 'new' || id === 'mine') ideas(id === 'new' ? 'ideas' : 'posts'); else if (id === 'tidy') { tidying = !tidying; ui(); }
  else if (d.kind) { st.kind = d.kind; ui(); } else if (d.cat) { cat = d.cat; ui(); $(id)?.focus(); } else if (d.line) { keep(); atEdge = true; st.open.line = d.line; ui(); $('ot').value = titleOf(st, total, which); } else if (d.ol) { keep(); atEdge = true; st[which].look = d.ol; ui(); } else if (d.oe) { keep(); st[which].fx = d.oe; ui(); play(which === 'end' ? st.fits.length : undefined); }
  else if (d.e) { which = d.e; atEdge = true; ui(); } else if (d.st || id === 'surprise') { keep(); if (d.st) applyStyle(st, STYLES[d.st]); else surprise(st); faces(); ui(); play(); }
  else if (d.face) { keep(); atEdge = true; st.face = d.face; faces(); ui(); } else if (d.let) { keep(); atEdge = true; st.letters = d.let; ui(); } else if (d.tint) { keep(); atEdge = true; st.tint = d.tint; if (st.letters === 'plain') st.letters = 'box'; ui(); }
  else if (d.idle) { keep(); st.idle = d.idle; ui(); play(st.cur); } else if (d.count) { keep(); st.count = d.count; ui(); play(st.cur); } else if (d.fx) { keep(); st.fx = d.fx; ui(); if (st.kind === 'video') play(st.cur); } else if (d.pat) { keep(); f.L.pat = d.pat; if (!['solid', 'grad'].includes(f.L.bg)) f.L.bg = 'solid'; ui(); }
  else if (id === 'tap') tap(); else if (d.wf || d.wm || d.wc || d.wt) restyle(d); else if (d.sk) { pen = false; sel = addBit({kind: 'sticker', name: d.sk, c: inkNow()}) || sel; ui(); } else if (id === 'pen') { pen = !pen; sel = null; ui(); }
  else if (id === 'wadd') { pen = false; if (bitSel('text')) { sel = null; $('wt').value = ''; } else if (!$('wt').value.trim()) { $('wt').focus(); return; } else { sel = addBit({kind: 'text', text: $('wt').value.trim(), face: brush.face, mode: brush.mode, c: inkNow(), tint: brush.tint}) || sel; } ui(); }
  else if (d.scope) { scope = d.scope; atEdge = false; ui(); } else if (d.tr) { keep(); if (scope === 'one') f.tr = d.tr; else { st.trans = d.tr; for (const q of st.fits) delete q.tr; } ui(); play(scope === 'one' ? st.cur : 1); }
  else if (d.r) { keep(); st.ratio = d.r; ui(); } else if (d.arr) { keep(); arrange(f, d.arr); sel = null; ui(); } else if (d.f) { st.fps = +d.f; ui(); }
  else if (d.s) { goTo(d.s); if (atEdge) enter('title'), goTo(d.s); } else if (id === 'plus') plus(); else if (d.room) enter(d.room); else if (id === 'prev' || id === 'next') { const s = stops(), to = s[s.indexOf(spotNow()) + (id === 'next' ? 1 : -1)]; to === undefined ? plus() : goTo(to); }
  else if (id === 'left' || id === 'right') { keep(); const n = st.cur + (id === 'left' ? -1 : 1); [st.fits[st.cur], st.fits[n]] = [st.fits[n], st.fits[st.cur]]; st.cur = n; ui(); } else if (id === 'del') { keep(); st.fits.splice(st.cur, 1); st.cur = Math.min(st.cur, st.fits.length - 1); sel = null; ui(); } else if (id === 'same') { keep(); st.fits.forEach(q => q.L = {...copy(f.L), cap: q.L.cap || ''}); ui(); }
  else if (d.m) { keep(); const own = scope === 'one' ? [f] : st.fits; if (scope === 'one') f.m = d.m; else { st.motion = d.m; for (const q of own) delete q.m; } for (const q of own) for (const i of q.items) delete i.m; ui(); play(scope === 'one' ? st.cur : 0); } else if (id === 'play') playing ? stop() : play(undefined, true); else if (id === 'mk') { if (busy) { busy.stop = true; busy.halt?.(); } else if (st.kind === 'pics') makePics(); else make(); }
  else if (id === 'undo' || id === 'redo') step(id === 'redo'); else if (id === 'clear') { keep(); f.items = f.items.filter(i => i.id === f.lock); layout(f); ui(); } else if (id === 'shuf') { keep(); mix(f); sel = null; ui(); } else if (id === 'done') { if (st.fits.length > 1) { pane = 'video'; ui(); } else finish(); } else if (id === 'bye') $('hello').hidden = true;
});
// Text pieces: a tap changes the picked one, and what the next one will look like
function restyle(d) {
  const c = d.wf ? {face: d.wf} : d.wm ? {mode: d.wm} : d.wc ? {c: d.wc} : {tint: d.wt}; Object.assign(brush, c); const x = bitSel(); if (x && (d.wc || x.kind === 'text')) redoBit(c); ui();
  if (d.wf) loadFaces(document.fonts, [d.wf]).then(() => { if (bitSel('text')?.face === d.wf) { redoBit({}, false); ui(); } }); // drawn again once the font is there
}
const faces = () => loadFaces(document.fonts, [st.face]).then(() => { if (pane === 'video' && !playing) video(); paint(); });
// Tapping along with a sound sets the time per fit to a whole number of beats
const clock = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0');
function toBeat(beat) { const whole = (v, a, b) => { let n = Math.max(1, Math.round(v / beat)); while (n * beat > b && n > 1) n--; while (n * beat < a) n++; return n * beat; }; st.pace = clamp(whole(st.pace, .4, 4), .4, 4); st.open.secs = clamp(whole(st.open.secs, 1.2, 4), 1.2, 4); st.end.secs = clamp(whole(st.end.secs, 1.2, 4), 1.2, 4); }
// Starts the sound at about this second, on a beat, and sets every cut to the beat
function startAt(from) {
  const long = length(asFilm(st)); from = clamp(from, 0, Math.max(0, sound.buf.duration - Math.min(long, sound.buf.duration))); sound.beat = song.beat(sound, from, long + 4); const b = sound.beat;
  if (b) { from = b.first + Math.round((from - b.first) / b.every) * b.every; while (from < 0) from += b.every; toBeat(b.every); } st.sound.start = from;
}
function soundUi() {
  const on = !!(sound && st.sound); $('sone').hidden = !on; $('sadd').hidden = on; $('tapRow').hidden = on; if (!on) return; const c = $('swave'), W = c.width = 600, H = c.height = 90, g = c.getContext('2d'), D = sound.buf.duration, a = st.sound.start / D * W, b = Math.min(W, a + Math.max(4, length(asFilm(st)) / D * W)); sound.peaks ||= song.peaks(sound, 120);
  g.fillStyle = '#1c728822'; g.beginPath(); g.roundRect(a, 0, b - a, H, 10); g.fill(); sound.peaks.forEach((v, n) => { const x = n * 5 + 1, h = Math.max(4, v * (H - 14)); g.fillStyle = x + 2 >= a && x <= b ? '#1c7288' : '#0c1a1f33'; g.beginPath(); g.roundRect(x, (H - h) / 2, 3, h, 1.5); g.fill(); });
  $('sname').textContent = st.sound.name; $('sfrom').max = Math.max(.1, D - 1); if (document.activeElement !== $('sfrom') || !held) $('sfrom').value = st.sound.start; $('sfromb').textContent = clock(st.sound.start); $('skeep').checked = st.sound.keep; $('sbeat').textContent = sound.beat ? t('onBeat', {n: Math.round(60 / sound.beat.every)}) : t('noBeat');
}
$('sfile').addEventListener('change', async ev => {
  const file = ev.target.files[0]; ev.target.value = ''; if (!file) return; $('sadd').textContent = t('hearing'); $('sadd').disabled = true;
  try { if (file.size > 80e6) throw Error('large'); const s = await song.open(file); keep(); sound = {...s, id: 's' + Date.now()}; st.sound = {id: sound.id, name: file.name.replace(/\.[^.]+$/, '').slice(0, 40), start: 0, keep: true}; startAt(song.drop(s, length(asFilm(st)))); store.put('sounds', {id: sound.id, blob: file, at: Date.now()}); ui(); play(); } catch (e) { console.info('Sound:', e.message); tell(t('badSound')); }
  $('sadd').textContent = t('addSound'); $('sadd').disabled = false;
});
$('sfrom').addEventListener('input', ev => { if (!held) { keep(); held = true; stop(); } st.sound.start = +ev.target.value; soundUi(); }); $('sfrom').addEventListener('change', ev => { held = false; startAt(+ev.target.value); ui(); play(); }); $('skeep').addEventListener('change', ev => { st.sound.keep = ev.target.checked; save(); });
for (const n of ['pace', 'secs']) $(n).addEventListener('change', () => { if (sound?.beat && st.sound) { toBeat(sound.beat.every); ui(); } });
async function openSound() { const want = st.sound; sound = null; if (!want) return; const r = await store.get('sounds', want.id); try { if (!r) throw Error('gone'); const s = await song.open(r.blob); if (st.sound?.id !== want.id) return; sound = {...s, id: want.id, beat: song.beat(s, want.start)}; } catch { if (st.sound?.id === want.id) st.sound = null; } if (pane === 'video') ui(); }

// Captions for under the post
let turnOf = 0; function words(on) { const n = st.fits.length > 1; toBuy('obuy', mine(on && n)); $('obuy').textContent = t(on && n ? 'buyAll' : 'buy'); $('caps').hidden = !on; turnOf = 0; if (on) { $('capt').value = write(st, total, P, 0, day); $('capw').textContent = dear(); } $('ccopy').textContent = t('copyCap'); }
$('cnext').addEventListener('click', () => { $('capt').value = write(st, total, P, ++turnOf, day); $('ccopy').textContent = t('copyCap'); });
$('ccopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('capt').value); $('ccopy').textContent = t('capCopied'); } catch { $('capt').select(); tell2(t('capHand')); } });

// --- Ideas and your posts -----------------------------------------------------------------------
let shelf = 'ideas';
async function ideas(to = 'ideas') {
  stop(); shelf = to; $('iWhy').textContent = ''; const D = $('ideas'); if (!$('icards').firstChild) $('icards').innerHTML = Object.entries(IDEAS).map(([n, v]) => { const s = STYLES[v.style], c = s.colours[0]; return `<button data-idea="${n}" style="background:${c};color:${against(c)};box-shadow:inset 0 0 0 1px #0c1a1f1a"><b style="${css(s.face)}">${esc(t('i.' + n))}</b><span>${esc(t('i.' + n + '.x'))}</span></button>`; }).join('');
  if (!D.open) D.showModal(); D.scrollTop = 0; $('ishelf').innerHTML = ['ideas', 'posts'].map(v => `<button data-shelf="${v}" aria-pressed="${v === shelf}">${t('shelf.' + v)}</button>`).join(''); $('iIdeas').hidden = shelf !== 'ideas'; $('iPosts').hidden = shelf !== 'posts'; if (shelf === 'posts') { await putPost(); posts(); }
}
const when = new Intl.DateTimeFormat(lang, {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'});
async function posts() {
  const list = (await store.all('posts')).sort((a, b) => b.at - a.at); $('iNone').hidden = !!list.length;
  $('iList').replaceChildren(...list.map(p => { const e = document.createElement('div'); e.className = 'mine'; e.innerHTML = `<button data-open="${esc(p.id)}"><img alt=""><b></b><span></span></button><div class="chips"><button data-twin="${esc(p.id)}">${t('twin')}</button><button data-gone="${esc(p.id)}">${t('remove')}</button></div>`; e.querySelector('img').src = p.thumb; e.querySelector('b').textContent = p.name; e.querySelector('span').textContent = (p.id === st.id ? t('openNow') : when.format(p.at)) + ', ' + t('fits', {n: p.n}); return e; }));
}
// Leaves the post you are working on in "My posts" and starts with another one
async function another(to) { await putPost(); undo = []; redo = []; sel = null; atEdge = false; st = to; }
async function openPost(id, twin) {
  const p = await store.get('posts', id); if (!p) return; const old = JSON.parse(p.data); if (twin) old.id = fresh().id; if (!twin && id === st.id) { $('ideas').close(); return; } await another(fresh()); await restore(old); touched = true; pane = 'video'; $('ideas').close(); ui(); if (twin) tell(t('twinned'));
}
function clothe(rule) { // the fits of a post, or null when no outfit is that cheap
  const used = new Set, fits = []; let fixed = [];
  for (let n = 0; n < rule.n; n++) { const ids = dress(PIECES, {...rule, fixed}, used); if (!ids) break; ids.forEach(i => used.add(i)); if (rule.same && !n) fixed = ids.filter(i => P[i].s === rule.same); if (rule.same && !fixed.length) { n--; if (used.size > 300) break; used.add('x' + used.size); continue; } fits.push(ids); } return fits.length ? fits : null;
}
async function makePost(rule) {
  const fits = clothe(rule); if (!fits) { const m = least(PIECES, {...rule, max: undefined}); $('iWhy').textContent = m ? t('tooCheap', {m: '$' + m}) : t('noFits'); return; }
  await another(fresh()); const names = Object.keys(STYLES), s = STYLES[rule.style] || STYLES[pick(names)];
  Object.assign(st, {ratio: '9:16', format: rule.format || 'show', count: rule.count || 'plain', pace: fits.length > 5 ? 1.2 : 1.6, rule: {...rule, text: undefined}, fits: fits.map((ids, n) => newFit({name: t('fitN', {n: n + 1}), items: ids.map(id => ({id, a: 0})), L: {...LOOK, cap: rule.caps?.[n] || ''}}))});
  st.fits.forEach(f => layout(f)); applyStyle(st, s); if (rule.text) Object.assign(st.open, {line: '', text: rule.text}); else st.open.line = rule.line; touched = true; pane = 'video'; $('video').scrollTop = 0; $('ideas').close(); room.video = 'style'; faces(); ui(); play(undefined, true); tell(t('madeIt'));
}
// The same idea in other clothes. The look stays.
function again() { const fits = clothe({...st.rule, n: st.fits.length}); if (!fits) return; keep(); st.fits.slice(0, fits.length).forEach((f, n) => { f.items = [...fits[n].map(id => ({id, a: 0})), ...f.items.filter(i => isBit(i.id))]; f.at = {}; layout(f); }); sel = null; ui(); play(); }
$('ideas').addEventListener('click', ev => {
  const b = ev.target.closest('button'), d = b?.dataset; if (ev.target === $('ideas')) return $('ideas').close(); if (!b) return;
  if (d.idea) { const {text, ...v} = IDEAS[d.idea]; makePost({...v, ...(text && {text: t('i.' + text + '.o', {n: v.n})})}); } else if (d.shelf) ideas(d.shelf); else if (b.id === 'iclose' || b.id === 'iown') { if (b.id === 'iown') { another(fresh()).then(() => { fit().name = t('fitN', {n: 1}); pane = 'clothes'; ui(); }); } $('ideas').close(); }
  else if (d.round) { another(fresh()).then(() => { fit().name = t('fitN', {n: 1}); pane = 'clothes'; mode(d.round); touched = true; tell(t('mode.' + d.round + '.x')); }); $('ideas').close(); } else if (d.open) openPost(d.open); else if (d.twin) openPost(d.twin, true); else if (d.gone) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('sure'); return; } if (d.gone === st.id) { clearTimeout(saver); touched = false; } store.drop('posts', d.gone).then(posts); }
});
$('iform').addEventListener('submit', ev => { ev.preventDefault(); const v = $('iask').value.trim(); if (!v) { $('iask').focus(); return; } doneTyping(); makePost(understand(v, PIECES)); });

let taps = []; function tap() {
  const now = performance.now(); if (now - taps[taps.length - 1] > 2000) taps = []; taps.push(now); if (taps.length > 12) taps.shift(); if (taps.length < 4) { $('bpm').textContent = t('tapMore'); return; }
  const beat = (now - taps[0]) / (taps.length - 1) / 1000; if (taps.length === 4) keep(); toBeat(beat); $('bpm').textContent = t('bpm', {n: Math.round(60 / beat)}); $('pace').value = st.pace; $('paceb').textContent = sec(st.pace) + ' s'; save(); sums();
}
// The tab you picked slides into view on narrow screens
const reveal = () => { const e = $('t-' + tab), T = $('tabs'); if (e && T.scrollWidth > T.clientWidth + 4) T.scrollTo({left: e.offsetLeft - (T.clientWidth - e.offsetWidth) / 2, behavior: calm}); };
// The sharp picture is fetched as soon as a mouse rests on a piece
$('tray').addEventListener('pointerover', ev => { const e = ev.pointerType === 'mouse' && ev.target.closest?.('[id^="i-"]'); if (e && P[e.id.slice(2)]) get(e.id.slice(2)); });
let held = false; const slide = (id, fn) => { $(id).addEventListener('input', ev => { if (!held) { keep(); held = true; } fn(ev.target.value); save(); if (pane === 'look') look(true); if (pane === 'video') { $('paceb').textContent = sec(st.pace) + ' s'; $('secsb').textContent = sec(st[which].secs) + ' s'; sums(); } paint(); }); $(id).addEventListener('change', () => { held = false; if (pane === 'look') look(); if (pane === 'video') video(); tools(); }); };
look(); for (const n of ['sa', 'sd', 'dir']) slide(n, v => fit().L[n] = +v); slide('sc', v => fit().L[fit().L.sh === 'glow' ? 'gc' : 'sc'] = v); slide('c', v => { fit().L.c = v; if (fit().L.bg !== 'grad') fit().L.bg = 'solid'; }); slide('pace', v => { stop(); st.pace = +v; }); slide('secs', v => { stop(); st[which].secs = +v; });
for (const n of ['name', 'total', 'tags', 'mark']) $('x-' + n).addEventListener('change', ev => { keep(); fit().L[n] = ev.target.checked; if (n === 'mark') for (const f of st.fits) f.L.mark = ev.target.checked; ui(); });
$('x-zone').addEventListener('change', ev => { st.zone = ev.target.checked; ui(); }); $('x-drift').addEventListener('change', ev => { stop(); keep(); st.drift = ev.target.checked; ui(); play(st.cur); });
for (const [n, key] of [['edge', 'on'], ['by', 'by']]) $('x-' + n).addEventListener('change', ev => { stop(); keep(); st.open[key] = ev.target.checked; atEdge = st.open.on; ui(); });
// Any colour from the picker. While it is dragged, one step for Undo
let picking = false; for (const id of ['inks', 'wtints', 'tints']) { $(id).addEventListener('input', ev => { const d = ev.target.dataset.any, v = ev.target.value; if (!d) return; if (d === 'tint') { if (!picking) keep(); st.tint = v; if (st.letters === 'plain') st.letters = 'box'; atEdge = true; paint(); } else { const c = d === 'wc' ? {c: v} : {tint: v}; Object.assign(brush, c); if (bitSel()) { if (!picking) keep(); redoBit(c, false); } paint(); } picking = true; }); $(id).addEventListener('change', () => { picking = false; ui(); }); }
let writing = false; $('wt').addEventListener('input', () => { if (!bitSel('text') || !$('wt').value.trim()) return; if (!writing) { redoBit({text: $('wt').value}); writing = true; } else redoBit({text: $('wt').value}, false); save(); select(); paint(); }); $('wt').addEventListener('change', () => { writing = false; }); $('pw').addEventListener('input', () => { brush.w = +$('pw').value; }); $('pw').addEventListener('change', () => { if (bitSel('line')) { redoBit({w: brush.w}); ui(); } });
$('each').addEventListener('toggle', () => more());
// Typing counts as one step for Undo
const typed = (e, fn) => { let on = false; e.addEventListener('input', () => { stop(); if (!on) { keep(); on = true; } fn(e.value); save(); paint(); }); e.addEventListener('change', () => { on = false; setTimeout(ui, 250); }); }; // later, or the button that was tapped to leave the field would be replaced under the finger
typed($('ot'), v => { atEdge = true; st.open.line = ''; st.open.text = v; sums(); for (const e of $('lines').children) e.setAttribute('aria-pressed', false); }); $('ot').addEventListener('focus', () => { stop(); atEdge = true; ui(); });
for (const e of document.querySelectorAll('.cap')) { typed(e, v => { fit().L.cap = v.trim(); }); e.addEventListener('focus', () => { stop(); if (atEdge) { atEdge = false; ui(); } }); }
$('each').addEventListener('change', ev => { const i = fit().items.find(q => q.id === ev.target.dataset.im); if (!i) return; keep(); if (ev.target.value) i.m = ev.target.value; else delete i.m; ui(); play(st.cur); });
$('price').addEventListener('change', ev => { price = ev.target.value; ui(); });
$('q').addEventListener('input', () => { tabs(); tray(); }); $('q').addEventListener('keydown', ev => { if (ev.key === 'Enter') ev.target.blur(); });
let named = false; $('nm').addEventListener('input', ev => { if (!named) { keep(); named = true; } fit().name = ev.target.value.trim(); save(); paint(); }); $('nm').addEventListener('change', () => { named = false; tools(); }); addEventListener('resize', paint); new ResizeObserver(paint).observe($('fit'));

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
const blobOf = (c, type = 'image/png', q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('memory')), type, q));
// The photo is on the fit at once. A moment later the same photo without its background takes its place.
function ownPiece(id, name, w, h, blob, more) { const src = URL.createObjectURL(blob); return P[id] = {id, s: 'own', t: name, k: name.toLowerCase(), p: 0, r: w / h, src, thumb: src, blob, ...more}; }
$('own').addEventListener('change', async ev => {
  const files = [...ev.target.files].slice(0, 8), todo = []; ev.target.value = '';
  for (const file of files) {
    const c = await read(file, 1100); let blob; try { blob = await blobOf(c); } catch { tell(t('badPhoto')); continue; }
    const id = 'own' + Date.now() + OWN.length, name = file.name.replace(/\.[^.]+$/, '').slice(0, 40) || t('yourPiece'), p = ownPiece(id + 'r', name, c.width, c.height, blob, {raw: true, wait: true});
    keepOwn(p, c.width, c.height); c.width = 0; OWN.push(p); store.stay(); cleaning++; add(p.id); todo.push({file, id, p, name});
  }
  for (const {file, id, p, name} of todo) {
    let c = await read(file, 2400), done = null; try { const o = await clean(c); done = o.found ? o : null; } catch (e) { console.info('Cut out:', e.message); const q = await read(file, 1100), o = q && cutout(q); if (o) done = {blob: await blobOf(o).catch(() => null), w: o.width, h: o.height}; }
    if (c) c.width = 0; c = null; cleaning--; p.wait = false; nodes.get(p.id)?.classList.remove('wait');
    if (done?.blob) cutIn(p, ownPiece(id, name, done.w, done.h, done.blob, {alt: p.id})); else tell(t('noCut')); ui();
  }
});
const keepOwn = (p, w, h) => store.put('own', {id: p.id, name: p.t, w, h, blob: p.blob, raw: p.raw, alt: p.alt});
function forgetOwn(id) { const ids = [id, P[id].alt].filter(Boolean); OWN.splice(OWN.findIndex(p => ids.includes(p.id)), 1); for (const f of st.fits) f.items = f.items.filter(i => !ids.includes(i.id)); undo = []; redo = []; for (const q of ids) { store.drop('own', q); URL.revokeObjectURL(P[q].src); } touched = true; st.fits.forEach(layout); sel = null; ui(); }
async function cutIn(p, q) {
  await get(q.id); p.alt = q.id; OWN[OWN.indexOf(p)] = q; keepOwn(p, p.r, 1); keepOwn(q, q.r, 1); const change = x => x.replaceAll(`"${p.id}"`, `"${q.id}"`); undo = undo.map(change); redo = redo.map(change); if (sel === p.id) sel = q.id;
  for (const f of st.fits) { let on = false; for (const i of f.items) if (i.id === p.id) { i.id = q.id; on = true; } for (const a of Object.values(f.at || {})) if (a[p.id]) { a[q.id] = a[p.id]; delete a[p.id]; } if (on) layout(f); } ui();
}
$('bgfile').addEventListener('change', async ev => { const file = ev.target.files[0], c = file && await read(file, 2200); ev.target.value = ''; if (!c) { if (file) tell(t('badPhoto')); return; } const m = canvas(12, 12), g = m.getContext('2d'); g.drawImage(c, 0, c.height * .85, c.width, c.height * .15, 0, 0, 12, 12); const d = g.getImageData(0, 0, 12, 12).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += (.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]) / 255; photo = {im: c, lum: s / 144}; keep(); fit().L.bg = 'photo'; ui(); });

// Links. The public site hands out the address that works on every network; test versions hand out their own.
const HOST = dc.inside || /(^|\.)fashionsea\.online$/.test(location.hostname) ? SITE.link : location.origin;
const linkTo = code => HOST + '/fit/' + code;
const mine = (all = st.fits.length > 1) => all ? packAll(st, P) : fit().items.some(i => slot(i) !== 'own') ? pack(fit(), st.ratio, P) : '';
// "Buy this fit": a page on the site with every piece, today's price and a link to the shop
const toBuy = (id, code) => { $(id).hidden = !code; if (code) $(id).href = linkTo(code) + '/buy'; };
async function share(all, say) {
  const code = mine(all), url = code ? linkTo(code) : HOST + '/fit-builder';
  if (dc.inside && code && await dc.share(code, t('shareText'))) return;
  try { await navigator.clipboard.writeText(url); say(t('linkCopied')); } catch { say(url); }
}

// Finished picture
const slug = () => fit().name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'fit';
const canShare = type => { if (dc.inside) return false; try { return phone && !!navigator.canShare?.({files: [new File(['x'], 'x', {type})]}); } catch { return false; } };
let run = 0, pic = null; const PIC = ['send', 'save', 'copy'];
const show = (e, blob) => { if (e.src?.startsWith('blob:')) URL.revokeObjectURL(e.src); if (blob) e.src = URL.createObjectURL(blob); else e.removeAttribute('src'); };
async function card() {
  const me = ++run, [W, H] = RATIOS[st.ratio], z = 1800 / Math.max(1000, Math.min(W, H)), clear = $('cut').checked; pic = null; for (const n of PIC) $(n).disabled = true;
  await ready(fit()); await document.fonts.load('600 40px "Hanken Grotesk"').catch(() => {}); if (me !== run) return;
  let b = null; for (const q of [z, z * .6]) { const c = canvas(W * q, H * q); draw(c.getContext('2d'), fit(), st.ratio, q, opts({back: !clear})); b = await blobOf(c).catch(() => null); c.width = c.height = 0; if (b) break; } // an old phone that runs out of memory gets a smaller picture
  if (me !== run || !b) return; pic = b; for (const n of PIC) $(n).disabled = false; if (fit().items.some(i => !imgs.get(i.id)?.sharp)) $('msg').textContent = t('missing');
  show($('card'), b); $('wrap').classList.toggle('clear', clear || fit().L.bg === 'none');
}
async function finish() {
  sel = null; ui(); $('msg').textContent = ''; $('name').value = fit().name; $('cut').checked = false; $('save').textContent = t(canShare('image/png') ? 'sharePic' : 'savePic'); $('copy').hidden = dc.inside || canShare('image/png') || !window.ClipboardItem; $('send').hidden = !dc.canSend(); $('save').className = dc.canSend() ? 'line' : 'go';
  $('list').innerHTML = SLOTS.flatMap(s => fit().items.filter(i => slot(i) === s && !isBit(i.id))).map(i => { const p = P[i.id]; return `<li><span>${esc(p.t)}</span><span>${p.p ? money(p.p) : p.gone ? t('gone') : ''}</span></li>`; }).join('') + `<li><span>${t('total')}</span><span>${money(total(fit()))}</span></li>`;
  toBuy('buy', mine(false)); $('card').src = $('cv').toDataURL('image/jpeg', .85); $('dlg').showModal(); card(); $('back').focus({preventScroll: true}); $('dlg').scrollTop = 0;
}
$('name').addEventListener('input', () => { fit().name = $('name').value.trim(); save(); card(); }); $('cut').addEventListener('change', card);
$('back').addEventListener('click', () => $('dlg').close()); $('dlg').addEventListener('close', () => { run++; pic = null; show($('card')); ui(); });
// true when the file is saved or shared, so the last step can be shown
async function give(blob, name, say) {
  if (dc.inside) { await dc.keep(blob, name, say); return false; }
  if (canShare(blob.type)) { try { await navigator.share({files: [new File([blob], name, {type: blob.type})]}); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); say(t('saved')); return true;
}
const say = s => $('msg').textContent = s;
$('send').addEventListener('click', () => pic && dc.send(pic, slug() + '.png', say));
$('save').addEventListener('click', async () => { const b = pic; if (b && await give(b, slug() + '.png', say)) after(b); });
$('copy').addEventListener('click', async () => { try { await navigator.clipboard.write([new ClipboardItem({'image/png': pic})]); say(t('copied')); } catch { say(t('noCopy')); } });
$('link').addEventListener('click', () => share(false, say));

// The last step: the finished video or picture, and where to go next
let out = null; const tell2 = s => $('omsg').textContent = s;
function after(blob, info) {
  const film = !!info; out = {blob, name: slug() + (film ? '.' + info.ext : '.png'), film}; if ($('dlg').open) $('dlg').close();
  $('ovid').hidden = !film; $('oimg').hidden = film; $('opics').hidden = true; show($('ovid'), film && blob); show($('oimg'), !film && blob); if (film) $('ovid').play().catch(() => {});
  $('otitle').textContent = t(film ? 'vidDone' : 'picDone'); $('osub').textContent = film ? t('vidInfo', info) + ' ' + (info.heard ? t('vidHeard') : info.wanted ? t('vidMute', {t: st.sound.name, at: clock(st.sound.start)}) : st.sound ? t('vidBeat', {t: st.sound.name, at: clock(st.sound.start)}) : t('vidAdd')) : ''; words(film); $('osub').hidden = !film; $('osave').hidden = !film; $('osave').textContent = t(canShare(blob.type) ? 'shareVid' : 'saveVid'); $('osend').hidden = !film || !dc.canSend(); $('osave').className = $('osend').hidden ? 'go' : 'line'; tell2('');
  if (!$('out').open) $('out').showModal(); $('out').scrollTop = 0; (film ? $('osave') : $('oback')).focus({preventScroll: true});
}
// Phones share at most ten files at once, so more pictures go in turns
const TURN = 10, allWord = () => { const n = out.album.length, a = out.next; $('osave').textContent = !canShare('image/jpeg') ? t('saveAll', {n}) : n <= TURN ? t('shareAll', {n}) : t('shareSome', {a: a + 1, b: Math.min(n, a + TURN)}); };
function album(list) {
  out = {album: list, next: 0, film: true}; $('ovid').hidden = $('oimg').hidden = $('osend').hidden = true; $('opics').hidden = false; $('osave').className = 'go'; $('osave').hidden = dc.inside; $('otitle').textContent = t('picsDone'); $('osub').hidden = false; $('osub').textContent = t('picsInfo'); tell2(''); allWord(); words(true);
  $('opics').replaceChildren(...list.map((p, n) => { const b = document.createElement('button'), m = new Image; b.dataset.pic = n; b.setAttribute('aria-label', t('saveOne', {n: n + 1})); m.alt = ''; show(m, p.blob); b.append(m, Object.assign(document.createElement('i'), {textContent: n + 1})); return b; }));
  $('out').showModal(); $('out').scrollTop = $('opics').scrollTop = 0; $('osave').focus({preventScroll: true});
}
$('opics').addEventListener('click', ev => { const p = out?.album?.[ev.target.closest('button')?.dataset.pic]; if (p) give(p.blob, p.name, tell2); });
async function giveAll() {
  const o = out, list = o.album;
  if (canShare('image/jpeg')) { const files = list.slice(o.next, o.next + TURN).map(p => new File([p.blob], p.name, {type: p.blob.type})); try { await navigator.share({files}); o.next = o.next + TURN < list.length ? o.next + TURN : 0; if (out === o) allWord(); return; } catch (e) { if (e.name === 'AbortError') return; } }
  for (const p of list) { if (out !== o) return; const a = document.createElement('a'), u = URL.createObjectURL(p.blob); a.href = u; a.download = p.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); await new Promise(r => setTimeout(r, 350)); }
  tell2(t('savedAll'));
}
$('osave').addEventListener('click', () => out && (out.album ? giveAll() : give(out.blob, out.name, tell2))); $('osend').addEventListener('click', () => out && dc.send(out.blob, out.name, tell2)); $('olink').addEventListener('click', () => share(out?.film && st.fits.length > 1, tell2));
$('oback').addEventListener('click', () => $('out').close()); $('out').addEventListener('close', () => { show($('ovid')); show($('oimg')); for (const m of $('opics').querySelectorAll('img')) show(m); $('opics').replaceChildren(); $('ovid').load(); out = null; });

// "There is more below" buttons: gone once the panel is scrolled, or the Save button is in view
const seen = new Set, dn = $('tosave').firstElementChild;
const seat = () => pane + room[pane];
function more() { const e = $(pane); $('more').hidden = pane === 'clothes' || seen.has(seat()) || e.scrollHeight - e.clientHeight < 40; }
for (const id of ['look', 'video', 'add']) $(id).addEventListener('scroll', () => { if (pane === id && $(id).scrollTop > 16) { seen.add(seat()); more(); } }, {passive: true});
$('more').addEventListener('click', ev => { ev.stopPropagation(); const e = $(pane); e.scrollBy({top: e.clientHeight * .8, behavior: calm}); });
new ResizeObserver(more).observe($('side')); new IntersectionObserver(([e]) => { dn.hidden = e.isIntersecting; }, {root: $('dlg')}).observe($('save'));
dn.addEventListener('click', () => $('save').scrollIntoView({block: 'center', behavior: calm}));

// Video. The preview and the file use the same scene().
const big = () => document.body.classList.contains('watch'), narrow = matchMedia('(max-width:699px)');
async function play(from, whole) { // whole: on a phone, the preview gets the screen. from: the fit to start at, shown with the change into it. Without it, from the very beginning
  stop(); if (sound) song.wake(); sel = null; const me = playing = performance.now(); if (whole && narrow.matches) { document.body.classList.add('watch'); board(); } $('sel').hidden = $('empty').hidden = true; sums(); await Promise.all([openReady(), ...st.fits.map(ready)]); if (playing !== me) return;
  const S = asFilm(st), at = momentOf(st, Math.min(from ?? 0, st.fits.length)) + (st.format === 'versus' && from >= st.fits.length ? st.fits.length % 2 : 0), late = from > 0 && at ? Math.max(0, openFor(S) + at * S.pace - Math.min(.6, S.pace * .5)) : from >= 0 ? openFor(S) : 0, began = sound && st.sound && st.kind === 'video' ? await song.sing(sound.buf, st.sound.start, length(S), late).catch(() => 0) : 0; if (playing !== me) { if (!playing) song.hush(); return; }
  const c = $('cv'), g = c.getContext('2d'), ctx = {st: S, shots: new Map, opts: opts()}, t0 = began || performance.now() - late * 1000, z = k, frame = now => {
    if (playing !== me) { for (const o of ctx.shots.values()) o.width = o.height = 0; return; }
    if (z !== k) { ctx.shots.clear(); } g.clearRect(0, 0, c.width, c.height); scene(g, Math.max(0, (now - t0) / 1000) % length(S), c.width / RATIOS[st.ratio][0], ctx); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
}
function stop() { if (!playing) return; song.hush(); playing = 0; document.body.classList.remove('watch'); sums(); paint(); }

const FONTS = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch { return []; } }).filter(r => r instanceof CSSFontFaceRule).map(r => { const v = n => r.style.getPropertyValue(n); return [v('font-family').replace(/["']/g, ''), new URL(/url\("?([^")]+)/.exec(v('src'))[1], document.baseURI).href, v('unicode-range') || 'U+0-10FFFF', v('font-weight') || 'normal', v('font-style') || 'normal']; });
// 1. In a worker: the page stays quick
async function inWorker(job) {
  const ids = new Set(st.fits.flatMap(f => f.items.map(i => i.id))), pieces = Object.fromEntries([...ids].map(id => { const {s, r, p, src, blob, t: name} = P[id]; return [id, {s, r, p, t: name, src: src && new URL(src, document.baseURI).href, blob}]; }));
  for (const id of ids) if (P[id].spec) pieces[id] = {...pieces[id], blob: await blobOf(imgs.get(id).im)};
  const bg = photo && st.fits.some(f => f.L.bg === 'photo') ? {im: await createImageBitmap(photo.im), lum: photo.lum} : null, w = new Worker(new URL('worker.js', document.baseURI), {type: 'module'});
  try {
    return await new Promise((ok, no) => {
      let quiet = 0; const wait = () => { clearTimeout(quiet); quiet = setTimeout(() => no(Error('no answer')), 25e3); }; wait(); job.halt = () => w.postMessage('stop');
      w.onerror = e => { clearTimeout(quiet); no(Error(e.message || 'worker')); };
      w.onmessage = ({data: m}) => { wait(); if (m.p !== undefined) { job.p = m.p; sums(); bar2(); return; } clearTimeout(quiet); if (m.error) no(Error(m.error)); else ok(m.buffer ? {blob: new Blob([m.buffer], {type: 'video/mp4'}), ext: 'mp4', f: m.fps} : null); };
      w.postMessage({st: job.film, sound: job.sound, pieces, photo: bg, fonts: FONTS, fps: job.fps, rate: job.rate}, bg ? [bg.im] : []);
    });
  } finally { w.terminate(); }
}
// 2. The same on the page, for browsers that cannot do it in a worker
async function onPage(job) {
  const cfg = await codecFor(SIZE[st.ratio], job.fps, job.rate); if (!cfg) throw Error('no encoder'); await Promise.all([document.fonts.load('600 40px "Hanken Grotesk"').catch(() => {}), openReady()]);
  const buffer = await encode({ctx: {st: job.film, shots: new Map, opts: opts()}, cfg, sound: job.sound, need: n => ready({items: idsFor(job.film, n).map(id => ({id}))}), tell: p => { job.p = p; sums(); bar2(); }, stopped: () => job.stop});
  return buffer && {blob: new Blob([buffer], {type: 'video/mp4'}), ext: 'mp4', f: cfg.framerate};
}
// 3. Recording the preview as it plays, for older browsers
async function record(job) {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) throw Error('unsupported'); const st = job.film; await Promise.all([openReady(), ...st.fits.map(ready)]);
  const size = SIZE[st.ratio], c = canvas(...size), g = c.getContext('2d'), z = size[0] / RATIOS[st.ratio][0], len = length(st), AAC = 'video/mp4;codecs=avc1.640028,mp4a.40.2', type = job.live && MediaRecorder.isTypeSupported(AAC) ? AAC : ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(q => MediaRecorder.isTypeSupported(q)), s = c.captureStream(30), au = type === AAC ? song.tape(sound.buf, st.sound.start) : null, r = new MediaRecorder(au ? new MediaStream([...s.getTracks(), au.track]) : s, {mimeType: type, videoBitsPerSecond: Math.min(job.rate, 12e6)}), parts = [], ctx = {st, shots: new Map, opts: opts()};
  r.ondataavailable = e => e.data.size && parts.push(e.data); const done = new Promise(q => r.onstop = q); scene(g, 0, z, ctx); r.start(); au?.go(); const t0 = performance.now();
  await new Promise(q => { const f = () => { const n = (performance.now() - t0) / 1000; if (n >= len || job.stop) return q(); scene(g, n, z, ctx); job.p = n / len; sums(); bar2(); requestAnimationFrame(f); }; f(); });
  r.stop(); await done; au?.end(); for (const q of s.getTracks()) q.stop(); for (const o of ctx.shots.values()) o.width = o.height = 0; c.width = c.height = 0; const ext = r.mimeType.includes('mp4') ? 'mp4' : 'webm'; return job.stop ? null : {heard: !!au, blob: new Blob(parts, {type: 'video/' + ext}), ext, f: 30};
}
const bar2 = () => $('prog').firstChild.style.width = (busy?.p || 0) * 100 + '%';
// Does this browser accept its own file? If not, the next way is tried.
const plays = blob => new Promise(ok => { const v = document.createElement('video'), u = URL.createObjectURL(blob), end = r => { clearTimeout(n); URL.revokeObjectURL(u); v.removeAttribute('src'); ok(r); }, n = setTimeout(() => end(true), 4000); v.muted = v.playsInline = true; v.preload = 'metadata'; v.onloadedmetadata = () => end(v.videoWidth > 0 && v.duration > 0); v.onerror = () => end(false); v.src = u; });
// Every fit as its own picture, for a photo slideshow. Same sizes as the video.
async function makePics() {
  stop(); sel = null; const S = asFilm(st), job = busy = {stop: false, p: 0}, [w, h] = SIZE[st.ratio], z = w / RATIOS[st.ratio][0], done = [], all = [...(st.open.on ? [-1] : []), ...S.fits.map((f, n) => f.items.length ? n : null).filter(n => n !== null), S.fits.length]; bar2(); ui(); let bad = false;
  try {
    await document.fonts.load('600 40px "Hanken Grotesk"').catch(() => {}); await openReady();
    for (const n of all) {
      if (job.stop) break; await ready({items: idsFor(S, n).map(id => ({id}))}); const end = n === S.fits.length;
      const c = canvas(w, h), g = c.getContext('2d'), ctx = {st: S, shots: new Map, opts: opts()}, clear = n >= 0 && !end && S.fits[n].L.bg === 'none';
      still(g, n, z, ctx);
      const b = await blobOf(c, clear ? 'image/png' : 'image/jpeg', .95); c.width = c.height = 0; for (const o of ctx.shots.values()) o.width = o.height = 0;
      done.push({blob: b, name: `${String(done.length + 1).padStart(2, '0')}-${end ? 'ending' : n < 0 ? 'opening' : 'fit-' + (n + 1)}.${clear ? 'png' : 'jpg'}`}); job.p = done.length / all.length; sums(); bar2();
    }
  } catch (e) { console.info('Pictures:', e.message); bad = true; }
  busy = null; ui(); if (bad || job.stop) tell(t(bad ? 'noPics' : 'cancelled')); else album(done);
}
async function make() {
  stop(); sel = null; const S = copy(asFilm(st)), seconds = length(S), fps = dc.inside ? 30 : st.fps, job = busy = {film: S, live: !!(sound && st.sound?.keep), stop: false, p: 0, fps, rate: rateFor(fps, dc.inside && dc.LIMIT, seconds)}, size = SIZE[st.ratio]; bar2(); ui(); let done = null, lock = null, left = false;
  if (job.live) job.sound = await song.pack(sound.buf, st.sound.start, seconds).catch(e => { console.info('Sound:', e.message); return null; });
  try { lock = await navigator.wakeLock?.request('screen'); } catch {}
  try {
    for (const way of [inWorker, onPage, record]) {
      if (job.stop) { left = true; break; }
      try { const r = await way(job); if (!r) { left = true; break; } if (way === record || await plays(r.blob)) { done = r; r.heard ??= !!job.sound; break; } } catch (e) { console.info('Video:', way.name, e.message); }
      job.p = 0;
    }
  } catch (e) { console.info('Video:', e.message); }
  lock?.release().catch(() => {}); busy = null; ui();
  if (done) after(done.blob, {heard: done.heard, wanted: job.live, ext: done.ext, w: size[0], h: size[1], f: done.f, mb: (done.blob.size / 1e6).toFixed(1)}); else tell(t(left ? 'cancelled' : 'noVideo'));
}

// Start: your last fit, or the example
let old = null; try { old = JSON.parse(localStorage.getItem('fit')); } catch {}
for (const o of (await store.all('own')).sort((a, b) => a.id < b.id ? -1 : 1)) ownPiece(o.id, o.name, o.w, o.h, o.blob, {raw: o.raw, alt: o.alt}); // your own photos, from the times before
for (const p of Object.values(P)) if (p.s === 'own' && !p.spec && !(p.raw && P[p.alt])) OWN.push(p);
async function restore(old) {
  await loadFaces(document.fonts, [...new Set(Object.values(old.bits || {}).map(b => b?.face).filter(f => FACES.includes(f)))]); for (const [id, b] of Object.entries(old.bits || {})) if (isBit(id) && goodBit(b)) makeBit(b, id); delete old.bits; delete old.card;
  let gone = false; for (const f of old.fits) { const n = f.items.length; f.items = f.items.filter(i => P[i.id]); gone ||= n !== f.items.length; if (f.lock && f.lock !== daily()) f.lock = null; f.L = {...LOOK, ...f.L}; }
  st = {...fresh(), ...old}; if (!FORMATS.includes(st.format)) st.format = 'show'; if (st.mode === 'lock' && !fit().lock) st.mode = 'free'; if (st.motion === 'whip') Object.assign(st, {motion: 'cut', trans: 'whip'}); if (!MOTION.includes(st.motion)) st.motion = 'pop'; if (!TRANS.includes(st.trans)) st.trans = 'flow'; st.open = {...OPEN, ...st.open}; st.end = {look: st.end?.look, fx: st.end?.fx, secs: st.end?.secs || END.secs}; for (const [e, d] of [[st.open, OPEN], [st.end, END]]) { if (!LOOKS.includes(e.look)) e.look = d.look; if (!FX.includes(e.fx)) e.fx = d.fx; } if (!FACES.includes(st.face)) st.face = 'clean'; if (!LETTERS.includes(st.letters)) st.letters = 'plain'; if (!EFFECTS.includes(st.fx)) st.fx = 'none'; faces(); if (gone) st.fits.forEach(layout); openSound();
}
if (old?.v === 5 && old.fits?.length && old.fits[old.cur] && RATIOS[old.ratio]) { await restore(old); touched = true; } else { old = null; fit().items = ['885', '498', '240', '1321', '1137', '1267'].filter(id => P[id]).map(id => ({id, a: 0})); layout(fit()); }
// Someone else's fit: /fit/<code>, or #f=<code>
function open(given) {
  const m = given || /^\/fit\/([\w.~-]+)$/.exec(location.pathname)?.[1] || /^#f=([\w.~-]+)$/.exec(location.hash)?.[1]; if (!m) return; const s = unpackAll(m, P);
  if (!dc.inside) history.replaceState(null, '', '/fit-builder/index.html' + location.search);
  if (!s) { tell(t('badLink')); return; } keep();
  // Your own fits stay: the linked one goes next to them. A linked slideshow opens on its own, and Undo brings yours back.
  const next = old && s.fits.length === 1 && st.ratio === s.ratio && st.mode === 'free' && st.fits.length < 12, same = f => JSON.stringify([f.name, f.L, f.items]), n = next ? st.fits.findIndex(f => same(f) === same(s.fits[0])) : -1;
  st = n >= 0 ? {...st, cur: n} : next ? {...st, cur: st.fits.length, fits: [...st.fits, ...s.fits]} : {...st, mode: 'free', ratio: s.ratio, cur: 0, fits: s.fits, ...(s.motion && {motion: s.motion}), ...(s.trans && {trans: s.trans}), ...(s.pace && {pace: s.pace})}; sel = null; if (s.fits.length > 1) pane = 'video';
  $('helloText').textContent = t('remix', {t: s.fits[0].name || t('untitled')}) + (s.gone ? ' ' + t('remixGone', {n: s.gone}) : ''); toBuy('hbuy', m); $('hbuy').textContent = t(s.fits.length > 1 ? 'buyAll' : 'buy'); $('hello').hidden = false;
}
translate(document); $('home').href = dc.inside ? SITE.link : '/'; $('notice').textContent = t('notice', {d: day}); $('join').textContent = t('plug.join', {n: SITE.members}); for (const e of document.querySelectorAll('.disc')) e.href = SITE.discord;
const linked = /^\/fit\/|^#f=/.test(location.pathname.startsWith('/fit/') ? location.pathname : location.hash) || dc.inside; open(); addEventListener('hashchange', () => { open(); ui(); }); if (dc.inside) { $('where').hidden = true; st.fps = 30; }
dc.start({open: c => { open(c); ui(); }, small: on => document.body.classList.toggle('small', on)}).catch(e => console.info('Discord:', e.message));
ui(); if (!old && !linked) ideas(); document.fonts.load('600 40px "Hanken Grotesk"').then(() => paint()).catch(() => {});
if ('serviceWorker' in navigator && !dc.inside && location.protocol === 'https:') navigator.serviceWorker.register('/fit-builder/sw.js', {scope: '/fit-builder/'}).catch(() => {});
