// Loads the builder with a made-up catalogue of N pieces on a phone-sized screen and measures lazy loading and memory.
// Nothing on disk changes: pieces.json and the pictures are answered by the test, from the pieces that exist.
//   node scripts/fit/scale-check.mjs [N=4000]      (needs Playwright with Chromium)
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const {chromium, devices} = createRequire(import.meta.url)('playwright');
const PUBLIC = join(fileURLToPath(new URL('../..', import.meta.url)), 'public'), N = Number(process.argv[2] || 4000);
const real = JSON.parse(readFileSync(join(PUBLIC, 'fit-builder/pieces.json'), 'utf8'));
const made = Array.from({length: N}, (_, n) => ({...real[n % real.length], id: String(n + 1)}));
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2'};

const browser = await chromium.launch({args: ['--js-flags=--expose-gc']});
const page = await (await browser.newContext({...devices['iPhone 13'], serviceWorkers: 'block'})).newPage();
const got = {p: 0, t: 0}, errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.route('**/*', route => {
  const path = new URL(route.request().url()).pathname, pic = /\/fit-builder\/([pt])\/(\d+)\.webp$/.exec(path);
  if (path.startsWith('/api/')) return route.fulfill({status: 503});
  if (pic) got[pic[1]]++;
  if (path === '/fit-builder/pieces.json') return route.fulfill({json: made});
  const file = join(PUBLIC, pic ? `fit-builder/${pic[1]}/${real[(pic[2] - 1) % real.length].id}.webp` : path);
  try { return route.fulfill({body: readFileSync(file), contentType: TYPES[extname(file)] || 'application/octet-stream'}); } catch { return route.fulfill({status: 404}); }
});
// Keeps a weak list of the pictures the page makes, to count how many full-size ones are still held after a clean-up.
await page.addInitScript(() => { const Real = Image; window.made = []; window.Image = function (...a) { const m = new Real(...a); window.made.push(new WeakRef(m)); return m; }; });

const cdp = await page.context().newCDPSession(page);
const measure = async label => {
  await page.waitForTimeout(1200);
  for (let n = 0; n < 3; n++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(100); }
  const m = await page.evaluate(() => {
    const held = window.made.map(r => r.deref()).filter(m => m && m.src.includes('/p/'));
    return {nodes: document.getElementsByTagName('*').length, tiles: document.querySelectorAll('#tray .it').length, held: held.length, MB: Math.round(held.reduce((a, m) => a + m.naturalWidth * m.naturalHeight * 4, 0) / 1e6)};
  });
  const {usedSize} = await cdp.send('Runtime.getHeapUsage');
  console.log(`${label.padEnd(24)} tiles=${m.tiles} dom=${m.nodes} heap=${Math.round(usedSize / 1e6)}MB fullPictures=${m.held} (${m.MB}MB decoded) fetched t=${got.t} p=${got.p}`);
};
const timed = async (label, fn) => { const ms = await page.evaluate(fn); console.log(`${label.padEnd(24)} ${Math.round(ms)}ms`); };

const start = Date.now();
await page.goto('http://fit.test/fit-builder/index.html');
await page.waitForSelector('#tray .it img');
console.log(`${'ready'.padEnd(24)} ${Date.now() - start}ms, ${N} pieces`);
await page.evaluate(() => document.querySelector('#ideas')?.close());
await measure('start');
await page.click('#t-top');
await timed('see all (tops)', () => { const t = performance.now(); (document.querySelector('#every') || document.querySelector('[data-every]')).click(); document.querySelector('#tray').getBoundingClientRect(); return performance.now() - t; });
await measure('see all');
await page.evaluate(async () => { const T = document.querySelector('#tray'); for (let n = 0; n < 60; n++) { T.scrollBy(2000, 2000); await new Promise(r => setTimeout(r, 50)); } });
await measure('after scrolling');
await timed('type in search', () => { const q = document.querySelector('#q'), t = performance.now(); q.value = 'a'; q.dispatchEvent(new Event('input', {bubbles: true})); document.querySelector('#tray').getBoundingClientRect(); return performance.now() - t; });
await page.evaluate(() => { const q = document.querySelector('#q'); q.value = ''; q.dispatchEvent(new Event('input', {bubbles: true})); });
// Try on many pieces one after another, as somebody browsing would
await page.evaluate(async () => {
  const wait = () => new Promise(r => setTimeout(r, 40));
  (document.querySelector('#every') || document.querySelector('[data-every]'))?.click();
  for (let n = 0; n < 200; n++) {
    let all = document.querySelectorAll('#tray .it');
    if (n >= all.length) { document.querySelector('#tray').scrollBy(5000, 5000); await wait(); all = document.querySelectorAll('#tray .it'); }
    all[n]?.click(); await wait();
  }
});
await measure('tried on 200');
console.log('page errors:', errors.length ? errors.slice(0, 5) : 'none');
await browser.close();
