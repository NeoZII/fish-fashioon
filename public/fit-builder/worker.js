// Makes the video off the page, so the page stays quick while it works. Pictures are loaded one fit at a time and let go after.
import {encode, codecFor, SIZE} from './render.js';
import {idsFor} from './scene.js';
import {typeOf} from './style.js';
let stop = false;
onmessage = async ({data: m}) => {
  if (m === 'stop') { stop = true; return; }
  const pics = new Map;
  try {
    if (typeof OffscreenCanvas === 'undefined' || !self.fonts) throw Error('old browser');
    const cfg = await codecFor(SIZE[m.st.ratio], m.fps, m.rate); if (!cfg) throw Error('no encoder');
    await Promise.all(m.fonts.map(async ([family, src, unicodeRange, weight, style]) => { const f = new FontFace(family, `url(${src})`, {weight, style, unicodeRange}); self.fonts.add(f); await f.load().catch(e => { if (family === 'Hanken Grotesk') throw e; }); }));
    const load = async id => { if (pics.has(id)) return; for (let n = 0; ; n++) try { const p = m.pieces[id], r = p.blob || await (await fetch(p.src)).blob(); pics.set(id, await createImageBitmap(r)); return; } catch (e) { if (n) throw e; await new Promise(q => setTimeout(q, 600)); } };
    const need = async n => { const use = new Set([n - 1, n].flatMap(q => q < -1 ? [] : idsFor(m.st, q))); for (const [id, b] of pics) if (!use.has(id)) { b.close(); pics.delete(id); } await Promise.all([...use].map(load)); };
    const sums = f => f.items.reduce((a, i) => a + (m.pieces[i.id]?.p || 0), 0), ctx = {st: m.st, shots: new Map, opts: {pieces: m.pieces, image: id => pics.get(id), photo: m.photo, sums, type: typeOf(m.st)}};
    const buffer = await encode({ctx, cfg, sound: m.sound, need, tell: p => postMessage({p}), stopped: () => stop});
    postMessage(buffer ? {buffer, fps: cfg.framerate} : {cancelled: true}, buffer ? [buffer] : []);
  } catch (e) { postMessage({error: String(e?.message || e)}); }
  for (const b of pics.values()) b.close(); m.photo?.im.close?.(); close();
};
