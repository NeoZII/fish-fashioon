import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ReactElement } from 'react'
import { ImageResponse } from 'next/og'
import sharp, { type Sharp } from 'sharp'
import type { Product } from './data'
import { cleanTitle, dollars, FEATURED } from './drop-alerts'

/**
 * The pictures of a Discord drop post. Server-only.
 *
 * - Poster: up to 8 items cut out of their photo on a big "NEW DROPS" title,
 *   numbered like the list under it.
 * - Sheets, when more items were added: one picture per kind of clothing with
 *   every item and its price.
 *
 * Shop photos come in four kinds, each drawn its own way: transparent PNG/WebP
 * and clean white backgrounds are cut out, black backgrounds go on a black
 * tile, and everything else (models, rooms) is shown as a framed photo.
 */

const W = 1800
const H = 1200
const INK = '#04141a'
const SEA = '#00c3e3'
/** Discord takes 10 files per message; one sheet stays readable up to 40 items. */
const PER_SHEET = 40
const MAX_SHEETS = 10

export type Picture = { name: string; data: Buffer }

type Photo = {
  item: Product
  kind: 'clear' | 'white' | 'dark' | 'photo'
  /** The photo on white, no transparency; empty studio background around the item cropped off. */
  flat: Buffer
  /** The item alone on a transparent background, when it can be cut out cleanly. */
  cut: Buffer | null
}

// ---------------------------------------------------------------- photos

/** Photo addresses to try, best first (sharp reads WebP, unlike lib/og-photo.ts). */
function candidates(src: string): string[] {
  let url: URL
  try {
    url = new URL(src)
  } catch {
    return []
  }
  if (!/^https?:$/.test(url.protocol)) return []
  if (/(^|\.)alicdn\.com$/i.test(url.hostname) && !/_\d+x\d+/.test(url.pathname))
    return [`${url.origin}${url.pathname}_800x800q80.jpg`, src]
  if (/(^|\.)geilicdn\.com$/i.test(url.hostname)) {
    url.searchParams.set('w', '800')
    url.searchParams.set('h', '800')
    return [url.toString(), src]
  }
  if (/^lh\d\.googleusercontent\.com$/i.test(url.hostname) && url.pathname.startsWith('/d/')) return [`${src}=w800`, src]
  return [src]
}

async function download(src: string): Promise<Buffer | null> {
  for (const url of candidates(src)) {
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FashionSeaPreview/1.0)' },
      })
      if (!res.ok || Number(res.headers.get('content-length') ?? 0) > 8_000_000) continue
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length && buf.length <= 8_000_000) return buf
    } catch {
      // try the next address
    }
  }
  return null
}

const median = (values: number[]) => values.sort((a, b) => a - b)[values.length >> 1]

async function readPhoto(item: Product): Promise<Photo | null> {
  const file = await download(item.image)
  if (!file) return null
  try {
    const { data, info } = await sharp(file, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize(800, 800, { fit: 'inside', withoutEnlargement: true })
      .toColourspace('srgb')
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true })
    const { width: w, height: h } = info
    const n = w * h
    const raw = { raw: { width: w, height: h, channels: 4 as const } }
    const flat = await sharp(data, raw).flatten({ background: '#fff' }).jpeg({ quality: 90 }).toBuffer()

    let clear = 0
    for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 20) clear++
    if (clear / n > 0.15) return { item, kind: 'clear', flat, cut: await trim(data, w, h) }

    // The colour of the photo's edge says what kind of background it has.
    const edge: number[] = []
    for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x)
    for (let y = 0; y < h; y++) edge.push(y * w, y * w + w - 1)
    const bg = [0, 1, 2].map((c) => median(edge.map((i) => data[i * 4 + c])))
    const same = edge.filter((i) => bg.every((v, c) => Math.abs(data[i * 4 + c] - v) < 14)).length / edge.length
    if (same > 0.8 && Math.max(...bg) < 30) return { item, kind: 'dark', flat: await crop(flat, '#000'), cut: null }
    if (same > 0.93 && Math.min(...bg) > 222)
      return { item, kind: 'white', flat: await crop(flat, '#fff'), cut: await cutWhite(data, w, h, Math.min(...bg)) }
    return { item, kind: 'photo', flat, cut: null }
  } catch {
    return null
  }
}

/** Crop plain background off a studio photo, keeping a small margin. */
const crop = (flat: Buffer, background: string) =>
  sharp(flat)
    .trim({ background, threshold: 34 })
    .extend({ top: 10, bottom: 10, left: 10, right: 10, background })
    .jpeg({ quality: 90 })
    .toBuffer()
    .catch(() => flat)

/** Crop to the visible part. Null when almost nothing is left. */
async function trim(data: Buffer, w: number, h: number): Promise<Buffer | null> {
  let left = w
  let top = h
  let right = -1
  let bottom = -1
  let kept = 0
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3] > 40) {
        kept++
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
  const cw = right - left + 1
  const ch = bottom - top + 1
  if (kept < w * h * 0.03 || kept < cw * ch * 0.25) return null
  return sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .extract({ left, top, width: cw, height: ch })
    .png()
    .toBuffer()
}

/**
 * Cut an item out of a white studio background: remove the light area
 * connected to the edge. Returns null when the item is itself white or keeps a
 * grey shadow around it, because the result would look torn.
 */
async function cutWhite(data: Buffer, w: number, h: number, bg: number): Promise<Buffer | null> {
  const n = w * h
  const light = (i: number, min: number) => {
    const r = data[i * 4]
    const g = data[i * 4 + 1]
    const b = data[i * 4 + 2]
    return Math.min(r, g, b) > min && Math.max(r, g, b) - Math.min(r, g, b) < 14
  }
  const mask = Buffer.alloc(n, 255)
  const queue: number[] = []
  const visit = (i: number) => {
    if (mask[i] && light(i, bg - 26)) {
      mask[i] = 0
      queue.push(i)
    }
  }
  for (let x = 0; x < w; x++) visit(x), visit((h - 1) * w + x)
  for (let y = 0; y < h; y++) visit(y * w), visit(y * w + w - 1)
  while (queue.length) {
    const i = queue.pop()!
    const x = i % w
    if (x > 0) visit(i - 1)
    if (x < w - 1) visit(i + 1)
    if (i >= w) visit(i - w)
    if (i < n - w) visit(i + w)
  }
  dropSpecks(mask, w, h)
  let kept = 0
  let pale = 0
  for (let i = 0; i < n; i++)
    if (mask[i]) {
      kept++
      if (light(i, 195)) pale++
    }
  if (!kept || pale / kept > 0.06) return null
  // Blur, then push the edge inwards about a pixel: smooth, without a white rim.
  const soft = await sharp(mask, { raw: { width: w, height: h, channels: 1 } })
    .median(5)
    .blur(1.3)
    .linear(2, -230)
    .extractChannel(0)
    .raw()
    .toBuffer()
  const out = Buffer.from(data)
  for (let i = 0; i < n; i++) out[i * 4 + 3] = soft[i]
  return trim(out, w, h)
}

/** Clear everything in a mask that is much smaller than its largest part: watermarks and captions. */
function dropSpecks(mask: Buffer, w: number, h: number): void {
  const part = new Int32Array(w * h)
  const sizes = [0]
  for (let start = 0; start < part.length; start++) {
    if (!mask[start] || part[start]) continue
    const id = sizes.push(0) - 1
    const queue = [start]
    part[start] = id
    while (queue.length) {
      const i = queue.pop()!
      sizes[id]++
      const x = i % w
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
        if (j >= 0 && j < part.length && mask[j] && !part[j]) {
          part[j] = id
          queue.push(j)
        }
    }
  }
  const least = Math.max(...sizes) * 0.12
  for (let i = 0; i < part.length; i++) if (mask[i] && sizes[part[i]] < least) mask[i] = 0
}

/** Run `job` over `list`, a few at a time, keeping the order. */
async function each<T, R>(list: T[], limit: number, job: (value: T, index: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(list.length)
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, list.length) }, async () => {
      while (next < list.length) {
        const i = next++
        out[i] = await job(list[i], i)
      }
    }),
  )
  return out
}

// ---------------------------------------------------------------- drawing

/** Text drawn with the site's title font, on a transparent layer. */
async function layer(node: ReactElement, width: number, height: number): Promise<Buffer> {
  const anton = await readFile(join(process.cwd(), 'assets/fonts/anton-latin-400-normal.woff'))
  const res = new ImageResponse(node, {
    width,
    height,
    fonts: [{ name: 'Anton', data: anton, weight: 400, style: 'normal' }],
  })
  return Buffer.from(await res.arrayBuffer())
}

const toJpeg = (image: Sharp) => image.jpeg({ quality: 88, mozjpeg: true }).toBuffer()

/** The item with a soft shadow, turned `angle` degrees, at most `w` × `h` before turning. */
async function sticker(photo: Photo, w: number, h: number, angle: number) {
  let art: Buffer
  if (photo.cut) {
    art = await sharp(photo.cut).resize(Math.round(w), Math.round(h), { fit: 'inside' }).png().toBuffer()
  } else {
    // No clean cut-out: a printed photo with a white border.
    const ph = Math.round(Math.min(h, w * 1.2) * 0.94)
    const pw = Math.round(ph * 0.8)
    art = await sharp(photo.flat)
      .resize(pw, ph, photo.kind === 'photo' ? { fit: 'cover' } : { fit: 'contain', background: photo.kind === 'dark' ? '#000' : '#fff' })
      .extend({ top: 14, bottom: 14, left: 14, right: 14, background: '#fff' })
      .png()
      .toBuffer()
  }
  const turned = await sharp(art)
    .rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer({ resolveWithObject: true })
  const pad = 48
  const { width, height } = turned.info
  // One step per call: sharp runs chained steps in its own order, not in the order written.
  const shape = await sharp(turned.data).extractChannel(3).png().toBuffer()
  const wide = await sharp(shape).extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#000' }).png().toBuffer()
  const alpha = await sharp(wide).blur(14).linear(0.5, 0).extractChannel(0).raw().toBuffer()
  const shadow = await sharp({
    create: { width: width + pad * 2, height: height + pad * 2, channels: 3, background: '#00303f' },
  })
    .joinChannel(alpha, { raw: { width: width + pad * 2, height: height + pad * 2, channels: 1 } })
    .png()
    .toBuffer()
  return { art: turned.data, shadow, pad, width, height }
}

/** Place a layer that may stick out of the canvas (sharp refuses those as they are). */
async function placed(input: Buffer, left: number, top: number, w: number, h: number) {
  const x = Math.max(0, -left)
  const y = Math.max(0, -top)
  const cw = Math.min(w - x, W - Math.max(0, left))
  const ch = Math.min(h - y, H - Math.max(0, top))
  if (cw <= 0 || ch <= 0) return []
  const cropped = await sharp(input).extract({ left: x, top: y, width: cw, height: ch }).png().toBuffer()
  return [{ input: cropped, left: Math.max(0, left), top: Math.max(0, top) }]
}

/** Centre x, centre y, box width, box height, angle. Big slots first: they get the clothes. */
type Slot = [number, number, number, number, number]
const BIG: Record<number, Slot[]> = {
  1: [[900, 690, 1100, 800, -3]],
  2: [[540, 690, 800, 760, -5], [1270, 690, 800, 760, 5]],
  3: [[900, 680, 640, 780, -3], [335, 700, 560, 700, -7], [1465, 700, 560, 700, 7]],
}
const TOP_ROW: Slot[] = [[900, 640, 640, 640, -4], [395, 560, 560, 560, -9], [1420, 545, 560, 560, 8]]
const BOTTOM_ROW: Record<number, Slot[]> = {
  1: [[480, 960, 430, 300, -8]],
  2: [[480, 960, 430, 320, -8], [1330, 960, 430, 320, 8]],
  3: [[330, 965, 400, 330, -9], [900, 1000, 430, 260, -3], [1480, 965, 400, 330, 9]],
  4: [[230, 965, 360, 330, -10], [650, 975, 340, 330, 6], [1130, 975, 340, 330, -6], [1570, 965, 360, 330, 9]],
  5: [[205, 975, 330, 330, -12], [560, 965, 330, 400, 6], [945, 1000, 430, 260, -3], [1300, 975, 270, 260, -8], [1610, 955, 330, 400, 10]],
}
const slotsFor = (n: number): Slot[] => BIG[n] ?? [...TOP_ROW, ...BOTTOM_ROW[n - 3]]

async function drawPoster(photos: Photo[], total: number): Promise<Buffer> {
  const slots = slotsFor(photos.length)
  const title = total > FEATURED ? `${total} DROPS` : 'NEW DROPS'
  // "NEW DROPS" at 404 px fills the width; other titles scale with their length.
  const size = title === 'NEW DROPS' ? 404 : Math.min(440, Math.round((440 * 9) / title.length))
  const [ground, art] = await Promise.all([
    layer(
      <div style={{ width: W, height: H, display: 'flex', justifyContent: 'center', backgroundImage: `radial-gradient(circle at 50% 46%, #5fe3f5 0%, ${SEA} 38%, #0089ad 100%)` }}>
        <div style={{ display: 'flex', marginTop: 50, marginLeft: -36, fontFamily: 'Anton', fontSize: size, lineHeight: 1.02, letterSpacing: -6, color: INK, whiteSpace: 'nowrap', transform: 'skewX(-6deg)' }}>
          {title}
        </div>
      </div>,
      W,
      H,
    ),
    Promise.all(slots.map(([, , w, h, angle], i) => sticker(photos[i], w, h, angle))),
  ])
  // The two outer clothes go behind the middle one; the small things in front of all.
  const order = slots.map((_, i) => i)
  if (slots.length >= 3) order.splice(0, 3, 1, 2, 0)
  const layers = []
  for (const i of order) {
    const a = art[i]
    const left = Math.round(slots[i][0] - a.width / 2)
    const top = Math.round(slots[i][1] - a.height / 2)
    layers.push(...(await placed(a.shadow, left - a.pad, top - a.pad + 28, a.width + a.pad * 2, a.height + a.pad * 2)))
    layers.push(...(await placed(a.art, left, top, a.width, a.height)))
  }
  const tags = await layer(
    <div style={{ width: W, height: H, display: 'flex', position: 'relative', fontFamily: 'Anton', fontSize: 40, lineHeight: 1 }}>
      <div style={{ position: 'absolute', left: 0, top: H - 76, width: W, height: 76, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 44px', background: INK, color: '#fff' }}>
        <div style={{ display: 'flex' }}>FASHION SEA</div>
        <div style={{ display: 'flex', color: '#4fdcf2' }}>
          {total > FEATURED ? `SEE ALL ${total}` : total === 1 ? '1 NEW FIND TODAY' : `${total} NEW FINDS TODAY`}
        </div>
      </div>
      {photos.map((p, i) => {
        const [x, y] = slots[i]
        const price = dollars(p.item)
        const bottom = y + art[i].height / 2
        return (
          <div
            key={i}
            style={{ position: 'absolute', left: Math.min(W - 200, Math.max(30, x - 70)), top: Math.min(H - 146, bottom - (i < 3 ? 150 : 60)), display: 'flex', background: '#fff', color: INK }}
          >
            <div style={{ display: 'flex', background: INK, color: '#fff', padding: '8px 14px 12px' }}>{String(i + 1)}</div>
            {price ? <div style={{ display: 'flex', padding: '8px 14px 12px' }}>{price}</div> : null}
          </div>
        )
      })}
    </div>,
    W,
    H,
  )
  return toJpeg(sharp(ground).composite([...layers, { input: tags, left: 0, top: 0 }]).flatten({ background: SEA }))
}

/** The grid with the fewest empty cells whose tiles stay close to a portrait photo. */
function gridFor(n: number): [cols: number, rows: number] {
  let best: [number, number] = [12, 6]
  for (let cols = 3; cols <= 12; cols++)
    for (let rows = 2; rows <= 7; rows++) {
      const shape = W / cols / (H / rows)
      if (cols * rows >= n + 2 && shape >= 0.6 && shape <= 1.1 && cols * rows < best[0] * best[1]) best = [cols, rows]
    }
  return best
}

async function drawSheet(name: string, photos: (Photo | null)[], items: Product[]): Promise<Buffer> {
  const n = items.length
  const [cols, rows] = gridFor(n)
  // The title takes the cells that are left over, so the grid always ends full.
  const spare = cols * rows - n
  const head = Math.min(spare, cols)
  const x = (c: number) => Math.round((c * W) / cols)
  const y = (r: number) => Math.round((r * H) / rows)
  const cell = (i: number) => {
    const at = i + head
    const c = at % cols
    const r = Math.floor(at / cols)
    return { c, r, left: x(c), top: y(r), w: x(c + 1) - x(c), h: y(r + 1) - y(r) }
  }
  const tiles = await each(photos, 6, async (photo, i) => {
    const { c, r, left, top, w, h } = cell(i)
    const pale = (c + r) % 2 ? '#e3f6fa' : '#ffffff'
    if (!photo) return { input: await sharp({ create: { width: w, height: h, channels: 3, background: pale } }).png().toBuffer(), left, top }
    if (photo.kind === 'photo') return { input: await sharp(photo.flat).resize(w, h, { fit: 'cover' }).toBuffer(), left, top }
    const dark = photo.kind === 'dark'
    const clear = photo.kind === 'clear' && photo.cut
    const bw = Math.round(w * (dark ? 1 : 0.88))
    const bh = Math.round(h * (dark ? 0.92 : 0.8))
    const input = clear || photo.flat
    const { data, info } = await sharp(input).resize(bw, bh, { fit: 'inside' }).toBuffer({ resolveWithObject: true })
    const tile = sharp({
      create: { width: w, height: h, channels: 3, background: dark ? '#000' : clear ? ['#7fe3f2', SEA, '#e3f6fa'][(c + r * 2) % 3] : pale },
    }).composite([
      {
        input: data,
        left: Math.round((w - info.width) / 2),
        top: Math.round(h * (dark ? 0 : 0.05) + (bh - info.height) / 2),
        // White photo backgrounds take the tile's colour instead of showing as a box.
        blend: photo.kind === 'white' ? 'multiply' : 'over',
      },
    ])
    return { input: await tile.png().toBuffer(), left, top }
  })
  const size = Math.round(Math.min((H / rows) * 0.36, ((W / cols) * head * 0.9) / Math.max(name.length, 6) / 0.42))
  const text = await layer(
    <div style={{ width: W, height: H, display: 'flex', position: 'relative', fontFamily: 'Anton', lineHeight: 1 }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: x(head), height: y(1), display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 0 0 34px', fontSize: size, lineHeight: 1.1, color: '#fff', transform: 'skewX(-6deg)' }}>
        <div style={{ display: 'flex' }}>{name}</div>
        <div style={{ display: 'flex', color: SEA }}>{`${n} NEW`}</div>
      </div>
      {items.map((item, i) => {
        if (photos[i]) return null
        // The photo did not load: show the name instead of an empty tile.
        const { left, top, w, h } = cell(i)
        const label = cleanTitle(item.title, 60).replace(/[^ -~]/g, '').toUpperCase()
        return (
          <div key={`t${i}`} style={{ position: 'absolute', left: left + 12, top: top + 14, width: w - 24, height: h - 76, display: 'flex', overflow: 'hidden', fontSize: 26, lineHeight: 1.2, color: INK }}>
            {label}
          </div>
        )
      })}
      {items.map((item, i) => {
        const { left, top, h } = cell(i)
        const price = dollars(item)
        return price ? (
          <div key={i} style={{ position: 'absolute', left: left + 10, top: top + h - 54, height: 44, display: 'flex', alignItems: 'center', padding: '0 9px 4px', fontSize: 32, background: INK, color: '#fff' }}>
            {price}
          </div>
        ) : null
      })}
    </div>,
    W,
    H,
  )
  return toJpeg(
    sharp({ create: { width: W, height: H, channels: 3, background: INK } }).composite([...tiles, { input: text, left: 0, top: 0 }]),
  )
}

// ---------------------------------------------------------------- choosing

const BOTTOMS = new Set(['PANTS', 'SWEATPANTS', 'SHORTS'])
const SHOES = new Set(['SHOES', 'BOOTS', 'SLIDES'])
const TOPS = new Set([
  'HOODIES', 'ZIP-UPS', 'JACKETS', 'COATS', 'SWEATS', 'SWEATERS', 'T-SHIRTS', 'LONGSLEEVES', 'TANKTOPS', 'SHIRTS', 'JERSEYS', 'SETS',
])
const KINDS = ['TOPS', 'BOTTOMS', 'SHOES', 'EXTRAS'] as const
const kindOf = (p: Product): (typeof KINDS)[number] =>
  TOPS.has(p.category) ? 'TOPS' : BOTTOMS.has(p.category) ? 'BOTTOMS' : SHOES.has(p.category) ? 'SHOES' : 'EXTRAS'

/** Which kind each poster place likes best, in slot order. */
const WANTED = ['TOPS', 'TOPS', 'TOPS', 'EXTRAS', 'BOTTOMS', 'SHOES', 'EXTRAS', 'BOTTOMS'] as const

/**
 * Up to 8 photos for the poster, in slot order: the cleanest cut-outs first,
 * and a mix of clothes, shoes and extras when there is one.
 */
function pickPoster(photos: Photo[]): Photo[] {
  const score = (p: Photo) => (p.kind === 'clear' && p.cut ? 3 : p.cut ? 2 : p.kind === 'photo' ? 1 : 0)
  const pool = [...photos].sort((a, b) => score(b) - score(a))
  const count = Math.min(FEATURED, pool.length)
  return Array.from({ length: count }, (_, slot) => {
    const match = pool.findIndex((p) => kindOf(p.item) === WANTED[slot])
    // Below 8 items everything is shown; otherwise a rough photo gives way to a clean one.
    const useMatch = match >= 0 && (pool.length + slot <= FEATURED || score(pool[match]) >= Math.min(2, score(pool[0])))
    return pool.splice(useMatch ? match : 0, 1)[0]
  })
}

export type DropPictures = {
  /** The items on the poster, in the order of their numbers. */
  featured: Product[]
  poster: Picture | null
  sheets: Picture[]
}

/** Draw a day's pictures. Photos that can't be loaded are left out of the poster and stay blank in a sheet. */
export async function drawDrop(items: Product[]): Promise<DropPictures> {
  const loaded = new Map<Product, Photo | null>()
  const read = await each(items, 10, readPhoto)
  items.forEach((item, i) => loaded.set(item, read[i]))
  const usable = read.filter((p): p is Photo => p !== null)
  const picked = pickPoster(usable)
  const poster = picked.length ? { name: 'new-drops.jpg', data: await drawPoster(picked, items.length) } : null
  // Small days list every item, also one whose photo failed.
  const featured = picked.map((p) => p.item)
  for (const item of items) if (featured.length < FEATURED && !featured.includes(item)) featured.push(item)
  if (items.length <= FEATURED) return { featured, poster, sheets: [] }

  const sheets: Picture[] = []
  for (const kind of KINDS) {
    const all = items.filter((p) => kindOf(p) === kind)
    const parts = Math.ceil(all.length / PER_SHEET)
    for (let part = 0; part < parts && sheets.length < MAX_SHEETS; part++) {
      const list = all.filter((_, i) => i % parts === part)
      const photos = list.map((p) => loaded.get(p) ?? null)
      sheets.push({
        name: `${kind.toLowerCase()}-${part + 1}.jpg`,
        data: await drawSheet(kind, photos, list),
      })
    }
  }
  return { featured, poster, sheets }
}
