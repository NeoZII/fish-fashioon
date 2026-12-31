/**
 * Real brand + style for every catalogue item.
 *
 * Column F of the sheet mixes two different things: real brands ("DIOR",
 * "RO") and style groups ("ARCHIVE", "JAPANESE", "ASIAN BRANDS"). On the site
 * they become two separate filters:
 *
 *   - Style = column F when it is one of the STYLE_GROUPS below.
 *   - Category = column F instead of E when F is ROOM DECOR or TCG.
 *   - Brand = the first of:
 *       1. a "real_brand" field, if the Apps Script ever sends one (it does
 *          not today: sheet column J is the link checker's status),
 *       2. column F when it is a real brand (not a style group),
 *       3. a brand found in the item title (BRANDS dictionary below).
 *
 * To fix a wrong or missing brand, put it in column F (when the row has no
 * style group there) or in the title. To teach the site a
 * new brand for every item at once, add a line to BRANDS.
 */

import { OTHER_BRAND } from './brand-path'
import { fixCategory } from './fix-category'
import { EXACT_TITLES, spellOutLabel } from './title-labels'

/** Column F values that are style groups, not brands. Value = label shown. */
const STYLE_GROUPS: Record<string, string> = {
  'ASIAN BRANDS': 'ASIAN BRANDS',
  ARCHIVE: 'ARCHIVE',
  JAPANESE: 'JAPANESE',
  'IG BRANDS': 'IG BRANDS',
  LUXURY: 'LUXURY',
  // Catch-alls: no style chip for these, the item just has no style.
  OTHER: '',
  OT: '',
}

/**
 * Brand name shown on the site, then the ways it is written in titles or in
 * column F (lowercase, accents optional). Matching is whole-word and
 * case-insensitive, so "dior" never matches inside "diorama".
 */
const BRANDS: [string, ...string[]][] = [
  // Archive / designer
  ['RICK OWENS', 'rick owens', 'rickowens', 'drkshdw', 'ro', 'rick'],
  ['BALENCIAGA', 'balenciaga', 'balenci', 'blcg'],
  ['NUMBER (N)INE', 'number (n)ine', 'number nine', 'numbernine', 'number 9', 'n(n)', 'number(n)ine'],
  ['DIOR', 'dior homme', 'christian dior', 'dior'],
  ['UNDERCOVER', 'undercover', 'undercoverism', 'ucov'],
  ['MAISON MARGIELA', 'maison margiela', 'margiela', 'mm6'],
  ['CHROME HEARTS', 'chrome hearts', 'chromehearts', 'chrome', 'ch'],
  ['ERD', 'enfants riches deprimes', 'enfants riches', 'erd'],
  ['CHRISTIAN LOUBOUTIN', 'christian louboutin', 'louboutin'],
  ['DOLCE & GABBANA', 'dolce & gabbana', 'dolce and gabbana', 'dolce gabbana', 'dolce and gabanna', 'd&g'],
  ['RAF SIMONS', 'raf simons', 'ref simons', 'raf'],
  ['JUNYA WATANABE', 'junya watanabe', 'junya'],
  ['COMME DES GARCONS', 'comme des garcons', 'comme des garçons', 'cdg'],
  ['YOHJI YAMAMOTO', 'yohji yamamoto', 'yohji'],
  ['ISSEY MIYAKE', 'issey miyake', 'homme plisse', 'pleats please'],
  ['HYSTERIC GLAMOUR', 'hysteric glamour', 'hysteric'],
  ['VIVIENNE WESTWOOD', 'vivienne westwood', 'westwood'],
  ['JEREMY SCOTT', 'jeremy scott'],
  ['JEAN PAUL GAULTIER', 'jean paul gaultier', 'gaultier', 'jpg'],
  ['HELMUT LANG', 'helmut lang'],
  ['IF SIX WAS NINE', 'if six was nine', 'ifsixwasnine', 'i6w9'],
  ['14TH ADDICTION', '14th addiction'],
  ['LGB', 'le grande bleu', 'l.g.b.', 'l.g.b', 'lgb'],
  ['KAPITAL', 'kapital'],
  ['VETEMENTS', 'vetements', 'vtm'],
  ['GUCCI', 'gucci'],
  ['PRADA', 'prada'],
  ['LOUIS VUITTON', 'louis vuitton', 'vuitton', 'lv'],
  ['SAINT LAURENT', 'saint laurent', 'ysl', 'slp'],
  ['CELINE', 'celine'],
  ['GIVENCHY', 'givenchy'],
  ['BURBERRY', 'burberry'],
  ['MONCLER', 'moncler'],
  ['CANADA GOOSE', 'canada goose'],
  ['MIU MIU', 'miu miu'],
  ['BOTTEGA VENETA', 'bottega veneta', 'bottega'],
  ['LOEWE', 'loewe', 'loe'],
  ['VERSACE', 'versace'],
  ['FENDI', 'fendi'],
  ['HERMES', 'hermes', 'hermès'],
  ['CHANEL', 'chanel'],
  ['ALEXANDER MCQUEEN', 'alexander mcqueen', 'mcqueen'],
  ['GOYARD', 'goyard'],
  ['MOSCHINO', 'moschino'],
  ['THOM BROWNE', 'thom browne'],
  ['ACNE STUDIOS', 'acne studios', 'acne'],
  ['OFF-WHITE', 'off-white', 'off white', 'offwhite'],
  ['AMIRI', 'amiri'],
  ['GALLERY DEPT', 'gallery dept', 'gallery department'],
  ['ALYX', '1017 alyx 9sm', 'alyx'],
  ['MIHARA YASUHIRO', 'mihara yasuhiro', 'maison mihara'],
  ['THE SOLOIST', 'takahiromiyashita', 'the soloist', 'soloist'],
  ['GOSHA RUBCHINSKIY', 'gosha rubchinskiy', 'gosha'],
  ['MARTINE ROSE', 'martine rose', 'martin rose'],
  ['JULIUS', 'julius', 'julius7', 'julius_7'],
  ['CAROL CHRISTIAN POELL', 'carol christian poell', 'ccp'],
  ['BORIS BIDJAN SABERI', 'boris bidjan saberi', 'bbs'],
  ['GUIDI', 'guidi'],
  ['ANN DEMEULEMEESTER', 'ann demeulemeester'],
  ['JADED LONDON', 'jaded london'],
  ['ED HARDY', 'ed hardy'],
  ['TRUE RELIGION', 'true religion'],
  ['VON DUTCH', 'von dutch'],
  ['EVISU', 'evisu'],
  ['DIESEL', 'diesel'],
  ['RALPH LAUREN', 'polo ralph lauren', 'ralph lauren', 'rl'],
  ["LEVI'S", "levi's", 'levis', 'levi'],
  ['SAINT MXXXXXX', 'saint mxxxxxx'],
  ['PALM ANGELS', 'palm angels'],
  ['ABERCROMBIE', 'abercrombie'],
  ['VIBRAM', 'vibram'],
  ['LANVIN', 'lanvin'],
  ['CALVIN KLEIN', 'calvin klein'],
  ['ARMANI', 'emporio armani', 'giorgio armani', 'armani'],
  ['Y/PROJECT', 'y/project', 'yproject', 'y project'],
  ['ISABEL MARANT', 'isabel marant'],
  ['VISVIM', 'visvim'],
  ['BIRKENSTOCK', 'birkenstock'],
  ['NEW ROCK', 'new rock', 'new rocks'],
  // Streetwear
  ['SUPREME', 'supreme'],
  ['BAPE', 'a bathing ape', 'bape', 'bapesta', 'bapestas', "bapesta's"],
  ['STUSSY', 'stussy', 'stüssy'],
  ['PALACE', 'palace skateboards'],
  ['CORTEIZ', 'corteiz', 'crtz'],
  ['TRAPSTAR', 'trapstar'],
  ['HELLSTAR', 'hellstar'],
  ['SP5DER', 'sp5der', 'spider worldwide'],
  ['DENIM TEARS', 'denim tears'],
  ['FEAR OF GOD', 'fear of god', 'fog essentials', 'fog boxers'],
  ['STONE ISLAND', 'stone island'],
  ['CP COMPANY', 'c.p. company', 'cp company'],
  ["ARC'TERYX", "arc'teryx", 'arcteryx'],
  ['THE NORTH FACE', 'the north face', 'north face', 'tnf'],
  ['CARHARTT', 'carhartt'],
  ['HUMAN MADE', 'human made'],
  ['WACKO MARIA', 'wacko maria'],
  ['NEIGHBORHOOD', 'neighborhood'],
  ['WTAPS', 'wtaps'],
  ['KITH', 'kith'],
  ['VLONE', 'vlone'],
  ['BROKEN PLANET', 'broken planet'],
  ['MINUS TWO', 'minus two'],
  ['REPRESENT', 'represent clo'],
  ['GRAILZ', 'grailz', 'project grails'],
  ['THUG CLUB', 'thug club'],
  ['ERL', 'erl'],
  ['CAV EMPT', 'cav empt', 'c.e'],
  // Sneakers / sportswear
  ['NIKE', 'nike', 'air force', 'airforce', 'air max', 'dunk', 'shox'],
  ['JORDAN', 'air jordan', 'jordan'],
  ['ADIDAS', 'adidas', 'yeezy', 'yzy', 'samba'],
  ['NEW BALANCE', 'new balance'],
  ['ASICS', 'asics'],
  ['SALOMON', 'salomon'],
  ['CONVERSE', 'converse'],
  ['VANS', 'vans', 'old skool', 'ld skool'],
  ['TIMBERLAND', 'timberland'],
  ['DR. MARTENS', 'dr. martens', 'dr martens', 'doc martens'],
  ['UGG', 'ugg'],
  ['SAUCONY', 'saucony'],
  ['OAKLEY', 'oakley'],
  ['PUMA', 'puma'],
  ['BALMAIN', 'balmain'],
  ['LEMAIRE', 'lemaire'],
  ['MARNI', 'marni'],
  ['OUR LEGACY', 'our legacy', 'ourlegacy'],
  ['GOLDEN GOOSE', 'golden goose'],
  ['MAGLIANO', 'magliano'],
  ['MASTERMIND JAPAN', 'mastermind japan', 'mastermind world'],
  ['HELIOT EMIL', 'heliot emil'],
  ['BRAVEST STUDIOS', 'bravest studios'],
  ['STERLING RUBY', 'sterling ruby'],
  ['ARTE ANTWERP', 'arte antwerp'],
  ['SHARE SPIRIT', 'share spirit'],
  ['WHO DECIDES WAR', 'who decides war'],
  ['MSCHF', 'mschf'],
  ['YORI SPORT', 'yori sport'],
  ['GREER STREET', 'greer street'],
  ['NE-NET', 'ne-net', 'ne net'],
  ['BLACKMEANS', 'blackmeans', 'black means'],
  ['H.NAOTO', 'h.naoto', 'h naoto'],
  ['REVENGE', 'revenge'],
  ['DEMONIA', 'demonia'],
  ['HOKA', 'hoka'],
  ['ON RUNNING', 'on running', 'cloudmonster', 'cloudtilt', 'cloudnova', 'cloudsurfer'],
  // Anime / collectibles
  ['POKEMON', 'pokemon', 'pokémon', 'pok mon'],
  ['POP MART', 'pop mart', 'popmart'],
  ['CHAINSAW MAN', 'chainsaw man'],
  ['DRAGON BALL', 'dragon ball', 'dragonball'],
  ['BERSERK', 'berserk'],
  ['YU-GI-OH', 'yu-gi-oh', 'yugioh'],
  ['HATSUNE MIKU', 'hatsune miku', 'miku'],
  ['JOJO', "jojo's bizarre adventure", 'jojo'],
]

/**
 * Small labels that sell from their own Taobao / Weidian shop. An item with
 * no brand in its title gets the label of the shop it comes from (read from
 * its photo link) when that shop only sells this one label.
 */
const LABELS: [string, ...string[]][] = [
  ['ARTIEMASTER', 'artiemaster', 'artie'],
  ['KLICK CLAK', 'klick clak', 'klickclak'],
  ['FYREDWRLD', 'fyredwrld'],
  ['PEACE IN WAR', 'peace in war', 'peaceinwar'],
  ['PAIKI', 'paiki', 'paki cyrus'],
  ['JCAESAR', 'jcaesar'],
  ['NO E MOSEN', 'no e mosen', 'no emosen', 'emosen'],
  ['CFIERCE', 'cfierce'],
  ['IHF', 'ihf'],
  ['WANNA LAB', 'wanna lab', 'wannalab'],
  ['SHIBU', 'shibu'],
  ['NO FAITH STUDIOS', 'no faith studios', 'nfs'],
  ['KTWO', 'ktwo', 'k-two'],
  ['AKIMBO', 'akimbo'],
  ['STAREXCEEDEND', 'starexceedend', 'starexceedened', 'startexceedend'],
  ['VRROCK', 'vrrock', 'vrk'],
  ['VINKID', 'vinkid'],
  ['99CLUB', '99club', '99 club'],
  ['RYE CHASIN', 'rye chasin'],
  ['SOLVA', 'solva'],
  ['WINFARLAB', 'winfarlab'],
  ['SANSLAWS', 'sanslaws'],
  ['WEBBAR', 'webbar'],
  ['NUMBASIA', 'numbasia'],
  ['AKNIFE', 'aknife', 'a knife'],
  ['FROMTHEISLAND', 'fromtheisland', 'from the island'],
  ['IHATESTARS', 'ihatestars'],
  ['DETW', 'detw'],
  ['VESCARTES', 'vescartes'],
  ['SMALL TOWN KID', 'small town kid', 'smalltownkid'],
  ['FEELINGLESS', 'feelingless'],
  ['CSONLINE', 'csonline'],
  ['COMPLETE99', 'complete99'],
  ['STAWJN', 'stawjn'],
  ['TRYTHM CLUB', 'trythm club', 'trythmclub'],
  ['ALICE AUAA', 'alice auaa'],
  ['SMOKEDOPE2016', 'smokedope2016'],
  ['SUNINWAVE', 'suninwave'],
  ['HELIPORT', 'heliport'],
  ['FIVEKOH', 'fivekoh', 'fivek0h'],
  ['WHOOWAP', 'whoowap'],
  ['H1C', 'h1c'],
  ['TYPE 2', 'type 2', 'type2'],
  ['BLACK PEACE NOW', 'black peace now', 'bpn'],
  ['1C34', '1c34'],
  ['ETHERIA', 'etheria'],
  ['PCCVISION', 'pccvision'],
  ['SICK IT RAIN', 'sick it rain'],
  ['UCANTBELIKEME', 'ucantbelikeme'],
  ['SECONART', 'seconart'],
  ['20471120', '20471120', 'hyoma'],
  ['BEAUTY:BEAST', 'beauty:beast', 'beauty beast', 'beauty;beast', 'b:b'],
  ['CHAI', 'chai'],
  ['VAMHRT', 'vamhrt', 'vmhr'],
  ['DUALPERSONALITY', 'dualpersonality'],
  ['LCE', 'lce'],
  ['4AM', '4am'],
  ['424', '424', 'fourtwofour'],
  ['YOUNGCAKEMOD', 'youngcakemod'],
  ['FROM THE STREET', 'from the street'],
  ['HUMAN VOICES', 'human voices'],
  ['HUMAN REGISTER', 'human register'],
  ['CUTSOME', 'cutsome'],
  ['CINDER VEIN', 'cinder vein', 'cindervein'],
  ['INFRINGEMENTS', 'infringements'],
  ['KARMANISTIC', 'karmanistic'],
  ['FAKEMINK', 'fakemink'],
  ['BLEOOD', 'bleood'],
  ['DRAGONUNION', 'dragonunion'],
  ['SMILEANDSAD', 'smileandsad'],
  ['ARGUE CULTURE', 'argue culture'],
  ['CARTOON BOX', 'cartoon box', 'cartoonbox'],
  ['YOUWILLKNOW', 'youwillknow'],
  ['INTOWANG', 'intowang'],
  ['DEADENDKIDS', 'deadendkids'],
  ['KMRII', 'kmrii'],
  ['GOJOYINN', 'gojoyinn', 'gojoyjinni'],
  ['REBEL WAVE', 'rebel wave'],
  ['DROLAND MILLER', 'droland miller', 'drolland miller'],
  ['HISIDEA', 'hisidea'],
  ['HOOD BY AIR', 'hood by air', 'hba'],
  ['BIZZCUT', 'bizzcut'],
  ['VAKA', 'vaka'],
  ['RECOMBINATION', 'recombination'],
  ['ANONYM', 'anonym'],
  ['KANKAN', 'kankan'],
  ['CHEROMANI', 'cheromani'],
  ['EODUP', 'eodup'],
  ['FVVKSASNSS', 'fvvksasnss'],
  ['ROARINGWILD', 'roaringwild', 'roaring wild'],
  ['COVERNAT', 'covernat'],
  ['CHAUNK', 'chaunk'],
  ['NOXVEIN', 'noxvein'],
  ['FLYERRER', 'flyerrer'],
  ['AUTUMNWIND', 'autumnwind', 'autumn wind'],
  ['ABCBUFUT', 'abcbufut'],
  ['TRIANGLE PROJECT', 'triangle project'],
  ['FRKM', 'frkm'],
  ['ASTT', 'astt'],
  ['NUTO', 'nuto'],
  ['DKNT', 'dknt'],
  ['7SEVEN1', '7seven1'],
  ['4UREYEZ', '4ureyez'],
  ['HCW', 'hcw', 'heavencanwait', 'heaven can wait'],
  ['FEAR4FREE', 'fear4free'],
  ['XREPEAT', 'xrepeat'],
  ['TAILANG', 'tailang'],
  ['SHARKCOLOR', 'sharkcolor'],
  ['GUNDA', 'gunda'],
  ['SERAPH', 'seraph'],
  ['FOURTH3EX', 'fourth3ex'],
  ['FORGETRAVEN', 'forgetraven'],
  ['MOOPIE', 'moopie'],
  ['NIGHT LAB', 'night lab'],
  ['SNAPLOOK', 'snaplook'],
  // Under IG BRANDS or JAPANESE BRANDS (see IG_LABELS and JAPANESE_LABELS)
  ['MOWALOLA', 'mowalola'],
  ['R13', 'r13'],
  ['PALM HOLLYWOOD', 'palm hollywood'],
  ['ANONYMOUS CLUB', 'anonymous club'],
  ['ALEXANDER DIGENOVA', 'alexander digenova'],
  ['SKYLRK', 'skylrk'],
  ['JOSHUA JAMAL', 'joshua jamal'],
  ['JUDDA', 'judda'],
  ['NULLUS', 'nullus'],
  ['WEST COAST CHOPPERS', 'west coast choppers'],
  ['SWEAR LONDON', 'swear london'],
  ['ALICE HOLLYWOOD', 'alice hollywood'],
  ['PROTOCOL INDEX', 'protocol index'],
  ['ENDLESS DENIM', 'endless denim'],
  ['ROCK REVIVAL', 'rock revival'],
  ['POLAR', 'polar big boy'],
  ['UP IN FLAMES', 'up in flames'],
  ['GARMS AFFILIATED', 'garms affiliated'],
  ['WERKSTATT MUNCHEN', 'werkstatt munchen'],
  ['MA+', 'ma+'],
  ['POST ARCHIVE FACTION', 'post archive faction'],
  ['CHRISTOPHER NEMETH', 'christopher nemeth'],
  ['JIEDA', 'jieda'],
  ['THE OLD CURIOSITY SHOP', 'the old curiosity shop'],
]

/**
 * Labels in LABELS that keep a brand chip of their own instead of going under
 * ASIAN BRANDS: column F files them as IG BRANDS or JAPANESE (those groups
 * have their own chip already), or they are not Asian.
 */
const OWN_CHIP = new Set([
  // Japanese, also under JAPANESE BRANDS (JAPANESE_BOTH in lib/data.ts)
  'BEAUTY:BEAST',
  // American
  '424', 'HOOD BY AIR',
])

/** The brand chip that gathers Japanese labels (see STYLE_BRANDS in lib/data.ts). */
export const JAPANESE_BRANDS = 'JAPANESE BRANDS'

/**
 * Japanese labels shown under the JAPANESE BRANDS chip instead of a chip each
 * (badre's rule, 20 Dec 2026). They keep their name in `label`. The bigger
 * ones that keep their own chip as well are JAPANESE_BOTH in lib/data.ts.
 */
const JAPANESE_LABELS = new Set([
  'ALICE AUAA', '20471120', 'NE-NET', 'KMRII', 'BLACK PEACE NOW', 'NUTO', 'GUNDA', 'SHARE SPIRIT',
  'BLACKMEANS', 'H.NAOTO', 'COMME DES GARCONS', 'JUNYA WATANABE', 'YOHJI YAMAMOTO', 'JULIUS',
  'THE SOLOIST', 'KAPITAL', 'MASTERMIND JAPAN', 'HUMAN MADE', 'MIHARA YASUHIRO', 'NEIGHBORHOOD',
  'VISVIM', 'JIEDA', 'THE OLD CURIOSITY SHOP',
])

/** The one brand chip for small Instagram labels (badre's rule, 20 Dec 2026). */
export const IG_BRANDS = 'IG BRANDS'

/**
 * Labels shown under the IG BRANDS chip instead of a chip each. They keep
 * their name in `label`, like the Asian labels below.
 */
const IG_LABELS = new Set([
  'FYREDWRLD', 'PEACE IN WAR', 'NO FAITH STUDIOS', 'VESCARTES', 'IHATESTARS', 'FIVEKOH',
  'JADED LONDON', 'GRAILZ', 'DROLAND MILLER', 'HCW', 'FORGETRAVEN', 'STERLING RUBY',
  'WHO DECIDES WAR', 'BRAVEST STUDIOS', 'ERL', 'SP5DER', 'HELLSTAR', 'CORTEIZ',
  'YORI SPORT', 'GREER STREET', 'FROM THE STREET', 'REVENGE',
  'MOWALOLA', 'R13', 'PALM HOLLYWOOD', 'ANONYMOUS CLUB', 'ALEXANDER DIGENOVA', 'SKYLRK',
  'JOSHUA JAMAL', 'JUDDA', 'NULLUS', 'WEST COAST CHOPPERS', 'SWEAR LONDON', 'ALICE HOLLYWOOD',
  'PROTOCOL INDEX', 'ENDLESS DENIM', 'ROCK REVIVAL', 'POLAR', 'UP IN FLAMES', 'GARMS AFFILIATED',
  'WERKSTATT MUNCHEN', 'MA+', 'POST ARCHIVE FACTION', 'CHRISTOPHER NEMETH',
  'KTWO', 'AKIMBO',
])

/** Names in LABELS that are really music merch: filed under the MERCH chip. */
const MERCH_LABELS = new Set(['1C34', 'FAKEMINK', 'DKNT', 'BLEOOD', 'KANKAN', 'VLONE'])

/** Anime names that are not brands: filed under the ANIME MERCH chip. */
const ANIME_LABELS = new Set(['HATSUNE MIKU', 'DRAGON BALL', 'CHAINSAW MAN'])

/** The one brand chip for small Asian labels (badre's rule, 20 Dec 2026). */
export const ASIAN_BRANDS = 'ASIAN BRANDS'

/**
 * Labels shown under the ASIAN BRANDS chip instead of a chip each: every
 * label above except the ones listed just before, plus Asian names in BRANDS.
 * A new line in LABELS lands here by default.
 */
const ASIAN_LABELS = new Set([
  ...LABELS.map(([name]) => name).filter(
    (name) =>
      !OWN_CHIP.has(name) &&
      !IG_LABELS.has(name) &&
      !JAPANESE_LABELS.has(name) &&
      !MERCH_LABELS.has(name),
  ),
  'THUG CLUB',
])

/** Items whose title names no brand; recognised from their photo. Exact sheet titles. */
const TITLE_BRANDS: Record<string, string> = {
  'up short Logo Jorts - Indigo': 'UP IN FLAMES',
  'ADisel Studded High Top Sneakers': 'ADIDAS',
  'SAINT FRIENDS SHIRT': 'SAINT MXXXXXX',
  'vintage okl': 'OAKLEY',
  'FW15 Brown Mountain Cropped Slim Wizard Hoodie': 'RICK OWENS',
  '(BEST) DOUBLE SKULL WHITE SWEATPANTS 1:1': 'NUMBER (N)INE',
  'YL vintage long sleeve': 'SAINT LAURENT',
  'vintage YL polo (2 COLORS)': 'SAINT LAURENT',
  'Yellow vintage N polo': 'NIKE',
  'OTHER Cub3d': 'GUCCI',
  'Cub3d': 'GUCCI',
  'Arti oversized short-sleeve T-shirt (14 colors)': 'ARTIEMASTER',
  '26Fall Nikita Boxy Longsleeve & T-Shirt': 'ANN DEMEULEMEESTER',
  'Waffle-Lined 1996 Slogan Print Boxy Zip Hoodie': 'ACNE STUDIOS',
  'Heavyweight Crest Tracksuit - England Exclusive': 'DRAGONUNION',
  'Heavyweight Crest Tracksuit - Italy Exclusive': 'DRAGONUNION',
  'Heavyweight Crest Tracksuit - Japan Exclusive': 'DRAGONUNION',
  'Heavyweight Crest Tracksuit - France Exclusive': 'DRAGONUNION',
  'Heavyweight Crest Tracksuit - Brazil Exclusive': 'DRAGONUNION',
}

/** Items column F files under another brand than the one their title names. Exact sheet titles. */
const COLUMN_F_FIXES: Record<string, string> = {
  'Ripped Denim Rick Owens Ramones': 'RICK OWENS',
  'RIck Owens Grinch Geos': 'RICK OWENS',
  'BALMAIN Homme 14FW Leather Biker': 'BALMAIN',
  'Ann Demeulemeester Waxed Jacket (Pre-sale)': 'ANN DEMEULEMEESTER',
}

/** Artists and bands: an unbranded item naming one goes under MERCH. */
const ARTIST_RE =
  /(?<![a-z0-9])(travis scott|playboi ?carti|osamason|nettspend|ken carson|vultures|donda|iammusic|opium yvl|kanye|my bloody valentine|mass of the fermenting dregs|bladee|drain gang|yung lean)(?![a-z0-9])/

/** Series and characters: an unbranded item naming one goes under ANIME MERCH. */
const ANIME_RE =
  /(?<![a-z0-9])(one piece|demon slayer|jujutsu kaisen|naruto|spy x family|genshin impact|nendoroid|evangelion|lucky star|apothecary diaries|chiikawa|digimon|beyblades?|final fantasy|devil may cry|mewtwo|jstars|kof|nana shirt|code geass|nachoneko|rilakkuma|castle in the sky)(?![a-z0-9])/

/** Sellers that only sell music and film merch. */
const MERCH_SELLERS = new Set(['SAMPLEROOM'])

export type BrandStyle = { brand: string; style: string; category?: string }

/** Lowercase, accents removed, curly quotes straightened. */
function fold(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2018\u2019\u00b4`]/g, "'")
    .toLowerCase()
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const ALIAS_TO_BRAND = new Map<string, string>()
const LABEL_NAMES = new Set(LABELS.map(([name]) => name))
for (const [name, ...aliases] of [...BRANDS, ...LABELS]) {
  for (const alias of [name, ...aliases]) ALIAS_TO_BRAND.set(fold(alias), name)
}

/** Aliases too short or common to trust inside a title (only whole cells). */
const CELL_ONLY = new Set(['ro', 'rick', 'chrome', 'ch', 'rl', 'revenge', 'jpg', 'c.e', 'dunk', 'samba'])

// One regex for every alias, longest first so "dior homme" wins over "dior".
// The leftmost match in the title wins ("Nike x Stussy" -> NIKE).
const TITLE_RE = new RegExp(
  `(?<![a-z0-9])(${Array.from(ALIAS_TO_BRAND.keys())
    .filter((a) => !CELL_ONLY.has(a))
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join('|')})(?![a-z0-9])`,
)

/** A brand typed in a sheet cell, merged with its known spelling. */
function brandFromCell(cell: string): string {
  const value = cell.replace(/\s+/g, ' ').trim()
  if (!value) return ''
  return ALIAS_TO_BRAND.get(fold(value)) ?? value.toUpperCase()
}

// Those short aliases still count when the title starts with them ("CHE REST IN BASS MERCH").
const START_RE = new RegExp(`^(${Array.from(CELL_ONLY).map(escape).join('|')})(?![a-z0-9])`)

/** The first known brand named in a title, or ''. Short label names ("VET", "nofaith") count. */
export function brandFromTitle(title: string): string {
  if (Object.hasOwn(TITLE_BRANDS, title)) return TITLE_BRANDS[title]
  const folded = fold(EXACT_TITLES[title] ?? spellOutLabel(title))
    // "Undercover21Aw" → "undercover 21aw"
    .replace(/(?<=[a-z])(?=\d{2}(?:ss|aw|fw)\b)/g, ' ')
    .trim()
  const match = TITLE_RE.exec(folded) ?? START_RE.exec(folded)
  return match ? (ALIAS_TO_BRAND.get(match[1]) ?? '') : ''
}

const BIG_BRAND_RE = new RegExp(
  `(?<![a-z0-9])(${BRANDS.flat()
    .map(fold)
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join('|')})(?![a-z0-9])`,
)

/** Whether a title names any brand of the BRANDS list anywhere, short nicknames ("RO") included. */
export function namesBigBrand(title: string): boolean {
  return BIG_BRAND_RE.test(fold(title))
}

/** Work out the brand and style of one sheet row. */
/**
 * Column F groups shown as a brand chip, not a style: every item in them is
 * filed under that name in the Brand row (a real_brand field would still win).
 */
const BRAND_GROUPS = new Set(['MERCH', 'ANIME MERCH', 'FOOTBALL MERCH'])

/**
 * Column F groups that are really a kind of product: the item goes in that
 * Category chip (instead of column E) and gets no style.
 */
const CATEGORY_GROUPS = new Set(['ROOM DECOR', 'TCG'])

export function brandAndStyle(title: string, columnF: string, realBrand: string): BrandStyle {
  const f = (COLUMN_F_FIXES[title] ?? columnF).replace(/\s+/g, ' ').trim().toUpperCase()
  if (BRAND_GROUPS.has(f)) return { brand: brandFromCell(realBrand) || f, style: '' }
  if (CATEGORY_GROUPS.has(f))
    return { brand: brandFromCell(realBrand) || brandFromTitle(title), style: '', category: f }
  const isStyle = f === '' || f in STYLE_GROUPS
  const style = isStyle ? (STYLE_GROUPS[f] ?? '') : ''
  const brand = brandFromCell(realBrand) || (isStyle ? '' : brandFromCell(f)) || brandFromTitle(title)
  return { brand, style }
}

/**
 * Style for an item whose column F has no style group: the brand's usual
 * style. Column F always wins; this only fills the gaps.
 */
const BRAND_STYLE: Record<string, string> = {
  // Archive / avant-garde designers
  'RICK OWENS': 'ARCHIVE',
  'MAISON MARGIELA': 'ARCHIVE',
  'CHROME HEARTS': 'ARCHIVE',
  BALENCIAGA: 'ARCHIVE',
  DIOR: 'ARCHIVE',
  GUCCI: 'ARCHIVE',
  VETEMENTS: 'ARCHIVE',
  'RAF SIMONS': 'ARCHIVE',
  UNDERCOVER: 'ARCHIVE',
  'COMME DES GARCONS': 'ARCHIVE',
  'JUNYA WATANABE': 'ARCHIVE',
  'HELMUT LANG': 'ARCHIVE',
  GIVENCHY: 'ARCHIVE',
  'SAINT LAURENT': 'ARCHIVE',
  CELINE: 'ARCHIVE',
  AMIRI: 'ARCHIVE',
  '424': 'ARCHIVE',
  'HOOD BY AIR': 'ARCHIVE',
  'CAROL CHRISTIAN POELL': 'ARCHIVE',
  ALYX: 'ARCHIVE',
  DIESEL: 'ARCHIVE',
  'HELIOT EMIL': 'ARCHIVE',
  MAGLIANO: 'ARCHIVE',
  'ARTE ANTWERP': 'ARCHIVE',
  // Luxury
  ERD: 'LUXURY',
  PRADA: 'LUXURY',
  'LOUIS VUITTON': 'LUXURY',
  MONCLER: 'LUXURY',
  'CANADA GOOSE': 'LUXURY',
  'RALPH LAUREN': 'LUXURY',
  'MARTINE ROSE': 'LUXURY',
  'OUR LEGACY': 'LUXURY',
  LEMAIRE: 'LUXURY',
  MARNI: 'LUXURY',
  EVISU: 'LUXURY',
  // Japanese
  'VIVIENNE WESTWOOD': 'JAPANESE',
  BAPE: 'JAPANESE',
  'HUMAN MADE': 'JAPANESE',
  'MASTERMIND JAPAN': 'JAPANESE',
  'MIHARA YASUHIRO': 'JAPANESE',
  'BLACK PEACE NOW': 'JAPANESE',
  LGB: 'JAPANESE',
  // Asian labels sold outside Taobao / Weidian
  'THUG CLUB': 'ASIAN BRANDS',
  // IG brands
  FYREDWRLD: 'IG BRANDS',
  GRAILZ: 'IG BRANDS',
  'NO FAITH STUDIOS': 'IG BRANDS',
  KTWO: 'IG BRANDS',
  AKIMBO: 'IG BRANDS',
}

/** A brand with this many items or fewer goes under the OTHER brand chip. */
const SMALL_BRAND_MAX = 2

/** Brand chips that are groups themselves: never moved to OTHER, however small. */
const GROUP_CHIPS = new Set([JAPANESE_BRANDS, IG_BRANDS, ASIAN_BRANDS, ...BRAND_GROUPS])

/** Style chip for items that end up with no style at all. */
export const OTHER_STYLE = 'OTHER'

/** The Taobao / Weidian shop an item comes from, read from its photo link. */
function shopOf(image: string): string {
  const match = /wdseller(\d+)/.exec(image) ?? /alicdn\.com\/(?:bao\/uploaded\/)?i\d\/(\d+)\//.exec(image)
  return match ? match[1] : ''
}

/**
 * Server-side step before cleanCatalogue: give every raw sheet row its final
 * brand and style, so the browser never needs this dictionary.
 */
export function applyBrands(raw: unknown): unknown {
  if (!Array.isArray(raw)) return raw
  const text = (v: unknown) =>
    String(v ?? '')
      .replace(/\s+/g, ' ')
      .trim()
  const rows = raw.map((row): Record<string, unknown> & BrandStyle => {
    const r = (row ?? {}) as Record<string, unknown>
    const realBrand = text(r.real_brand ?? r.realBrand ?? r['real brand'])
    return {
      ...r,
      category: fixCategory(text(r.title), text(r.category)),
      ...brandAndStyle(text(r.title), text(r.brand), realBrand),
    }
  })

  // Shop of origin: a shop whose known items are all one small label (2+),
  // gives that label to its items whose title names no brand.
  const shopBrands = new Map<string, Map<string, number>>()
  for (const r of rows) {
    const shop = shopOf(text(r.image))
    if (!shop || !r.brand) continue
    const counts = shopBrands.get(shop) ?? new Map<string, number>()
    counts.set(r.brand, (counts.get(r.brand) ?? 0) + 1)
    shopBrands.set(shop, counts)
  }
  for (const r of rows) {
    if (r.brand) continue
    const counts = shopBrands.get(shopOf(text(r.image)))
    if (!counts || counts.size !== 1) continue
    const [[brand, n]] = Array.from(counts)
    if (n >= 2 && LABEL_NAMES.has(brand)) r.brand = brand
  }

  // Music and anime merch without a brand of its own.
  for (const r of rows) {
    if (r.brand || r.style) continue
    const title = fold(text(r.title))
    if (MERCH_SELLERS.has(text(r.seller).toUpperCase()) || ARTIST_RE.test(title)) r.brand = 'MERCH'
    else if (ANIME_RE.test(title)) r.brand = 'ANIME MERCH'
  }

  // Unbranded JAPANESE / IG BRANDS items are filed under that group's brand
  // chip (see STYLE_BRANDS in lib/data.ts), so they show a brand on their page.
  for (const r of rows) {
    if (r.brand) continue
    if (r.style === 'JAPANESE') r.brand = 'JAPANESE BRANDS'
    else if (r.style === 'IG BRANDS') r.brand = 'IG BRANDS'
  }

  // Style gaps: the brand's usual style (BRAND_STYLE), else the style most of
  // that brand's own items have in column F, else ASIAN BRANDS for a small
  // Taobao / Weidian label, else OTHER, so every item has a style chip.
  const usual = new Map<string, Map<string, number>>()
  for (const r of rows) {
    if (!r.brand || !r.style) continue
    const counts = usual.get(r.brand) ?? new Map<string, number>()
    counts.set(r.style, (counts.get(r.style) ?? 0) + 1)
    usual.set(r.brand, counts)
  }
  const mostlyOne = (brand: string): string => {
    const counts = usual.get(brand)
    if (!counts) return ''
    const total = Array.from(counts.values()).reduce((a, b) => a + b, 0)
    const [style, n] = Array.from(counts).sort((a, b) => b[1] - a[1])[0]
    return n >= 2 && n / total >= 0.75 ? style : ''
  }
  for (const r of rows) {
    if (r.style) continue
    r.style =
      (r.brand && (BRAND_STYLE[r.brand] || mostlyOne(r.brand) || (LABEL_NAMES.has(r.brand) ? 'ASIAN BRANDS' : ''))) ||
      OTHER_STYLE
  }

  // Chip regrouping (after styles, so each label still gets its usual style):
  // small Asian / Instagram / Japanese labels go under one group chip
  // and keep their name in `label`; music merch goes under MERCH; unbranded ASIAN BRANDS items join
  // the ASIAN BRANDS chip like JAPANESE / IG BRANDS above.
  for (const r of rows as (Record<string, unknown> & BrandStyle & { label?: string })[]) {
    const title = text(r.title)
    // A Converse collab counts as the other brand ("Converse x The Soloist").
    if (r.brand === 'CONVERSE') r.brand = brandFromTitle(title.replace(/converse/gi, '')) || r.brand
    // "Fear of God inspired" pieces are not Fear of God.
    if (r.brand === 'FEAR OF GOD' && /inspired/i.test(title)) r.brand = ''
    if (ANIME_LABELS.has(r.brand)) {
      r.brand = 'ANIME MERCH'
      r.style = OTHER_STYLE
    } else if (MERCH_LABELS.has(r.brand)) {
      r.brand = 'MERCH'
      r.style = OTHER_STYLE
    } else if (JAPANESE_LABELS.has(r.brand)) {
      r.label = r.brand
      r.brand = JAPANESE_BRANDS
    } else if (IG_LABELS.has(r.brand)) {
      r.label = r.brand
      r.brand = IG_BRANDS
      if (r.style === OTHER_STYLE) r.style = 'IG BRANDS'
    } else if (ASIAN_LABELS.has(r.brand)) {
      r.label = r.brand
      r.brand = ASIAN_BRANDS
    } else if (!r.brand && r.style === 'ASIAN BRANDS') {
      r.brand = ASIAN_BRANDS
    }
  }

  // OTHER chip (badre's rule, 31 Dec 2026): items without a brand, and brands
  // with only 1 or 2 items, which keep their name in `label`. A brand gets its
  // own chip back by itself once a third item is added.
  const sizes = new Map<string, number>()
  for (const r of rows) sizes.set(r.brand, (sizes.get(r.brand) ?? 0) + 1)
  for (const r of rows as (BrandStyle & { label?: string })[]) {
    if (r.brand && (GROUP_CHIPS.has(r.brand) || sizes.get(r.brand)! > SMALL_BRAND_MAX)) continue
    if (r.brand) r.label = r.brand
    r.brand = OTHER_BRAND
  }
  return rows
}
