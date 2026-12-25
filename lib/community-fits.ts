/**
 * Fits shown in the menu and on the Community Hub. All were made in the Fit
 * Builder. `link` is the code its "Copy link" button puts after `/fit/`, so a click
 * opens that exact fit, ready to change. Pictures: public/community/<id>.webp
 * (640 x 800) and <id>-s.webp (128 x 160).
 */
export type CommunityFit = { id: string; name: string; link: string }

export const COMMUNITY_FITS: CommunityFit[] = [
  {
    id: 'wine-dark',
    name: 'Wine dark',
    link: 'ICoWktAMCZA0gu8ClgTxCZQJV2luZSBkYXJrAQ',
  },
  {
    id: 'violet-hour',
    name: 'Violet hour',
    link: 'ICoWktAMCpAzoLSClgRpCZQLVmlvbGV0IGhvdXLW',
  },
  {
    id: 'web-spinner',
    name: 'Web spinner',
    link: 'ICoWktDMBQA6IPnGkofOD54LV2ViIHNwaW5uZXKT',
  },
  {
    id: 'leopard-lining',
    name: 'Leopard lining',
    link: 'ICoWktCMfRBMA0zClYRxCJQOTGVvcGFyZCBsaW5pbmeB',
  },
  {
    id: 'pink-noise',
    name: 'Pink noise',
    link: 'ICoWktEMCrCEgu9GkoRfCd4KUGluayBub2lzZbs',
  },
  {
    id: 'loose-laces',
    name: 'Loose laces',
    link: 'ICoWktAMEiBHwOMCkwRsCeQLTG9vc2UgbGFjZXMW',
  },
  {
    id: 'cloud-cover',
    name: 'Cloud cover',
    link: 'ICoWktFMBHBD4LnClIRdCY4LQ2xvdWQgY292ZXIZ',
  },
  {
    id: 'night-shift',
    name: 'Night shift',
    link: 'ICoWktAMDoCCw0YClQRvCXgLTmlnaHQgc2hpZnRG',
  },
]

export const FIT_BUILDER_URL = '/fit-builder/index.html'
export const fitUrl = (fit: CommunityFit) => `${FIT_BUILDER_URL}#f=${fit.link}`
export const fitImage = (fit: CommunityFit, small = false) => `/community/${fit.id}${small ? '-s' : ''}.webp`
