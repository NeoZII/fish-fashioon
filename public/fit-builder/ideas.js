// Ideas: a whole post from one tap, or from one sentence. Everything is worked out here from the names, colours and prices
// of the pieces, so it costs nothing and nothing somebody types leaves their device.
import {weekly} from './week.js';
const one = a => a[Math.random() * a.length | 0], LOUD = /leopard|camo|plaid|flame|floral|tie dye|zebra|snake|print|striped/i;
const COLD = /puffer|padded|fur|down|fleece|coat|knit|sweater|hoodie|beanie|ushanka|balaclava|scarf|gloves|boots|snow/i, WARM = /shorts|tank|tee|t-shirt|shirt|cap|belt|necklace|bracelet|chain|bag/i, HEAVY = /hoodie|sweat|knit|sweater|longsleeve|long sleeve|jacket|coat|zip|fleece|fur|wool|puffer/i;

// One outfit. rule: {max, hue, words, season, fixed: ids}. used: ids that other fits already wear. Gives ids, or null when nothing fits.
export function dress(all, rule = {}, used = new Set) {
  const {max = 1e9, hue, words = [], season, fixed = []} = rule, P = new Map(all.map(p => [p.id, p])), set = fixed.map(id => P.get(id)).filter(Boolean), week = new Set, hit = p => words.some(w => p.k.includes(w));
  const pools = {}; for (const s of ['bottom', 'top', 'outer', 'shoes', 'head', 'extra']) {
    let a = all.filter(p => p.s === s); weekly(a).forEach(p => week.add(p.id));
    if (hue) { const strict = a.filter(p => p.c === hue), loose = a.filter(p => p.c.includes(hue)); a = strict.length > 3 ? strict : loose.length > 1 ? loose : s === 'shoes' ? a : []; }
    if (season === 'warm') { a = s === 'outer' ? [] : s === 'top' ? a.filter(p => WARM.test(p.t) && !HEAVY.test(p.t)) : s === 'bottom' ? (x => x.length > 5 ? x : a)(a.filter(p => /short/i.test(p.t))) : s === 'extra' ? a.filter(p => WARM.test(p.t)) : s === 'head' ? a.filter(p => /cap/i.test(p.t)) : a; }
    if (season === 'cold' && ['outer', 'head'].includes(s)) { const x = a.filter(p => COLD.test(p.t)); if (x.length > 3) a = x; }
    pools[s] = a;
  }
  const hits = Object.fromEntries(Object.entries(pools).map(([s, a]) => [s, a.filter(hit)])), can = Object.keys(hits).filter(s => hits[s].length);
  let best = null, top = -1e9; const cheap = max < 150;
  for (let n = 0; n < 420; n++) {
    const lead = can.length ? one(can) : null, ids = [...set], has = s => ids.some(p => p.s === s);
    for (const s of ['bottom', 'top', 'shoes', 'outer', 'head', 'extra']) {
      if (has(s) || !pools[s].length) continue; const must = s === 'bottom' || s === 'top'; if (!must && s !== lead) { const odds = {shoes: cheap ? .75 : .97, outer: season === 'cold' ? .97 : cheap ? .3 : .72, head: cheap ? .45 : .7, extra: cheap ? .45 : .7}[s]; if (Math.random() > odds) continue; }
      ids.push(one(s === lead ? hits[s] : pools[s]));
    }
    const sum = ids.reduce((a, p) => a + p.p, 0); if (sum > max || !has('top') || !has('bottom') || (words.length && can.length && !ids.some(hit))) continue;
    // What goes together: at most one loud piece and one bright colour, few colours in all, nothing another fit already has
    const loud = ids.filter(p => LOUD.test(p.t)).length, bright = ids.filter(p => p.c.includes('c')).length, tones = new Set(ids.map(p => p.c[0])).size;
    const score = ids.length * 1.1 - Math.max(0, loud - 1) * 1.6 - Math.max(0, bright - 1) * 1.8 - Math.max(0, tones - 2) * 1.2 + (tones === 2 ? .8 : 0) + ids.filter(hit).length * .5 + ids.filter(p => week.has(p.id)).length * .12 - ids.filter(p => used.has(p.id) && !fixed.includes(p.id)).length * (cheap ? 1.4 : 4) + Math.random() * 1.6;
    if (score > top) { top = score; best = ids.map(p => p.id); }
  }
  return best;
}
// The least a full outfit like this costs, for when the wished price is too low
export function least(all, rule) { let a = null; for (const max of [40, 50, 60, 80, 100, 125, 150, 200, 250, 300, 400, 600]) if (dress(all, {...rule, max})) { a = max; break; } return a; }
// Another piece for the same spot that suits the rest
export function swap(all, id, others, {max = 1e9, seen = new Set} = {}) {
  const me = all.find(p => p.id === id); if (!me) return null; const rest = others.map(o => all.find(p => p.id === o)).filter(Boolean), tones = new Set(rest.map(p => p.c[0])), loud = rest.some(p => LOUD.test(p.t)), bright = rest.some(p => p.c.includes('c'));
  const a = all.filter(p => p.s === me.s && p.id !== id && p.p <= max && !others.includes(p.id)).map(p => [(tones.has(p.c[0]) ? 1.4 : 0) - (loud && LOUD.test(p.t) ? 1.6 : 0) - (bright && p.c.includes('c') ? 1.6 : 0) - (seen.has(p.id) ? 5 : 0) + Math.random() * 1.8, p.id]).sort((x, y) => y[0] - x[0]); return a[0]?.[1] || null;
}

const NUM = {a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10}, DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SKIP = new Set('all night date school party winter summer jacket rank edition style season wear a an and are at be best build by cold coldest day dollar dollars euro euros every fashion fashionsea fit fits for from get go good i ideas if in is it its less look looks make me more my no of on or out outfit outfits over people pov ready same something that the these this to top two type under up using vs warm way ways wear week what when which with x you your hot guess price one'.split(' '));
const STYLE = [[/y2k|2000s|mcbling|cyber/, 'y2k'], [/grunge|goth|punk|emo|metal|dark|archive|opium|avant/, 'grunge'], [/neon|rave|techno|club|party|night/, 'neon'], [/vhs|retro|90s|80s|tape|vintage/, 'tape'], [/old money|elegant|quiet|lookbook|classy|date|office|editorial/, 'lookbook'], [/scrapbook|cute|soft|cosy|cozy|school|study/, 'scrapbook'], [/street|hype|skate|drip|hard|baggy/, 'street'], [/clean|minimal|simple|basic/, 'clean']];
const HUES = [[/\bblack\b/, 'k'], [/\bgr[ea]y\b/, 'g'], [/\b(white|cream|beige)\b/, 'w'], [/\b(blue|navy)\b/, 'b'], [/\b(colou?rful|red|green|pink|brown|yellow|purple|orange)\b/, 'c']];
// Reads a sentence such as "5 all black fits under $200 for winter"
export function understand(text, all) {
  const s = ' ' + text.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').trim() + ' ', r = {text: text.trim().slice(0, 90), n: 3, words: []}; r.text = r.text.charAt(0).toUpperCase() + r.text.slice(1);
  const price = /(?:under|below|less than|max|maximum|within|budget of|for)\s*[$€£]\s?(\d{1,4})|(?:under|below|less than|max|maximum|within|budget of)\s*(\d{2,4})(?!\s*(?:fits|outfits|looks))|[$€£]\s?(\d{1,4})|(\d{1,4})\s?(?:dollars|bucks|usd|\$|€|euros?)/.exec(s); if (price) r.max = +(price[1] || price[2] || price[3] || price[4]);
  const many = /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:[a-z0-9-]+\s+){0,4}?(?:fits?|outfits?|looks?|ways|jackets?)\b/.exec(s) || /\btop\s+(\d{1,2})\b/.exec(s); if (many) r.n = Math.max(1, Math.min(10, NUM[many[1]] || +many[1] || 3)); else if (/\b(a|one|this|my) (?:[a-z0-9-]+ ){0,3}(fit|outfit|look)\b/.test(s)) r.n = 1;
  for (const [q, v] of HUES) if (q.test(s)) { r.hue = v; break; } for (const [q, v] of STYLE) if (q.test(s)) { r.style = v; break; }
  if (/winter|cold day|freezing|snow|christmas|december|january|february/.test(s)) r.season = 'cold'; else if (/summer|beach|heat|hot day|festival|holiday|vacation/.test(s)) r.season = 'warm';
  if (/this or that|\bvs\b|versus|which one|pick one|choose/.test(s)) { r.format = 'versus'; r.n = many ? Math.min(10, r.n + r.n % 2) : 4; } else if (/build|get ready|grwm|step by step|piece by piece/.test(s)) { r.format = 'build'; if (!many) r.n = 2; } else if (/\btop \d|rank|countdown/.test(s)) r.format = 'rank';
  if (/guess/.test(s)) r.count = 'guess'; if (/every day|of the week|week of|monday|7 days/.test(s) && !/fits? of the week/.test(s)) { r.n = 7; r.caps = DAYS; } if (/(one|1|same) jacket/.test(s)) { r.same = 'outer'; r.n = Math.max(2, many && !/^(one|1)$/.test(many[1]) ? r.n : +(/(\d+) ways/.exec(s)?.[1]) || 3); }
  for (const w of s.match(/[a-z0-9-]{3,}/g) || []) { if (SKIP.has(w) || NUM[w] || /^\d+$/.test(w) || HUES.some(([q]) => q.test(w))) continue; const x = w.replace(/(?<=[a-z]{3})s$/, ''); if (all.filter(p => p.k.includes(x)).length > 1 && !r.words.includes(x)) r.words.push(x); }
  r.words = r.words.slice(0, 4); return r;
}
// The cards. line is one of the ready openings in opening.js; without a style, each time brings another one.
export const IDEAS = {
  under: {n: 3, max: 100, line: 'under', style: 'street'}, black: {n: 3, hue: 'k', line: 'black', style: 'neon'}, versus: {n: 4, line: 'which', format: 'versus', style: 'clean'}, build: {n: 2, line: 'pov', format: 'build', style: 'lookbook'},
  guess: {n: 3, text: 'guess', count: 'guess', style: 'y2k'}, jacket: {n: 3, same: 'outer', line: 'oneJacket', style: 'scrapbook'}, winter: {n: 3, season: 'cold', line: 'coldDay', style: 'tape'}, grunge: {n: 4, words: ['distressed', 'washed', 'destroyed', 'studded', 'skull'], line: 'grunge', style: 'grunge'},
  rank: {n: 5, text: 'rank', format: 'rank', style: 'street'}, week: {n: 7, line: 'week', caps: DAYS, style: 'scrapbook'}, leather: {n: 3, words: ['leather'], text: 'leather', style: 'neon'}, denim: {n: 3, words: ['denim', 'jeans'], text: 'denim', style: 'lookbook'},
};
