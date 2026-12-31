// Text, stickers and drawings on a fit. Each becomes a small picture that moves, turns and animates like a piece of clothing.
import {canvas} from './draw.js';
import {face, lead, letter} from './words.js';
// Stickers, drawn in a 100 x 100 box. f: filled (with a white edge), s: a line of this width.
const S = {
  arrow: {s: 9, d: 'M12 72C28 40 52 30 84 34M64 16 86 34 68 56'}, loop: {s: 8, d: 'M8 78C30 84 62 74 58 48 55 30 34 34 38 52 43 74 74 62 90 24M70 26 91 22 94 44'}, ring: {s: 6, d: 'M54 10C20 8 4 34 8 54 13 82 44 92 68 86 94 78 98 46 82 26 66 8 38 8 22 24'}, line: {s: 9, d: 'M6 56C30 44 66 42 95 47M20 72C40 64 62 62 82 65'}, cross: {s: 12, d: 'M20 20 80 80M80 20 20 80'}, tick: {s: 13, d: 'M12 54 38 80 88 22'},
  wow: {s: 8, d: 'M50 6V30M94 50H70M50 94V70M6 50H30M19 19 35 35M81 19 65 35M81 81 65 65M19 81 35 65'}, bracket: {s: 8, d: 'M30 8H10V92H30M70 8H90V92H70'},
  star: {f: 1, d: 'M50 5 63 36 96 39 71 61 79 94 50 76 21 94 29 61 4 39 37 36Z'}, spark: {f: 1, d: 'M50 3C54 36 64 46 97 50 64 54 54 64 50 97 46 64 36 54 3 50 36 46 46 36 50 3Z'}, heart: {f: 1, d: 'M50 90C10 60 4 42 8 28 15 6 42 8 50 28 58 8 85 6 92 28 96 42 90 60 50 90Z'}, bolt: {f: 1, d: 'M60 3 16 56H46L36 97 84 40H54Z'},
  flame: {f: 1, d: 'M52 4C58 26 84 38 84 64 84 84 68 96 50 96 32 96 16 84 16 64 16 50 24 42 32 32 34 44 38 48 44 48 40 32 42 16 52 4Z'}, crown: {f: 1, d: 'M6 24 28 48 50 12 72 48 94 24 86 84H14Z'}, drop: {f: 1, d: 'M50 4C70 34 84 50 84 66 84 84 68 96 50 96 32 96 16 84 16 66 16 50 30 34 50 4Z'}, flower: {f: 1, d: 'M50 34C38 6 70 2 62 34 88 18 98 48 66 50 98 56 82 86 60 64 68 98 34 98 42 64 18 86 2 58 34 52 2 46 14 16 38 36 40 34 44 32 50 34Z'},
  burst: {f: 1, d: 'M50 2 59 17 74 8 76 25 93 24 86 40 99 50 86 60 93 76 76 75 74 92 59 83 50 98 41 83 26 92 24 75 7 76 14 60 1 50 14 40 7 24 24 25 26 8 41 17Z'}, bubble: {f: 1, d: 'M20 8H80C90 8 97 15 97 25V55C97 65 90 72 80 72H46L22 94 26 72H20C10 72 3 65 3 55V25C3 15 10 8 20 8Z'}, tape: {f: 1, flat: 1, d: 'M2 38 8 34 98 30 95 36 99 42 95 48 98 54 96 62 4 68 6 60 1 54 5 48 1 43Z'}, smile: {f: 1, face: 1, d: 'M50 4A46 46 0 1 1 49.9 4Z'},
};
export const STICKERS = Object.keys(S);
export function bitCanvas(b) {
  if (b.kind === 'text') {
    const z = 130, rows = String(b.text).split('\n').slice(0, 5), m = canvas(4, 4).getContext('2d'), step = z * lead(b.face, b.mode), pad = z * .42; m.font = face(b.face, z); const ws = rows.map(r => m.measureText(r || ' ').width), w = Math.max(40, ...ws), c = canvas(Math.min(2400, w + pad * 2), step * rows.length + pad * 2), g = c.getContext('2d'); g.font = face(b.face, z);
    rows.forEach((r, n) => letter(g, r, c.width / 2 - ws[n] / 2, pad + n * step + step * .5 + z * .32, z, {mode: b.mode, ink: b.c, tint: b.tint, w: ws[n]})); return c;
  }
  if (b.kind === 'line') {
    const p = b.pts, xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs) - b.w, y0 = Math.min(...ys) - b.w, w = Math.max(...xs) + b.w - x0, h = Math.max(...ys) + b.w - y0, z = Math.min(2, 1400 / Math.max(w, h)), c = canvas(w * z, h * z), g = c.getContext('2d');
    g.scale(z, z); g.translate(-x0, -y0); g.lineCap = g.lineJoin = 'round'; g.lineWidth = b.w; g.strokeStyle = b.c; stroke(g, p); return c;
  }
  const s = S[b.name] || S.star, c = canvas(420, 420), g = c.getContext('2d'), d = new Path2D(s.d); g.scale(3.7, 3.7); g.translate(6.7, 6.7); g.lineCap = g.lineJoin = 'round';
  if (s.f) { if (!s.flat) { g.lineWidth = 9; g.strokeStyle = b.c === '#ffffff' ? '#0c1a1f' : '#ffffff'; g.stroke(d); } else g.globalAlpha = .78; g.fillStyle = b.c; g.fill(d); if (s.face) { g.fillStyle = g.strokeStyle = b.c === '#0c1a1f' ? '#ffffff' : '#0c1a1f'; g.lineWidth = 6; g.fill(new Path2D('M35 30A5 9 0 1 1 34.9 30ZM65 30A5 9 0 1 1 64.9 30Z')); g.stroke(new Path2D('M24 58C32 82 68 82 76 58')); } }
  else { g.lineWidth = s.s; g.strokeStyle = b.c; g.stroke(d); }
  return c;
}
// A smooth line through the points of a finger or mouse
export function stroke(g, p) {
  g.beginPath(); g.moveTo(...p[0]); if (p.length < 3) g.lineTo(p[p.length - 1][0] + .1, p[p.length - 1][1]);
  else { for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[p.length - 1]); } g.stroke();
}
export const lineBox = b => { const xs = b.pts.map(q => q[0]), ys = b.pts.map(q => q[1]), x0 = Math.min(...xs) - b.w, x1 = Math.max(...xs) + b.w, y0 = Math.min(...ys) - b.w, y1 = Math.max(...ys) + b.w; return {x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0}; };
// What was saved or came from undo is checked before it is drawn
const hex = c => /^#[0-9a-f]{6}$/i.test(c);
export const goodBit = b => !!b && hex(b.c) && (b.kind === 'text' ? typeof b.text === 'string' && b.text.length < 200 : b.kind === 'line' ? Array.isArray(b.pts) && b.pts.length > 0 && b.pts.every(q => Array.isArray(q) && q.every(Number.isFinite)) && b.w > 0 : b.kind === 'sticker' && Object.hasOwn(S, b.name));
