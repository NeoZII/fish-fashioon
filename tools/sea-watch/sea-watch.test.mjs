/** node --test tools/sea-watch/sea-watch.test.mjs   No internet: every request is answered by a stand-in. */
import { afterEach, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { get, retryAfterMs } from './lib/net.mjs'
import * as cat from './lib/catalogue.mjs'
import { imageVerdict, pace, pickDue } from './lib/checks.mjs'
import { buildDigest, buildPost, compare, sendDiscord, toCsv, webhookUrl } from './lib/report.mjs'
import { readState, rememberItems } from './lib/state.mjs'
import { checkDrop, main, weekOf } from './sea-watch.mjs'

Object.assign(pace, { recheckMs: 1, weidianMs: 0, imageMs: 0, trendingMs: 0 })

const HOOK = 'https://discord.com/api/webhooks/1/secret'
const realFetch = globalThis.fetch
let dir
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'sea-watch-')) })
afterEach(async () => { globalThis.fetch = realFetch; await rm(dir, { recursive: true, force: true }) })

const answer = (body, status = 200, headers = {}) => new Response(body, { status, headers })
const weidianPage = (sellable, low, ...sku) => {
  const data = { result: { default_model: { item_info: { itemSellable: sellable, itemLowPrice: low * 100 }, sku_properties: { sku: sku.map((price) => ({ price })) } } } }
  return `<script id="__rocker-render-inject__" data-obj="${JSON.stringify(data).replace(/&/g, '&amp;').replace(/"/g, '&#34;')}"></script>`
}
const link = (id) => `https://item2.kakobuy.com/item/details?url=${encodeURIComponent(`https://weidian.com/item.html?itemID=${id}`)}&affcode=dqh2u`
const item = (n, more = {}) => ({
  id: String(n), key: `key${n}`, title: `Item ${n}`, link: link(1000 + n), image: `https://img.example/${n}.jpg`, category: 'PANTS',
  price: '￥400 ≈ $ 60.00', date_added: new Date().toISOString(), ...more,
})

/** A small world: the site, Weidian, a photo host and Discord. */
function world(over = {}) {
  const w = { items: [1, 2, 3].map((n) => item(n)), trending: { enabled: true, items: [] }, weidian: {}, photos: {}, down: false, hiccups: 0, posts: [], csv: [], asked: [], hook: 200, ...over }
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(url)
    if (u.hostname === 'discord.com') {
      if (w.hook !== 200) return answer('no', w.hook)
      w.posts.push(JSON.parse(init.body.get('payload_json')).embeds[0])
      w.csv.push(await init.body.get('files[0]').text())
      return answer('{}')
    }
    if (u.hostname === 'weidian.com') {
      const id = u.searchParams.get('itemID')
      w.asked.push(id)
      const page = w.weidian[id] ?? weidianPage(true, 400, 400)
      return answer(page)
    }
    if (u.hostname === 'img.example') return w.photos[u.pathname] ? answer('', w.photos[u.pathname]) : answer('x', 206, { 'content-type': 'image/jpeg' })
    if (w.down) return answer('', 404)
    if (u.pathname === '/api/catalogue') return answer(JSON.stringify(w.items))
    if (u.pathname === '/api/trending') return answer(JSON.stringify(w.hiccups-- > 0 ? { enabled: false, items: [] } : w.trending))
    return answer('<html></html>')
  }
  const file = join(dir, 'state.json')
  w.run = (args = '--auto', now = new Date('2026-12-24T10:00:00Z')) => {
    w.posts.length = w.csv.length = w.asked.length = 0
    return main(args.split(' '), { SITES: 'https://main.example,https://backup.example', STATE_FILE: file, SEA_WATCH_WEBHOOK: HOOK, SHEET_ID: 'SHEET' }, now)
  }
  w.state = async () => JSON.parse(await readFile(file, 'utf8'))
  w.save = (s) => writeFile(file, typeof s === 'string' ? s : JSON.stringify(s))
  return w
}

// --------------------------------------------------------------------- pieces

test('get: retries 5xx and a broken body, reports the reason, never repeats a POST that timed out', async () => {
  let n = 0
  globalThis.fetch = async () => (++n === 1 ? answer('', 503) : n === 2 ? answer('{"a":') : answer('{"a":1}'))
  assert.deepEqual((await get('https://x.example', { read: 'json', wait: 1 })).body, { a: 1 })
  assert.equal(n, 3)
  globalThis.fetch = async () => { throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } }) }
  await assert.rejects(get('https://x.example', { wait: 1 }), /^Error: ENOTFOUND$/)
  n = 0
  globalThis.fetch = async () => { n++; throw new DOMException('t', 'TimeoutError') }
  await assert.rejects(get('https://x.example', { method: 'POST', wait: 1 }), /no answer in time/)
  assert.equal(n, 1)
})

test('retryAfterMs: seconds, dates and nonsense', () => {
  assert.equal(retryAfterMs('0.5'), 500)
  assert.equal(retryAfterMs(new Date(5000).toUTCString(), 1000), 4000)
  assert.equal(retryAfterMs(null), 0)
  assert.equal(retryAfterMs('soon'), 0)
})

test('catalogue: odd rows, links, prices', () => {
  assert.deepEqual(cat.normalise({}), [])
  const [p] = cat.normalise([null, { title: 'no key' }, { key: 'k', id: 4, price: 12 }])
  assert.deepEqual([p.id, p.price, p.title, p.link], ['4', '12', '', ''])
  assert.doesNotThrow(() => cat.checkRows([p], []))
  assert.equal(cat.weidianId(link(77)), '77')
  assert.equal(cat.weidianId('https://weidian.com/item.html?itemID=7%26x=1'), '')
  assert.equal(cat.weidianId('https://notweidian.com/item.html?itemID=7'), '')
  assert.deepEqual(cat.sheetPrice('$108.88 ,￥675,03'), { cny: 675.03, usd: 108.88 })
  assert.equal(cat.sheetPrice('￥1,339 ≈ $ 199.66').cny, 1339)
  assert.equal(cat.priceText(399, 6.7066), '￥399 ≈ $ 59.49')
  assert.equal(cat.sheetRate([item(1, { price: '￥670 ≈ $ 100' }), item(2, { price: '￥1 ≈ $ 900' })]), 6.7)
})

test('weidian page: price range, paused options, unreadable pages', () => {
  assert.deepEqual(cat.parseWeidian(weidianPage(true, 240, '240.00', '300')), { sellable: true, low: 240, high: 300 })
  assert.deepEqual(cat.parseWeidian(weidianPage(true, 146, 146, 9999)), { sellable: true, low: 146, high: 146 })
  assert.equal(cat.parseWeidian('<html>'), null)
  const range = { low: 240, high: 300 }
  assert.equal(cat.priceDifference(150, range), 'Sheet ￥150, Weidian ￥240 to ￥300 (+60%)')
  assert.equal(cat.priceDifference(303, range), '')
  assert.match(cat.priceDifference(350, range), /-14%/)
  assert.match(cat.priceDifference(199, { low: 99999, high: 99999 }), /Placeholder/)
})

test('pickDue: urgent ones, then a seventh, the longest unseen first', () => {
  const ages = Array.from({ length: 14 }, (_, i) => i)
  const how = { urgent: (x) => x === 13, lastLook: (x) => x }
  assert.deepEqual(pickDue(ages, how), [13, 0, 1])
  assert.deepEqual(pickDue(ages, { ...how, only: true }), [13])
  assert.equal(pickDue(ages, { ...how, all: true }).length, 14)
})

test('photos: only a host that says so twice makes one dead', async () => {
  const says = { '/ok': [206, 'image/png'], '/html': [200, 'text/html'], '/gone': [404], '/blocked': [403] }
  globalThis.fetch = async (url) => { const [status, type] = says[new URL(url).pathname]; return answer('x', status, type ? { 'content-type': type } : {}) }
  const verdicts = await Promise.all(['/ok', '/html', '/gone', '/blocked'].map((p) => imageVerdict(`https://h.example${p}`)))
  assert.deepEqual(verdicts, ['ok', 'dead', 'dead', 'unsure'])
  assert.equal(await imageVerdict('file:///etc/passwd'), 'unsure')
})

test('compare: unseen stays known, a renamed row is the same problem, moved prices are news', () => {
  const P = (id, more = {}) => ({ id, level: 'warn', text: id, ...more })
  const known = Object.fromEntries([
    P('image:a', { slug: 'a', row: 2 }), P('image:b', { slug: 'b', row: 3 }), P('sale:old', { slug: 'old', row: 4, since: 'then' }),
    P('sale:gone', { slug: 'gone', row: 9 }), P('price:a', { slug: 'a' }), P('lost:q'), P('diff:a', { slug: 'a', mark: 100 }), P('diff:b', { slug: 'b', mark: 100 }),
  ].map((p) => [p.id, p]))
  const now = [P('sale:new', { slug: 'new', row: 4 }), P('sale:c', { slug: 'c', row: 9 }), P('diff:a', { slug: 'a', mark: 105 }), P('diff:b', { slug: 'b', mark: 120 })]
  const r = compare(known, now, { looked: new Set(['price', 'lost']), settled: new Set(['image:b']), keys: new Set(['a', 'b', 'c', 'new']), added: new Set(['new']) })
  assert.deepEqual(r.fixed.map((p) => p.id), ['image:b', 'price:a', 'sale:gone'])
  assert.deepEqual(r.fresh.map((p) => p.id), ['sale:c', 'diff:b'])
  assert.deepEqual(Object.keys(r.next).sort(), ['diff:a', 'diff:b', 'image:a', 'sale:c', 'sale:new'])
  assert.equal(r.next['sale:new'].since, 'then')
  assert.equal(r.next['diff:a'].mark, 100)
  assert.equal(r.next['diff:b'].mark, 120)
})

test('checkDrop: distrusts a sudden drop for a day, then accepts it', () => {
  const now = Date.parse('2026-12-24T10:00:00Z')
  const found = []
  assert.equal(checkDrop(100, { count: 4000, problems: {} }, found, now), true)
  assert.equal(found[0].id, 'count')
  assert.equal(checkDrop(100, { count: 4000, problems: { count: { since: '2026-12-23T09:00:00Z' } } }, [], now), false)
  assert.equal(checkDrop(3950, { count: 4000, problems: {} }, [], now), false)
})

test('posts: Discord limits, no pings, no links or markdown from titles, no formulas in the file', () => {
  const many = Array.from({ length: 300 }, (_, i) => ({ id: `diff:${i}`, level: 'warn', text: `@everyone [x](https://evil.example) ${'t'.repeat(200)}`, row: i + 2, taps: i }))
  for (const post of [buildPost({ fresh: many, fixed: many, open: 300, count: 9, sheetId: 'S' }), buildDigest({ open: many, count: 9, before: 310, sheetId: 'S' })]) {
    assert.ok(post.embeds[0].description.length <= 4096)
    assert.doesNotMatch(post.embeds[0].description, /@|\]\(https:\/\/evil|\/\/evil/)
    assert.deepEqual(post.allowed_mentions, { parse: [] })
  }
  assert.match(buildDigest({ open: many, before: 310 }).embeds[0].description, /300 open, 10 fewer than last week/)
  assert.match(toCsv([{ id: 'x', text: '=HYPERLINK("a")' }]), /"'=HYPERLINK\(""a""\)"/)
})

test('webhook: only Discord, and the address never ends up in an error', async () => {
  assert.equal(webhookUrl(` ${HOOK}?thread_id=5 `), `${HOOK}?thread_id=5&wait=true`)
  for (const bad of ['nonsense secret', 'https://discord.com.evil.example/api/webhooks/secret', 'http://discord.com/api/secret']) {
    assert.throws(() => webhookUrl(bad), (e) => !/secret/.test(e.message))
  }
  let n = 0
  globalThis.fetch = async () => (++n === 1 ? answer('', 429, { 'retry-after': '0.01' }) : answer('gone', 404))
  await assert.rejects(sendDiscord(HOOK, {}, 'x'), (e) => /404/.test(e.message) && !/secret/.test(e.message))
  assert.equal(n, 2)
})

test('state: missing, broken and wrongly shaped files count as empty; items gone two weeks are forgotten', async () => {
  const file = join(dir, 's.json')
  for (const body of [undefined, '{"count":', 'null', '[]', '{"problems":[],"items":3}']) {
    if (body) await writeFile(file, body)
    const s = await readState(file)
    assert.deepEqual([s.problems, s.items], [{}, {}])
  }
  const next = rememberItems({ key1: ['Old', 'weidian:1', 5, 6, 90], left: ['L', 'x', 0, 0, 90], long: ['F', 'x', 0, 0, 80] }, [item(1)], 100)
  assert.deepEqual(next, { key1: ['Item 1', 'weidian:1001', 5, 6, 100], left: ['L', 'x', 0, 0, 90] })
  assert.equal(weekOf(new Date('2026-12-27T23:00:00Z')), '2026-12-21')
  assert.equal(weekOf(new Date('2026-12-28T00:00:00Z')), '2026-12-28')
})

// ----------------------------------------------------------------- whole runs

test('run: first of the day is full, later ones only look at new and broken items', async () => {
  const w = world({ weidian: { 1002: weidianPage(false, 400) }, trending: { enabled: true, items: [{ key: 'key2', n: 9 }, { key: 'key3', n: 2 }] } })
  await w.run()
  assert.equal((await w.state()).fullDay, '2026-12-24')
  assert.deepEqual(w.asked.toSorted(), ['1001', '1002', '1003'])
  assert.match(w.posts[0].description, /Not for sale on Weidian \(9 taps this week\): Item 2 · \[row 3\]/)
  w.items.push(item(4, { price: '￥200 ≈ $ 30.00' }))
  await w.run()
  assert.deepEqual(w.asked.toSorted(), ['1002', '1004'])
  assert.equal(w.posts.length, 1)
  assert.match(w.posts[0].description, /Sheet ￥200, Weidian ￥400 \(\+100%\): Item 4/)
  assert.match(w.csv[0], /"5","Sheet ￥200[^\n]*"","￥400 ≈ \$ 60.00","https:\/\/weidian.com\/item.html\?itemID=1004","https:\/\/main.example\/item\/item-key4"/)
})

test('run: a corrected price is confirmed on the next quick run, without asking Weidian', async () => {
  const w = world({ weidian: { 1001: weidianPage(true, 500) } })
  await w.run('--all')
  assert.ok((await w.state()).problems['diff:key1'])
  w.items[0].price = '￥500 ≈ $ 75.00'
  await w.run()
  assert.equal(w.asked.length, 0)
  assert.equal(w.posts[0].title, '🟢 Fixed')
  assert.ok(!(await w.state()).problems['diff:key1'])
})

test('run: a renamed popular item is named, and its known problems are not announced twice', async () => {
  const w = world({ weidian: { 1001: weidianPage(false, 400) }, trending: { enabled: true, items: [{ key: 'key1', n: 41 }] } })
  await w.run('--all')
  w.items[0] = item(1, { key: 'other', title: 'Better name' })
  await w.run()
  assert.equal(w.posts.length, 1)
  assert.match(w.posts[0].description, /\*\*New \(1\)\*\*\n• Title or link changed.*\(41 taps this week\): Item 1 is now Better name/)
  assert.doesNotMatch(w.posts[0].description, /Fixed/)
  w.trending.items = []
  await w.run()
  assert.equal(w.posts.length, 0)
})

test('run: an outage is told once, keeps what was known, and ends', async () => {
  const w = world({ weidian: { 1001: weidianPage(false, 400) } })
  await w.run('--all')
  w.down = true
  await w.run()
  assert.equal(w.posts[0].title, '🔴 Something is down')
  await w.run()
  assert.equal(w.posts.length, 0)
  assert.ok((await w.state()).problems['sale:key1'])
  w.down = false
  await w.run()
  assert.equal(w.posts[0].title, '🟢 Fixed')
})

test('run: a half-loaded catalogue raises one alert and no false "fixed"', async () => {
  const w = world({ items: Array.from({ length: 60 }, (_, i) => item(i + 1, i === 59 ? { category: '' } : {})) })
  await w.run('--quick')
  const full = w.items
  w.items = full.slice(0, 20)
  await w.run('--quick')
  assert.equal(w.posts.length, 1)
  assert.match(w.posts[0].description, /fell from 60 to 20/)
  assert.doesNotMatch(w.posts[0].description, /Fixed/)
  assert.ok((await w.state()).problems['category:key60'])
  w.items = full
  await w.run('--quick')
  assert.equal((await w.state()).count, 60)
  assert.equal(w.posts[0].title, '🟢 Fixed')
})

test('run: says so when Weidian can\'t be read, and stops asking', async () => {
  const w = world({ items: Array.from({ length: 80 }, (_, i) => item(i + 1)), weidian: Object.fromEntries(Array.from({ length: 80 }, (_, i) => [1001 + i, 'please sign in'])) })
  await w.run()
  assert.equal(w.asked.length, 8)
  assert.match(w.posts[0].description, /Weidian pages can't be read/)
})

test('run: Trending off for a moment is not news, off for good is', async () => {
  const w = world({ hiccups: 3 })
  await w.run()
  assert.equal(w.posts.length, 0)
  w.hiccups = 99
  await w.run()
  assert.match(w.posts[0].description, /Trending gives no answer/)
})

test('run: if Discord refuses, nothing is saved and the next run tells it again', async () => {
  const w = world({ items: [item(1, { category: '' })], hook: 404 })
  await assert.rejects(w.run(), /Discord answered 404/)
  assert.ok(!(await w.state()).problems['category:key1'])
  w.hook = 200
  await w.run()
  assert.match(w.posts[0].description, /No category: Item 1/)
})

test('run: weekly summary once, from the second week on', async () => {
  const w = world({ weidian: { 1001: weidianPage(false, 400) }, trending: { enabled: true, items: [{ key: 'key1', n: 7 }] } })
  await w.run()
  assert.ok(!w.posts.some((p) => /summary/.test(p.title)))
  await w.run('--auto', new Date('2026-12-29T08:00:00Z'))
  assert.equal(w.posts.length, 1)
  assert.match(w.posts[0].description, /1 open, same as last week[^]*Fix these first[^]*7 taps/)
  await w.run('--auto', new Date('2026-12-30T08:00:00Z'))
  assert.equal(w.posts.length, 0)
})

test('run: takes over the memory of version 1 without announcing it again', async () => {
  const w = world({ weidian: { 1001: weidianPage(false, 400) } })
  await w.save({ count: 3, problems: { 'sale:key1': { id: 'sale:key1', text: 'Not for sale', slug: 'key1', row: 2, level: 'warn', since: '2026-12-23' } } })
  await w.run('--all')
  assert.equal(w.posts.length, 0)
  assert.equal((await w.state()).problems['sale:key1'].since, '2026-12-23')
})

test('run: a dry run sends and saves nothing; unknown options stop it', async () => {
  const w = world({ items: [item(1, { category: '' })] })
  await w.run('--dry-run')
  assert.equal(w.posts.length, 0)
  await assert.rejects(w.state(), /ENOENT/)
  await assert.rejects(w.run('--al'), /Unknown option --al/)
})
