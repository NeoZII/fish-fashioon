// Links to fits: whatever somebody builds must come back the same, and a broken link must never break the page.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ARR, chance, GROUND, INK, layout, LOOK, newFit, pack, packAll, SHADOWS, unpack, unpackAll } from '../public/fit-builder/fit.js'

const P = Object.fromEntries(JSON.parse(readFileSync(new URL('../public/fit-builder/pieces.json', import.meta.url), 'utf8')).map((p) => [p.id, p]))
const ids = Object.keys(P)

let turn = 0
const int = (n) => Math.floor(chance(5, turn++) * n) // the same "random" fits on every run
const one = (list) => list[int(list.length)]

function randomFit() {
  const f = newFit({ name: one(['Low tide', 'Żółć ночь', '😀😀😀', 'a'.repeat(28), '']), arr: one(ARR), seed: int(256) })
  f.L = { ...LOOK, sh: one(SHADOWS), sa: 5 + int(96), sd: int(101), dir: 5 * int(73), bg: one(['solid', 'grad', 'none']), c: one(['#12ab9f', ...GROUND]), sc: one(['#ff0000', INK]), name: !!int(2), total: !!int(2), tags: !!int(2), mark: !!int(2) }
  f.items = [...new Set(Array.from({ length: 1 + int(12) }, () => one(ids)))].map((id) => ({ id, a: 0, f: !!int(2) }))
  layout(f, P)
  for (const i of f.items) if (int(2)) Object.assign(i, { moved: true, x: int(800), y: int(1000), w: 60 + int(900), a: int(360) - 180, z: int(8) + chance(9, turn++) })
  return layout(f, P)
}
const inOrder = (f) => [...f.items].sort((a, b) => a.z - b.z)
const turned = (a, b) => Math.abs(((a - b + 540) % 360) - 180)

test('a fit comes back the same from its link', () => {
  for (let n = 0; n < 1500; n++) {
    const f = randomFit()
    const back = unpack(pack(f, '9:16', P), P)
    assert.equal(back.ratio, '9:16')
    assert.equal(back.f.name, f.name)
    assert.deepEqual({ ...back.f.L, gc: 0 }, { ...f.L, gc: 0 })
    const [a, b] = [inOrder(f), inOrder(back.f)]
    assert.deepEqual(b.map((i) => i.id), a.map((i) => i.id))
    a.forEach((i, k) => {
      assert.ok(Math.abs(i.x - b[k].x) < 1 && Math.abs(i.y - b[k].y) < 1 && Math.abs(i.w - b[k].w) < 1 && turned(i.a, b[k].a) < 0.5)
      assert.equal(!!b[k].f, !!i.f)
    })
  }
})

test('a normal fit has a short link', () => {
  const f = layout(newFit({ name: 'Low tide', items: ['885', '498', '240', '1321', '1137', '1267'].map((id) => ({ id, a: 0 })) }), P)
  assert.ok(pack(f, '4:5', P).length <= 40)
})

test('a piece that left the catalogue is skipped', () => {
  const f = layout(newFit({ items: ['885', '498', '240'].map((id) => ({ id, a: 0 })) }), P)
  const code = pack(f, '4:5', P)
  const less = { ...P }
  delete less['498']
  const back = unpack(code, less)
  assert.equal(back.gone, 1)
  assert.deepEqual(back.f.items.map((i) => i.id).sort(), ['240', '885'])
})

test('broken links are refused, never crash', () => {
  const code = pack(randomFit(), '1:1', P)
  for (let n = 0; n < code.length; n++) assert.doesNotThrow(() => unpackAll(code.slice(0, n), P))
  for (const bad of ['', 'garbage', '../../etc', '%00', 'a'.repeat(5000), '~~~~~~~~~', undefined]) assert.equal(unpackAll(bad, P), null)
})

test('a slideshow keeps its fits, motion and speed', () => {
  const st = { fits: [randomFit(), randomFit(), randomFit()], motion: 'spin', trans: 'circle', pace: 1.2, ratio: '9:16' }
  const back = unpackAll(packAll(st, P), P)
  assert.equal(back.fits.length, 3)
  assert.equal(back.motion, 'spin')
  assert.equal(back.trans, 'circle')
  assert.equal(back.pace, 1.2)
})

test('a link from before the changes between fits still opens', () => {
  const st = { fits: [randomFit(), randomFit()], motion: 'pop', trans: 'flow', pace: 1.6, ratio: '4:5' }
  const old = packAll(st, P).replace(/~0g~0$/, '~5g') // whip pan was the sixth motion
  const back = unpackAll(old, P)
  assert.deepEqual([back.fits.length, back.motion, back.trans, back.pace], [2, 'cut', 'whip', 1.6])
})
