import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { headers } from 'next/headers'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { unpackAll } from '@/public/fit-builder/fit.js'
import type { FitPiece } from '@/lib/fit-match'
import { fitPieces, fitShop, priceOf } from '@/lib/fit-shop'
import { linkUrl } from '@/lib/site'

/**
 * What a shared fit link (/fit/<code>) shows in Discord, iMessage and so on.
 * The code itself holds the whole fit, so nothing is stored anywhere. Reading
 * the code and placing the clothes is done by the builder's own fit.js.
 */
type Item = { id: string; x: number; y: number; w: number; a: number; z: number; f?: boolean }
export type SharedFit = {
  name: string
  count: number
  fits: number
  price: number
  items: Item[]
  ground: string
  shadow: boolean
}

const BUILDER = join(process.cwd(), 'public/fit-builder')
const FONTS = join(process.cwd(), 'assets/fonts')
const SEA = '#06323e'

let byId: Promise<Record<string, FitPiece>> | undefined
const pieces = () => (byId ??= fitPieces().then((all) => Object.fromEntries(all.map((p) => [p.id, p]))))

/** Names are typed by visitors: no web addresses in a card that carries our name. */
const cleanName = (name: string) => (/\w\.\w{2,}|:\/\/|@/.test(name) ? '' : name.trim())

/** Every fit in a link, with today's prices. Pieces that are gone don't count. */
export async function readFits(code: string): Promise<SharedFit[]> {
  const P = await pieces()
  const all = unpackAll(code, P) as { fits: { name: string; items: Item[]; L: Record<string, string> }[] } | null
  if (!all) return []
  // Without the catalogue the preview still works, with the prices the builder came with.
  const rows = await fitShop().then((shop) => shop.rows).catch(() => null)
  const price = (id: string) => (rows ? (priceOf(rows.get(id)) ?? 0) : P[id].p)
  return all.fits.map(({ name, items, L }) => ({
    name: cleanName(name),
    count: items.length,
    fits: all.fits.length,
    price: items.reduce((sum, i) => sum + price(i.id), 0),
    items,
    ground: L.bg === 'none' ? '#ffffff' : L.c,
    shadow: L.sh !== 'none',
  }))
}

export const readFit = async (code: string): Promise<SharedFit | null> => (await readFits(code))[0] ?? null

/** Title and line of text for a fit. */
export function fitText(fit: SharedFit) {
  const pieceCount = `${fit.count} ${fit.count === 1 ? 'piece' : 'pieces'}`
  return {
    title: fit.name || 'A fit from Fashion Sea',
    line: fit.fits > 1 ? `Slideshow of ${fit.fits} fits` : `${pieceCount}, $${fit.price.toFixed(2)}`,
  }
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

/** The builder page. With a fit, its link preview shows that fit. */
export async function builderPage(code: string, fit: SharedFit | null) {
  const html = await readFile(join(BUILDER, 'index.html'), 'utf8')
  if (!fit) return html
  const { title, line } = fitText(fit)
  const about = `${line}. Open it to change the pieces and make it yours.`
  const tags = [
    ['og:type', 'website'],
    ['og:site_name', 'Fashion Sea'],
    ['og:title', title],
    ['og:description', about],
    ['og:url', linkUrl(`/fit/${code}`)],
    ['og:image', linkUrl(`/fit/${code}/og`)],
    ['og:image:type', 'image/jpeg'],
    ['og:image:width', '1200'],
    ['og:image:height', '630'],
    ['og:image:alt', `${title}: ${line}`],
  ].map(([k, v]) => `<meta property="${k}" content="${escape(v)}">`)
  tags.push('<meta name="twitter:card" content="summary_large_image">', '<meta name="robots" content="noindex">')
  return html.replace(/<!-- share[^]*?<!-- \/share -->/, () => tags.join('\n'))
}

/**
 * The cut-out of a piece. On Vercel the full pictures are not packed into the function (thousands of
 * them pass its 250 MB limit), so they come from the site itself. The small one is the safety net.
 */
async function cutOut(id: string): Promise<Buffer> {
  const file = `${id}.webp`
  if (!process.env.VERCEL) return readFile(/* turbopackIgnore: true */ join(BUILDER, 'p', file))
  try {
    const asked = await headers()
    const host = asked.get('host') ?? ''
    // Previews need a sign-in: pass on the visitor's own, and only to this same deployment.
    const own = process.env.VERCEL_ENV === 'preview' && [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].includes(host)
    const url = own ? `https://${host}/fit-builder/p/${file}` : linkUrl(`/fit-builder/p/${file}`)
    const res = await fetch(url, { headers: own ? { cookie: asked.get('cookie') ?? '' } : {}, signal: AbortSignal.timeout(5000), cache: 'no-store' })
    if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw new Error(`${res.status}`)
    return Buffer.from(await res.arrayBuffer())
  } catch (e) {
    console.warn('Fit picture:', id, e instanceof Error ? e.message : e)
    return readFile(join(BUILDER, 't', file))
  }
}

/** The clothes on their background, `size` pixels. */
async function board(fit: SharedFit, w: number, h: number) {
  const P = await pieces()
  const k = 2
  const [W, H] = [w * k, h * k]
  const s = Math.min((W - 40 * k) / 800, (H - 44 * k) / 1000)
  const left = (W - 800 * s) / 2
  const top = (H - 1000 * s) / 2
  const layers = await Promise.all(
    [...fit.items]
      .sort((a, b) => a.z - b.z)
      .map(async (i) => {
        const pw = Math.max(1, Math.round(i.w * s))
        const ph = Math.max(1, Math.round(pw / P[i.id].r))
        let im = sharp(await cutOut(i.id)).resize(pw, ph, { fit: 'fill' }).ensureAlpha()
        if (i.f) im = im.flop()
        // Flop and rotate in one pipeline run in sharp's own order, so turn it afterwards.
        const turned = await sharp(await im.png().toBuffer())
          .rotate(i.a || 0, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
          .png()
          .toBuffer({ resolveWithObject: true })
        const pad = 28 * k
        const cw = turned.info.width + 2 * pad
        const ch = turned.info.height + 2 * pad
        const clear = { width: cw, height: ch, channels: 4 as const, background: { r: 12, g: 26, b: 31, alpha: 0 } }
        const piece = await sharp({ create: clear }).composite([{ input: turned.data, left: pad, top: pad }]).png().toBuffer()
        const at = { x: Math.round(left + i.x * s - cw / 2), y: Math.round(top + i.y * s - ch / 2), w: cw, h: ch }
        if (!fit.shadow) return [{ input: piece, ...at }]
        const alpha = await sharp(piece).extractChannel(3).blur(9 * k).linear(0.24, 0).toColourspace('b-w').raw().toBuffer()
        const shade = await sharp({ create: { ...clear, channels: 3, background: { r: 12, g: 26, b: 31 } } })
          .joinChannel(alpha, { raw: { width: cw, height: ch, channels: 1 } })
          .png()
          .toBuffer()
        return [{ input: shade, ...at, y: at.y + 9 * k }, { input: piece, ...at }]
      }),
  )
  // Pieces may hang over the edge: only the part inside the picture is used.
  const inside = await Promise.all(
    layers.flat().map(async (l) => {
      const x0 = Math.max(0, -l.x)
      const y0 = Math.max(0, -l.y)
      const cw = Math.min(l.w - x0, W - Math.max(0, l.x))
      const ch = Math.min(l.h - y0, H - Math.max(0, l.y))
      if (cw <= 0 || ch <= 0) return null
      return {
        input: await sharp(l.input).extract({ left: x0, top: y0, width: cw, height: ch }).png().toBuffer(),
        left: Math.max(0, l.x),
        top: Math.max(0, l.y),
      }
    }),
  )
  return sharp({ create: { width: W, height: H, channels: 4, background: fit.ground } }).composite(inside.filter((l) => l !== null))
}

/** Only the clothes, for the "Buy this fit" page. */
export const fitPicture = async (fit: SharedFit) => (await board(fit, 440, 550)).flatten().jpeg({ quality: 86, mozjpeg: true }).toBuffer()

/** The preview card, 1200 x 630: a white panel on deep teal, like the builder itself. */
export async function fitCard(fit: SharedFit, title: string, line: string, button: string) {
  const [medium, bold, boldExt, picture] = await Promise.all([
    readFile(join(FONTS, 'hanken-grotesk-latin-500-normal.woff')),
    readFile(join(FONTS, 'hanken-grotesk-latin-600-normal.woff')),
    readFile(join(FONTS, 'hanken-grotesk-latin-ext-600-normal.woff')),
    board(fit, 540, 566).then(async (b) => `data:image/png;base64,${(await b.png().toBuffer()).toString('base64')}`),
  ])
  const render = async (heading: string) => {
    const res = new ImageResponse(
      (
        <div style={{ width: 1200, height: 630, display: 'flex', background: SEA, padding: 32, fontFamily: 'Hanken Grotesk', color: '#ffffff' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={picture} alt="" width={540} height={566} style={{ borderRadius: 40 }} />
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', width: 540, marginLeft: 56 }}>
            <div style={{ display: 'flex', fontSize: 30, fontWeight: 600, color: '#b9d0d5', marginBottom: 18 }}>fashionsea.online</div>
            <div style={{ display: 'flex', fontSize: heading.length > 18 ? 64 : 80, fontWeight: 600, lineHeight: 1.08, letterSpacing: '-0.02em' }}>{heading}</div>
            <div style={{ display: 'flex', fontSize: 38, fontWeight: 500, color: '#b9d0d5', marginTop: 20 }}>{line}</div>
            <div style={{ display: 'flex', marginTop: 44 }}>
              <div style={{ display: 'flex', background: '#ffffff', color: '#0c1a1f', borderRadius: 99, padding: '18px 34px', fontSize: 32, fontWeight: 600 }}>{button}</div>
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        fonts: [
          { name: 'Hanken Grotesk', data: medium, weight: 500 },
          { name: 'Hanken Grotesk', data: bold, weight: 600 },
          { name: 'Hanken Grotesk Ext', data: boldExt, weight: 600 },
        ],
      },
    )
    return sharp(Buffer.from(await res.arrayBuffer())).jpeg({ quality: 88, mozjpeg: true }).toBuffer()
  }
  // A name in letters the card's font lacks needs an extra download. If that fails, leave the name out.
  return render(title).catch(() => render('A fit from Fashion Sea'))
}
