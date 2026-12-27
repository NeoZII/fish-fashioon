// What is kept in this browser, on this device: your posts, your own photos and your sounds. Nothing is sent anywhere.
let db = null;
const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('fit-builder', 1); r.onupgradeneeded = () => { for (const n of ['posts', 'own', 'sounds']) r.result.createObjectStore(n, {keyPath: 'id'}); }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error || Error('blocked')); });
const run = async (name, how, fn) => { const d = await open(); return new Promise((ok, no) => { const x = d.transaction(name, how), q = fn(x.objectStore(name)); x.oncomplete = () => ok(q?.result); x.onerror = x.onabort = () => no(x.error || Error('store')); }); };
// Some browsers have no storage in private windows. Then everything works, only nothing is kept.
const safe = (p, or) => p.catch(e => { console.info('Store:', e?.message); return or; });
export const all = name => safe(run(name, 'readonly', s => s.getAll()), []);
export const get = (name, id) => safe(run(name, 'readonly', s => s.get(id)), null);
export const put = (name, v) => safe(run(name, 'readwrite', s => s.put(v)).then(() => true), false);
export const drop = (name, id) => safe(run(name, 'readwrite', s => s.delete(id)).then(() => true), false);
export const stay = () => { try { navigator.storage?.persist?.(); } catch {} };
