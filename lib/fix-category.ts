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
