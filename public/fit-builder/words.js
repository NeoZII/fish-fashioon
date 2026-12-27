// Lettering: the fonts, and the ways text can be drawn. For openings, endings, text above a fit and text stickers.
import {INK} from './fit.js';
export const HANKEN = '"Hanken Grotesk",system-ui,sans-serif';
// name: css family, weight, style, how much bigger or smaller it runs, line height
const F = {
  clean: [HANKEN, 650, '', 1, 1.04], heavy: ['"Fit Heavy",' + HANKEN, 400, '', 1.04, 1.18], bubble: ['"Fit Bubble",' + HANKEN, 400, '', 1, 1.08],
  serif: ['"Fit Serif",' + HANKEN, 400, 'italic', 1.2, 1], marker: ['"Fit Marker",' + HANKEN, 400, '', .98, 1.08], gothic: ['"Fit Gothic",' + HANKEN, 700, '', 1.16, .98], pixel: ['"Fit Pixel",' + HANKEN, 400, '', 1.4, .94],
};
export const FACES = Object.keys(F), LETTERS = ['plain', 'box', 'outline', 'glow', 'deep'];
export const face = (n, z) => { const [f, w, s, k] = F[n] || F.clean; return `${s} ${w} ${(z * k).toFixed(1)}px ${f}`; };
export const lead = (n, mode) => (F[n] || F.clean)[4] * (mode === 'box' ? 1.17 : 1); // line height, as a part of the size
export const css = n => { const [f, w, s] = F[n] || F.clean; return `font-family:${f.replace(/"/g, "'")};font-weight:${w};font-style:${s || 'normal'}`; };
// Fonts load only once somebody needs them. A font that fails is replaced by the normal one.
export const loadFaces = (set, list = FACES) => Promise.all(list.map(n => set.load(face(n, 40)).catch(() => {})));

const light = c => { const n = parseInt(c.slice(1), 16); return .299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255) > 140; };
export const against = c => light(c) ? INK : '#ffffff';
// One word or line, its foot at y. z is the size, k the canvas pixels per unit, ink the normal colour, tint the accent.
export function letter(g, s, x, y, z, {mode = 'plain', ink = INK, tint = '#ff5b45', k = 1, w, pad = .16} = {}) {
  if (!s) return; g.save(); g.textAlign = 'left'; g.lineJoin = 'round';
  if (mode === 'box') { w ??= g.measureText(s).width; g.fillStyle = tint; g.beginPath(); const q = g.measureText('Hg'), up = (q.actualBoundingBoxAscent || z * .75) + z * .12, high = up + (q.actualBoundingBoxDescent || z * .2) + z * .06; g.roundRect(x - z * pad, y - up, w + z * pad * 2, high, z * .12); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = against(tint); g.fillText(s, x, y); }
  else if (mode === 'outline') { g.lineWidth = z * .17; g.strokeStyle = ink === INK ? '#ffffff' : INK; g.strokeText(s, x, y); g.shadowColor = 'transparent'; g.lineWidth = z * .035; g.fillStyle = ink; g.fillText(s, x, y); }
  else if (mode === 'glow') { g.fillStyle = tint; g.shadowColor = tint; for (const b of [.5, .22]) { g.shadowBlur = z * b * k; g.fillText(s, x, y); } g.shadowColor = 'transparent'; g.fillStyle = ink === INK ? tint : '#ffffff'; g.globalAlpha *= .9; g.fillText(s, x, y); }
  else if (mode === 'deep') { g.shadowColor = 'transparent'; const n = Math.max(3, Math.round(z * .07)); g.fillStyle = tint; for (let i = n; i > 0; i--) g.fillText(s, x + i, y + i); g.fillStyle = ink; g.fillText(s, x, y); }
  else { g.fillStyle = ink; g.fillText(s, x, y); }
  g.restore();
}
