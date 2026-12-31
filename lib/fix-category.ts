/**
 * Catches items filed under the wrong category in column E, using words in
 * the title that leave no doubt ("... Boots" filed under SHOES goes to BOOTS,
 * "... Zip Up" filed under HOODIES goes to ZIP-UPS, a hoodie + sweatpants set
 * goes to SETS). Each rule only moves items away from the listed categories,
 * so a correct column E is never touched. Runs once on the server.
 */

type Rule = { from: string[]; when: RegExp; to: string; unless?: RegExp }

/** Two garments named in one title: "hoodie and sweatpants set". */
const TWO_PIECES = /\band\b|&|\bx\b/i

const RULES: Rule[] = [
  {
    from: [
      'PANTS',
      'HOODIES',
      'SWEATERS',
      'SHORTS',
      'LONGSLEEVES',
      'T-SHIRTS',
      'JACKETS',
      'ZIP-UPS',
      'SWEATS',
      'SWEATPANTS',
    ],
    when: /\bset\b/i,
    to: 'SETS',
  },
  { from: ['SHOES'], when: /\bboots?\b/i, to: 'BOOTS' },
  { from: ['SHOES'], when: /\bslides?\b|\bslippers?\b|\bsandals?\b/i, to: 'SLIDES' },
  {
    from: ['HOODIES', 'LONGSLEEVES', 'JACKETS', 'T-SHIRTS'],
    when: /\bsweaters?\b|\bknit\b|\bcardigan\b/i,
    to: 'SWEATERS',
    unless: /\bzip|\bhoodie|\bpolo\b|\blongsleeve sweater/i,
  },
  { from: ['HOODIES', 'JACKETS'], when: /\bzip[- ]?ups?\b|\bzipup\b/i, to: 'ZIP-UPS', unless: /\bjacket\b/i },
  {
    from: ['HOODIES', 'ZIP-UPS'],
    when: /\bjacket\b|\bparka\b|\bwindbreaker\b/i,
    to: 'JACKETS',
    unless: /\bzip[- ]?up\b|\bzipup\b|\bhoodie jacket\b|\bset\b/i,
  },
  { from: ['ZIP-UPS'], when: /\bhooded coat\b/i, to: 'COATS' },
  { from: ['PANTS'], when: /\bshorts\b|\bjorts\b/i, to: 'SHORTS' },
  { from: ['SHORTS'], when: /\bjeans\b/i, to: 'PANTS' },
  { from: ['T-SHIRTS', 'SHIRTS'], when: /\btank ?tops?\b/i, to: 'TANKTOPS' },
  { from: ['T-SHIRTS', 'SHIRTS', 'SWEATS'], when: /\blong ?sleeve\b|\blongsleeve\b/i, to: 'LONGSLEEVES' },
  { from: ['T-SHIRTS', 'JACKETS'], when: /\bhoodie\b/i, to: 'HOODIES', unless: /\bjacket\b|\bzip|\bhoody\b/i },
  { from: ['LONGSLEEVES'], when: /\bcrewneck\b|\bsweatshirt\b/i, to: 'SWEATS', unless: /\bset\b/i },
  { from: ['JACKETS'], when: /\bbutton[- ]?up\b/i, to: 'SHIRTS' },
  { from: ['HOODIES'], when: /\bsweatpants\b/i, to: 'SWEATPANTS', unless: /\bset\b|\bhoodie\b/i },

  // Checked over the whole catalogue, 31 Dec 2026.
  { from: ['ACCESSORIES'], when: /\bboxers?\b|\bbriefs\b|\bunderwear\b/i, to: 'BOXERS' },
  { from: ['ACCESSORIES'], when: /\bbelts?\b/i, to: 'BELTS', unless: /\bbag\b|\btote\b/i },
  { from: ['ACCESSORIES', 'CAPS'], when: /\bbeanies?\b|\bbalaclavas?\b|\bushankas?\b|\bhats?\b/i, to: 'HATS', unless: /\bcap x\b|\bhat cap\b/i },
  { from: ['HATS'], when: /\bcaps?\b/i, to: 'CAPS', unless: /\bbeanie\b|\bhat\b/i },
  { from: ['ACCESSORIES'], when: /\bscar(?:f|fs|ves)\b/i, to: 'SCARVES' },
  {
    from: ['ACCESSORIES'],
    when: /\brings?\b|\bnecklaces?\b|\bbracelets?\b|\bearrings?\b|\bchokers?\b|\bpendants?\b|\bear cuff\b|\bwristband\b|\bbolo ?tie\b|\bcharm\b|\bwallet chain\b/i,
    to: 'JEWELLERY',
    unless: /\bkey ?(?:rings?|chains?)\b/i,
  },
  { from: ['ACCESSORIES', 'BAGS'], when: /\bback ?packs?\b/i, to: 'BACKPACKS', unless: /\bcross ?body\b/i },
  { from: ['ACCESSORIES'], when: /\bbags?\b/i, to: 'BAGS', unless: /\+/ },
  { from: ['ACCESSORIES'], when: /\bcarpets?\b|\brugs?\b|\bbooks\b/i, to: 'ROOM DECOR' },
  { from: ['ACCESSORIES'], when: /\bpsp\b/i, to: 'TECH' },
  { from: ['ANIME MERCH'], when: /\bpillows?\b/i, to: 'ROOM DECOR' },
  { from: ['ROOM DECOR'], when: /\bminifigures\b|\bstatue\b/i, to: 'FIGURES' },
  { from: ['JEWELLERY'], when: /\bkey ?chains?\b|\blighter\b|\bsocks\b/i, to: 'ACCESSORIES' },
  { from: ['BOOTS'], when: /\bgeobaskets?\b/i, to: 'SHOES' },
  { from: ['SLIDES'], when: /\bloafers?\b/i, to: 'SHOES' },
  { from: ['PANTS'], when: /\btracksuit\b|\bsweatpants? x\b/i, to: 'SETS' },
  { from: ['PANTS'], when: /\bsweat ?pants?\b|\btrack pants?\b|\bjoggers?\b|\bctjoggers\b/i, to: 'SWEATPANTS' },
  { from: ['SWEATPANTS'], when: /\bsets\b/i, to: 'SETS' },
  { from: ['JACKETS', 'ZIP-UPS'], when: /\btracksuit\b|\bsuits?\b|\bwindbreaker set\b/i, to: 'SETS' },
  { from: ['JACKETS'], when: /\b(?:over|pea|trench ?)?coats?\b/i, to: 'COATS' },
  {
    from: ['HOODIES', 'SWEATS', 'SWEATERS'],
    when: /\bzip[- ]hood(?:ie|y)|\bfull[- ]zip hoodie|\bzip hooded sweatshirt/i,
    to: 'ZIP-UPS',
    unless: /\bhalf[- ]zip|\bset\b/i,
  },
  { from: ['HOODIES', 'SWEATERS'], when: /\bsweatshirt\b|\bcrewneck\b/i, to: 'SWEATS', unless: /\bhood|\bzip|\bknit|\bsweater\b|\bwool\b/i },
  { from: ['HOODIES', 'SWEATERS'], when: /\bhalf[- ]zip/i, to: 'SWEATS', unless: /\bhood|\bknit|\bset\b/i },
  { from: ['SWEATS'], when: /\bsweaters?\b|\bknit\b|\bmohair\b/i, to: 'SWEATERS', unless: /\bzip[- ]?up\b/i },
  { from: ['SWEATERS'], when: /\bbomber\b|\bpadded jacket\b/i, to: 'JACKETS' },
  { from: ['LONGSLEEVES', 'SHIRTS'], when: /\bsweaters?\b|\bknitted\b/i, to: 'SWEATERS' },
  { from: ['T-SHIRTS'], when: /\blong[- ]sleeves?\b/i, to: 'LONGSLEEVES' },
  { from: ['SWEATERS'], when: /\blong[- ]sleeve (?:shirt|t-?shirt|tee)\b/i, to: 'LONGSLEEVES' },
  { from: ['T-SHIRTS', 'LONGSLEEVES'], when: /\bjersey\b/i, to: 'JERSEYS', unless: /\bjersey (?:tee|t-?shirt|long)|\btee\b/i },
  { from: ['T-SHIRTS', 'LONGSLEEVES'], when: /\bbutton[- ]?up\b/i, to: 'SHIRTS' },
  { from: ['T-SHIRTS', 'LONGSLEEVES'], when: /\bpolos?\b/i, to: 'SHIRTS', unless: /\bpolo (?:ralph|scyth|x)\b|\b(?:tee|t-?shirt)\b/i },
  { from: ['T-SHIRTS'], when: /\btank\b/i, to: 'TANKTOPS' },
  { from: ['SHIRTS'], when: /\bt-shirt\b/i, to: 'T-SHIRTS' },
  // Rows with an empty column E.
  { from: [''], when: /hoodies?/i, to: 'HOODIES' },
  { from: [''], when: /longsleeves?/i, to: 'LONGSLEEVES' },
  { from: [''], when: /carpets?/i, to: 'ROOM DECOR' },
]

/** Category for one item: column E, unless its title clearly says otherwise. */
export function fixCategory(title: string, category: string): string {
  const cat = category.replace(/\s+/g, ' ').trim().toUpperCase()
  for (const rule of RULES) {
    if (!rule.from.includes(cat) || !rule.when.test(title) || rule.unless?.test(title)) continue
    if (rule.to === 'SETS' && !TWO_PIECES.test(title)) continue
    return rule.to
  }
  return category
}
