// Talks to clean-worker.js, which takes the background off a photo. The worker is about 14 MB with everything it needs,
// so it is only fetched when somebody adds a photo, and it leaves again after a while to free the memory.
let w = null, n = 0, rest = 0; const waiting = new Map;
function fail(why) { for (const q of waiting.values()) q.no(Error(why)); waiting.clear(); w?.terminate(); w = null; }
function start() {
  clearTimeout(rest); rest = setTimeout(() => { if (!waiting.size) fail('rest'); }, 90000); if (w) return w;
  w = new Worker(new URL('clean-worker.js', document.baseURI), {type: 'module'});
  w.onmessage = ({data: m}) => { const q = waiting.get(m.n); if (!q) return; waiting.delete(m.n); clearTimeout(q.late); if (m.error) q.no(Error(m.error)); else q.ok(m); };
  w.onerror = e => { e.preventDefault?.(); fail(e.message || 'worker'); }; return w;
}
export function warm() { try { start().postMessage({warm: true}); } catch {} }
// c: a canvas. Gives {found, blob, w, h}, or an error when this browser can't do it.
export async function clean(c) {
  const im = await createImageBitmap(c), me = ++n;
  return new Promise((ok, no) => { try { const to = start(); waiting.set(me, {ok, no, late: setTimeout(() => fail('too slow'), 90000)}); to.postMessage({n: me, im}, [im]); } catch (e) { waiting.delete(me); no(e); } });
}
