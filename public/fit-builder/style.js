// One-tap styles: they change the look of every fit, the lettering, the animations and the effect together.
import {FACES, LETTERS} from './words.js';
import {EFFECTS} from './effects.js';
import {MOTION, TRANS, PATTERNS, SHADOWS} from './fit.js';
import {LOOKS, FX} from './opening.js';
export const IDLE = ['none', 'float', 'sway', 'breathe', 'jitter'], COUNT = ['plain', 'count', 'guess'];
export const TINTS = ['#ff5b45', '#ffd23d', '#4fc3e8', '#7ee081', '#ff7ac2', '#ffffff', '#0c1a1f'];
export const typeOf = st => ({face: st.face, mode: st.letters, tint: st.tint});
// colours: the backgrounds, one per fit in turn
export const STYLES = {
  clean: {colours: ['#ffffff'], face: 'clean', letters: 'plain', tint: '#ff5b45', trans: 'flow', motion: 'pop', open: 'pieces', end: 'cards', fx: 'words'},
  grunge: {colours: ['#d5d8d9', '#1b2a30'], pat: 'paper', sh: 'hard', face: 'gothic', letters: 'plain', tint: '#b3202a', trans: 'rip', motion: 'stamp', effect: 'film', idle: 'jitter', open: 'pieces', end: 'plain', fx: 'slam'},
  scrapbook: {colours: ['#efe7dc', '#f7f3ea', '#e9d3d0'], pat: 'grid', sh: 'sticker', face: 'marker', letters: 'plain', tint: '#ff5b45', trans: 'push', motion: 'flip', open: 'cards', end: 'pieces', fx: 'type'},
  y2k: {colours: ['#c9e4ff', '#ffd6ec', '#d9ffe3'], pat: 'stars', sh: 'glow', gc: '#ffffff', face: 'bubble', letters: 'deep', tint: '#ff7ac2', trans: 'circle', motion: 'burst', effect: 'sparkle', idle: 'float', open: 'pieces', end: 'cards', fx: 'bounce'},
  tape: {colours: ['#24324f', '#3b2747'], pat: 'none', sh: 'soft', face: 'pixel', letters: 'plain', tint: '#4fc3e8', trans: 'glitch', motion: 'glitch', effect: 'vhs', open: 'over', end: 'plain', fx: 'type'},
  street: {colours: ['#ffd23d', '#0c1a1f', '#ff5b45'], pat: 'fade', sh: 'hard', face: 'heavy', letters: 'box', tint: '#0c1a1f', trans: 'whip', motion: 'drop', effect: 'beat', open: 'wall', end: 'wall', fx: 'slam'},
  lookbook: {colours: ['#efe7dc', '#e3dccf', '#d8d2c8'], pat: 'none', sh: 'lifted', face: 'serif', letters: 'plain', tint: '#7a6248', trans: 'cover', motion: 'rise', idle: 'breathe', effect: 'grain', open: 'cards', end: 'plain', fx: 'words'},
  neon: {colours: ['#11081f', '#071a2b'], pat: 'grid', drift: true, sh: 'glow', gc: '#b04bff', face: 'heavy', letters: 'glow', tint: '#ff3dac', trans: 'zoom', motion: 'orbit', idle: 'float', effect: 'beat', open: 'pieces', end: 'pieces', fx: 'glitch'},
};
export function applyStyle(st, s) {
  st.fits.forEach((f, n) => { Object.assign(f.L, {bg: 'solid', c: s.colours[n % s.colours.length], pat: s.pat || 'none', sh: s.sh || 'soft', sa: s.sh === 'hard' ? 80 : s.sh === 'glow' ? 70 : 45, sd: s.sh === 'hard' ? 30 : 45, dir: s.sh === 'hard' ? 45 : 90, sc: '#0c1a1f', gc: s.gc || '#4fc3e8'}); delete f.m; delete f.tr; for (const i of f.items) delete i.m; });
  Object.assign(st, {face: s.face, letters: s.letters, tint: s.tint, trans: s.trans, motion: s.motion, fx: s.effect || 'none', idle: s.idle || 'none', drift: !!s.drift}); st.open.look = s.open; st.end.look = s.end; st.open.fx = st.end.fx = s.fx;
}
// Surprise: anything can meet anything, but text stays readable and the clothes keep their place.
export function surprise(st) {
  const one = a => a[Math.random() * a.length | 0], sets = [['#ffffff', '#e3ecee'], ['#ffd23d', '#ff7ac2'], ['#0c1a1f', '#24324f'], ['#c9e4ff', '#ffd6ec'], ['#efe7dc', '#b9c8d6'], ['#ff5b45', '#ffd23d'], ['#2f4a3c', '#d9ffe3'], ['#3b2747', '#ffd6ec']], colours = one(sets), dark = colours[0] < '#6';
  applyStyle(st, {colours, pat: one(PATTERNS), drift: Math.random() < .4, sh: one(SHADOWS.filter(s => s !== 'none')), gc: one(['#4fc3e8', '#ff7ac2', '#ffd23d', '#b04bff']), face: one(FACES), letters: one(LETTERS.filter(l => l !== 'glow' || dark)), tint: one(TINTS.filter(c => !colours.includes(c) && !['#ffffff', '#0c1a1f'].includes(c))), trans: one(TRANS.slice(1)), motion: one(MOTION.filter(m => m !== 'whip' && m !== 'cut')), effect: Math.random() < .35 ? 'none' : one(EFFECTS), idle: one(IDLE), open: one(LOOKS), end: one(LOOKS), fx: one(FX.filter(f => f !== 'still'))});
}
