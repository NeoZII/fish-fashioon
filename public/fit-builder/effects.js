// Effects over the whole picture, like an old camera. The clock of the video drives them, so every export is the same.
import {canvas} from './draw.js';
import {chance, clamp} from './fit.js';
export const EFFECTS = ['none', 'grain', 'vhs', 'film', 'bw', 'leak', 'sparkle', 'shake', 'beat', 'party'];
let noise = null; const kept = new Map; // two work canvases, used again for every frame
const spare = (n, w, h) => { let c = kept.get(n); if (!c) kept.set(n, c = canvas(w, h)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else c.getContext('2d').clearRect(0, 0, w, h); return c; };
const grain = () => { if (noise) return noise; noise = canvas(256, 256); const g = noise.getContext('2d'), I = g.createImageData(256, 256); for (let i = 0; i < I.data.length; i += 4) { const v = chance(7, i) * 255; I.data[i] = I.data[i + 1] = I.data[i + 2] = v; I.data[i + 3] = 255; } g.putImageData(I, 0, 0); return noise; };
// Moves the camera itself. Called before anything is drawn; the caller restores g.
export function camera(g, t, W, H, st) {
  let s = 1, x = 0, y = 0, a = 0; const beat = clamp(st.pace / Math.max(1, Math.round(st.pace / .5)), .25, 1); // about twice a second, and always in step with the fits
  if (st.fx === 'shake') { s = 1.045; x = (Math.sin(t * 7.1) + Math.sin(t * 11.7) * .6) * W * .006; y = (Math.sin(t * 8.3 + 2) + Math.sin(t * 13.1) * .5) * W * .006; a = Math.sin(t * 5.3) * .006; }
  if (st.fx === 'beat' || st.fx === 'party') s = 1 + .035 * Math.exp(-(t % beat) * 9);
  if (s === 1 && !a) return; g.translate(W / 2 + x, H / 2 + y); g.rotate(a); g.scale(s, s); g.translate(-W / 2, -H / 2);
}
export function effect(g, t, W, H, st) { // W and H in canvas pixels
  const fx = st.fx, step = Math.floor(t * 12 + 1e-6), r = n => chance(step % 97 + 2, n), fill = (c, al, op) => { g.globalAlpha = al; g.globalCompositeOperation = op; g.fillStyle = c; g.fillRect(0, 0, W, H); };
  if (!fx || fx === 'none' || fx === 'shake' || fx === 'beat') return; g.save(); g.shadowColor = 'transparent';
  const speck = al => { g.globalAlpha = al; g.globalCompositeOperation = 'overlay'; const u = 256 * Math.max(.5, W / 1080) * 1.4, dx = r(1) * u, dy = r(2) * u; for (let y = -dy; y < H; y += u) for (let x = -dx; x < W; x += u) g.drawImage(grain(), x, y, u, u); };
  const edge = al => { g.globalAlpha = al; g.globalCompositeOperation = 'multiply'; const q = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.hypot(W, H) * .56); q.addColorStop(0, '#ffffff'); q.addColorStop(1, '#5b4636'); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  if (fx === 'grain') speck(.34);
  if (fx === 'bw') { fill('#808080', 1, 'saturation'); speck(.2); }
  if (fx === 'film') { fill('#e8b979', .42, 'color'); speck(.3); edge(.7); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#2b1d12'; for (let i = 0; i < 9; i++) { g.globalAlpha = .35; g.beginPath(); g.ellipse(r(10 + i) * W, r(30 + i) * H, W * .0022 * (1 + r(50 + i) * 2), W * .0018, 0, 0, 7); g.fill(); } if (r(3) > .5) { g.globalAlpha = .16; g.fillRect(r(4) * W, 0, Math.max(1, W * .0016), H); } }
  if (fx === 'vhs') {
    const c = spare('a', W, H), z = c.getContext('2d'); z.drawImage(g.canvas, 0, 0); // the colours slip sideways
    const o = W * .005; for (const [col, dx] of [['#ff0000', -o], ['#00ffff', o]]) { const q = spare('b', W, H), y = q.getContext('2d'); y.globalCompositeOperation = 'source-over'; y.drawImage(c, 0, 0); y.globalCompositeOperation = 'multiply'; y.fillStyle = col; y.fillRect(0, 0, W, H); g.globalCompositeOperation = dx < 0 ? 'copy' : 'lighter'; g.globalAlpha = 1; g.drawImage(q, dx, 0);}
    g.globalCompositeOperation = 'source-over'; const h = H * .035, y0 = (t * .23 % 1.2 - .1) * H; g.drawImage(c, 0, y0, W, h, W * .018, y0, W, h); g.globalAlpha = .13; g.fillStyle = '#ffffff'; g.fillRect(0, y0, W, h);
    g.globalAlpha = .1; g.fillStyle = '#0c1a1f'; const l = Math.max(2, Math.round(H / 420)); for (let y = 0; y < H; y += l * 2) g.fillRect(0, y, W, l); speck(.2);
  }
  if (fx === 'leak') { g.globalCompositeOperation = 'source-over'; for (const [c, sp, ph, y] of [['255,122,48', .7, 0, .25], ['255,64,110', .5, 2, .8]]) { const x = (.5 + .75 * Math.sin(t * sp + ph)) * W, R = Math.max(W, H) * .55, q = g.createRadialGradient(x, y * H, 0, x, y * H, R); g.globalAlpha = .5; q.addColorStop(0, `rgba(${c},.75)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, W, H); } speck(.16); }
  if (fx === 'sparkle') { g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 16; i++) { const p = (t * .8 + chance(4, i)) % 1, turn = Math.floor(t * .8 + chance(4, i)), s = Math.sin(p * Math.PI) * W * (.014 + .026 * chance(6, i)), x = chance(8 + turn, i) * W, y = chance(9 + turn, i + 40) * H * .9; if (s < .5 || (Math.abs(x / W - .5) < .34 && Math.abs(y / H - .4) < .2)) continue; g.fillStyle = '#ffffff'; g.strokeStyle = st.tint || '#ff5b45'; g.lineWidth = Math.max(1, W * .003); g.lineJoin = 'round'; g.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, d = q % 2 ? s * .28 : s; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.stroke(); g.fill(); } }
  if (fx === 'party') { const hues = ['#ff3d81', '#4fc3e8', '#ffd23d', '#7ee081']; fill(hues[Math.floor(t * 2 + 1e-6) % 4], .26, 'multiply'); } // two calm colour changes a second, never a strobe
  g.restore();
}
