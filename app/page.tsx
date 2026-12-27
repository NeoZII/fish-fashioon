import { preload } from 'react-dom'
import { Experience } from '@/components/experience'
import { JsonLd } from '@/components/json-ld'
import { getCatalogue } from '@/lib/catalogue'
import { CATALOGUE_ENDPOINT } from '@/lib/catalogue-endpoint'
import { pickMenuPhotos } from '@/lib/data'
import { SITE_NAME } from '@/lib/site'
import { siteJsonLd } from '@/lib/structured-data'

// The page itself is now a small static shell served from the CDN edge; it no
// longer embeds the ~1.7 MB catalogue. The catalogue streams in from
// /api/catalogue (edge-cached, see app/api/catalogue/route.ts) while the menu
// animation plays, so first paint no longer waits for the data.
//
// Previously this page was rendered per request with the whole catalogue
// inlined, to dodge an "empty catalogue frozen into static HTML" bug. That bug
// can't happen any more: the HTML only contains the few products of the phone
// menu's photo (none if the sheet is down: the client then picks them), and the
// API route refuses to cache an empty response.
// Rebuilt hourly so the offer banner follows the season (lib/season.ts).
export const revalidate = 3600

export default async function Page() {
  // Start downloading the catalogue in parallel with the JS bundle instead of
  // after hydration. The client fetch in useGlobalItems reuses this request.
  preload(CATALOGUE_ENDPOINT, { as: 'fetch', crossOrigin: 'anonymous' })
  const menuPhotos = pickMenuPhotos(await getCatalogue())
  return (
    <>
      {/* The menu is all imagery and animation, so give search engines and
          screen readers a real page heading without changing the design. */}
      <h1 className="sr-only">{SITE_NAME}: luxury and underground fashion finds with Kakobuy links</h1>
      <JsonLd data={siteJsonLd()} />
      <Experience starter={menuPhotos} />
    </>
  )
}
