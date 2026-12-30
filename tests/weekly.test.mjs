// The weekly selection: new pieces every Monday, never the same one two weeks in a row, and every piece gets its turn.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { SLOTS } from '../public/fit-builder/fit.js'
import { week, weekly } from '../public/fit-builder/week.js'

const pieces = JSON.parse(readFileSync(new URL('../public/fit-builder/pieces.json', import.meta.url), 'utf8'))
const sections = SLOTS.map((s) => pieces.filter((p) => p.s === s)).filter((list) => list.length)
const from = week(Date.UTC(2026, 11, 28))

test('the week changes on Monday', () => {
  assert.equal(week(Date.UTC(2026, 11, 27, 23, 59)), from - 1)
  assert.equal(week(Date.UTC(2027, 0, 3, 23, 59)), from)
  assert.equal(week(Date.UTC(2027, 0, 4)), from + 1)
})

test('a big section shows other pieces each week, and every piece within half a year', () => {
  const huge = [1030, 1041, 1500, 3000].map((n) => Array.from({ length: n }, (_, i) => ({ id: String(i + 1) })))
  for (const list of [...sections, ...huge]) {
    const seen = new Set()
    for (let w = from; w < from + 26; w++) {
      const now = weekly(list, w).map((p) => p.id)
      assert.equal(new Set(now).size, now.length)
      if (list.length > 24) {
        const next = weekly(list, w + 1).map((p) => p.id)
        assert.ok(now.length >= 12 && now.length <= Math.max(40, list.length / 25), `${now.length} pieces`)
        assert.deepEqual(next.filter((id) => now.includes(id)), [])
      }
      now.forEach((id) => seen.add(id))
    }
    assert.equal(seen.size, list.length)
  }
})
