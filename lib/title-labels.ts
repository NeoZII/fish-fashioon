/**
 * Label names written short in the sheet, spelled out at the START of a name
 * only. Display only, like the rest of tidy-title.ts: brands and item keys are
 * worked out from the sheet's own title before this runs.
 */
const SHORT_LABELS: [RegExp, string][] = [
  [/^nofaith(?: studios)?(?=\s)/i, 'No Faith Studios'],
  [/^NFS(?=\s)/, 'No Faith Studios'],
  [/^Ann(?=\s)(?!\s+Demeul)/, 'Ann Demeulemeester'],
  [/^VET(?=\s)/, 'Vetements'],
  [/^Raf(?=\s)(?!\s+Simons)/, 'Raf Simons'],
  [/^PAF(?=\s)/, 'Post Archive Faction (PAF)'],
  [/^Nemeth(?=\s)/, 'Christopher Nemeth'],
  [/^Saint Mx6(?=\s)/i, 'Saint Mxxxxxx'],
  [/^Werkstatt Munchen(?=[\s-])/i, 'Werkstatt München'],
  // "LE LOSANGE" is a label of its own.
  [/^LE(?=[\s-])(?!\s+LOSANGE)/, 'Lemaire'],
  [/^(?:Chrome )+(?!Hearts)/, 'Chrome Hearts '],
]

/** Names that need more than a rule, by the exact title in the sheet. */
export const EXACT_TITLES: Record<string, string> = {
  // No label in the sheet; recognised from the photo and the model number.
  '1996 Logo Wool-Yak Blend Knit Long-Sleeve Polo': 'Acne Studios 1996 Logo Wool-Yak Knit Long-Sleeve Polo',
  'NightBlack 1996 Badge Pocket Linen-Cotton Slim Tee': 'Acne Studios 1996 Night Black Linen-Cotton Pocket Tee',
  'Charcoal 1996 Badge Print Distressed Collared Zip Sweatshirt': 'Acne Studios 1996 Charcoal Collared Zip Sweatshirt',
  '1996 Label Patch Pocket Haze Blue Striped Oversized Shirt': 'Acne Studios 1996 Haze Blue Striped Oversized Shirt',
  'Slub Navy Splatter Distressed 2012M Straight Jeans': 'Acne Studios 2012M Navy Splatter Straight Jeans',
  'Splatter Dirty-Dyed 2021M Flare Jeans': 'Acne Studios 2021M Dirty-Dyed Splatter Flare Jeans',
  'Light Wash Distressed 1981M Straight Jeans': 'Acne Studios 1981M Light Wash Straight Jeans',
  'Wasteland Khaki Dirty-Dyed Baggy 1981M Wide Jeans': 'Acne Studios 1981M Wasteland Khaki Baggy Jeans',
  'Bow Logo Embroidered Long Knit Cardigan': 'Acne Studios Bow Logo Knit Cardigan',
  'Pink Bow Logo Mint Linen-Blend Gold-Thread Check Shirt': 'Acne Studios Pink Bow Logo Mint Check Shirt',
  '792V Horsehide Derby Shoes / 795V High-Top Boots': 'Guidi 792V Derby Shoes / 795V High-Top Boots',
  '19 Hiking Horsehide Washed Hiking Boots': 'Guidi 19 Horsehide Hiking Boots',
  'Future High-Top Leather Lace-Up Sneakers': 'Maison Margiela Future High-Top Sneakers',
  'Archive Logo Distressed Brass Buckle Leather Belt': 'Undercover Logo Brass Buckle Leather Belt',
  // Season or note in front of the label, or two words for one thing.
  'AW04 Dior Homme ‘Victim Of The Crime’ Drivers Knit (Pre-Sale)': 'Dior Homme AW04 “Victim of the Crime” Drivers Knit (Pre-Sale)',
  'FW09 Rick Owens ‘Crust’ Waxed Spiral Jeans': 'Rick Owens FW09 “Crust” Waxed Spiral Jeans',
  'Beauty:Beast Spiderweb Embroidered Longsleeve / Sweater': 'Beauty:Beast Spiderweb Embroidered Longsleeve Sweater',
  'DIESEL AW06 “WAR” Mohawk 7-Zip up Gimp hoodie (Presale)': 'Diesel AW06 “War” Mohawk 7-Zip Gimp Hoodie (Pre-Sale)',
  'Ann Show Flocked ELECTRIC KISS Ribbon Tee': 'Ann Demeulemeester Flocked “Electric Kiss” Ribbon Tee',
  'nofaith Eagle Vintage Slashed V-Neck Washed Hoodie 360g': 'No Faith Studios Eagle Slashed V-Neck Hoodie (360g)',
}

/** A long name loses these first, in this order: the photo already shows them. */
const FILLER = ['Basic', 'Classic', 'Vintage', 'Relax', 'Boxy', 'Washed', 'Heavy-Washed', 'Distressed', 'Slub', 'Show']
const LONG = 55

/** "Ann Demeulemeester 26 Tee" → "Ann Demeulemeester 2026 Tee" */
const YEAR = /^(Ann Demeulemeester|ERD|Magliano|Martine Rose) (2[4-9])(?= [A-Z])/
const fullYear = (title: string) => title.replace(YEAR, '$1 20$2')

/** "Ann 26 Portrait Tee" → "Ann Demeulemeester 2026 Portrait Tee", kept to a readable length. */
export function spellOutLabel(title: string): string {
  for (const [short, full] of SHORT_LABELS) {
    if (!short.test(title)) continue
    let t = fullYear(title.replace(short, full))
    for (const word of FILLER) {
      if (t.length <= LONG) break
      t = t.replace(new RegExp(`(?<= )${word} (?=\\S)`), '')
    }
    return t
  }
  return fullYear(title)
}
