// "Buy this fit": every piece must lead to the right product, also after rows in the sheet moved.
import assert from 'node:assert/strict'
import test from 'node:test'
import { insteadOf, matchPieces, productNumber } from '../lib/fit-match.ts'

const kako = (shop) => `https://item2.kakobuy.com/item/details?url=${encodeURIComponent(shop)}&affcode=dqh2u`
const row = (title, link, category = 'PANTS') => ({ id: '1', title, link, category, price: '$10.00', key: title })
const piece = (id, t, l, s = 'bottom') => ({ id, s, t, p: 10, r: 1, l })
const A = kako('https://weidian.com/item.html?itemID=111')
const B = kako('https://item.taobao.com/item.htm?id=222&skuId=9')

test('the product number is read from every shop', () => {
  assert.equal(productNumber(A), 'weidian:111')
  assert.equal(productNumber(B), 'taobao:222')
  assert.equal(productNumber(kako('https://detail.1688.com/offer/333.html')), '1688:333')
  assert.equal(productNumber('https://ikako.vip/abc'), null)
  assert.equal(productNumber('NO LINK'), null)
})

test('pieces are found by number, then by name, else they are gone', () => {
  const shop = [row('IHF Heart Belt', A), row('IHF Desert Flower', A), row('Moved to a new link', B), row('Other', 'https://ikako.vip/abc')]
  const found = matchPieces(
    [piece('1', 'Ihf desert flower', A), piece('2', 'Moved to a new link', kako('https://weidian.com/item.html?itemID=999')), piece('3', 'Sold out', kako('https://weidian.com/item.html?itemID=998'))],
    shop,
  )
  assert.equal(found.get('1').title, 'IHF Desert Flower')
  assert.equal(found.get('2').title, 'Moved to a new link')
  assert.equal(found.get('3'), null)
})

test('similar pieces are the same kind of clothes, closest name first', () => {
  const shop = [row('Black cap', A, 'CAPS'), row('Plain pants', A), row('Waxed jeans', B)]
  assert.deepEqual(insteadOf(piece('1', 'Slim waxed jeans', A), shop, 2).map((p) => p.title), ['Waxed jeans', 'Plain pants'])
})
