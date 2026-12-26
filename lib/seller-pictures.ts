import { brandSlug } from './brand-path'

/**
 * Sellers with a picture of their own: their server's picture from the
 * #sellers-servers channel in the Fashion Sea Discord, upscaled. Files are
 * public/seller-pictures/<slug>-640.webp and <slug>-200.webp. To add one, save
 * both sizes there and add the slug here (the last part of the seller's page
 * address). Sellers without one keep a photo of a recent item.
 */
const WITH_PICTURE = new Set(
  `
  15made 537cute 718 720 8pm-instock akeehee alien anonymous apexmade archived art-refugee atm atomu
  bdsj bdss bowermade bpm-club bubucute bullrep byvovo childish cola dagger deeds dini eagle elite
  empty etheria evil1 fatale-studio firerep focus hanyun hassclub hongt hypekid ice k9999 kairos
  kefine kitty kky7 kris ligma lufufight lvcha madebyswag makemood meandmyself melancholy mianjin
  mvt phantom ponkey relic richbro rmism roniny saber sachiko sampleroom satan serum shiyi shtyj
  smallyear sorlan streetlamp teenage-club vogue xing yi-tong-eyes yolo zuiguo zw
  `
    .trim()
    .split(/\s+/),
)

/** A seller's own picture, or null if they have none. */
export function sellerPicture(seller: string, size: 200 | 640): string | null {
  const slug = brandSlug(seller)
  return WITH_PICTURE.has(slug) ? `/seller-pictures/${slug}-${size}.webp` : null
}
