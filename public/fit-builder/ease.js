// How things move, for the opening and the slideshow.
import {clamp} from './fit.js';
export const c01 = t => clamp(t, 0, 1), mix = (a, b, p) => a + (b - a) * p;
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
export const POP = spring(.62), LAND = spring(.38), REST = spring(.12), GLIDE = bezier(.16, 1, .3, 1), LEAVE = bezier(.5, 0, .85, .3), BOTH = bezier(.65, 0, .35, 1), WHIP = bezier(.62, 0, .16, 1);
