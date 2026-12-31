// A caption that is ready to paste. Hashtags: five at most, TikTok and Instagram ignore or refuse more.
import {titleOf} from './opening.js';
import {isBit} from './fit.js';
const ASK = ['Which one are you wearing?', 'Be honest, 1 to 10?', 'Which one goes hardest?', 'Tell me what to build next.', 'Save this for later.', 'Would you wear this?', 'Tag someone who would wear this.', 'Comment your favourite.'];
const TAGS = [[/leather/i, 'leatherjacket'], [/denim|jean/i, 'denim'], [/puffer|padded|fur/i, 'winteroutfit'], [/baggy|wide/i, 'baggyjeans'], [/hoodie|zip/i, 'streetwear']], LOOK = {gothic: 'grunge', bubble: 'y2k', serif: 'lookbook', heavy: 'streetwear', pixel: 'vintagestyle', marker: 'outfitinspo'};
export function write(st, sums, P, turn = 0, day = '') {
  const fits = st.fits.filter(f => f.items.some(i => !isBit(i.id))), pieces = fits.flatMap(f => f.items).map(i => P[i.id]).filter(p => p && p.s !== 'own' && !isBit(p.id)), head = st.open.on && titleOf(st, sums).trim() || (fits.length > 1 ? fits.length + ' fits' : 'Fit of the day');
  const list = fits.length < 2 || st.count === 'guess' ? '' : fits.map((f, n) => { const s = sums(f), own = f.items.some(i => P[i.id]?.s === 'own'); return ([st.format === 'rank' ? '#' + (fits.length - n) : '', f.L.cap].filter(Boolean).join(' ') || 'Fit ' + (n + 1)) + (s && !own ? ': $' + Math.round(s) : ''); }).join('\n');
  const seen = TAGS.map(([q, tag]) => [pieces.filter(p => q.test(p.t)).length, tag]).filter(x => x[0] > 1).sort((a, b) => b[0] - a[0]).map(x => x[1]), tags = [...new Set(['fashionsea', 'outfitideas', ...(LOOK[st.face] ? [LOOK[st.face]] : []), ...seen, 'fitcheck', 'ootd'])].slice(0, 5);
  const ask = /\?$/.test(head) ? ['Tell me in the comments.', 'Save this for later.', 'I read every comment.'][turn % 3] : ASK[turn % ASK.length]; const priced = list.includes('$') || /\$\s?\d/.test(head);
  return [head, list + (priced && day ? (list ? '\n' : '') + `Prices checked ${day}, shipping not included.` : ''), ask, 'Made using fashionsea.', tags.map(x => '#' + x).join(' ')].filter(Boolean).join('\n\n').replace(/\n\n(Made)/, '\n$1');
}
// People can type "3 fits under $100" themselves. Tell them when a fit costs more than that: gives {m: their limit, s: the dearest fit}, or null.
export function broken(st, sums) {
  const top = Math.max(0, ...st.fits.map(sums)), said = [st.open.on ? titleOf(st, sums) : '', ...st.fits.map(f => f.L.cap || '')].join('\n');
  const m = Math.min(...[...said.matchAll(/(?:under|below|less than|max|within|nothing over)\s*\$?\s?(\d+)\s*(?:\$|dollars?|bucks|usd)?/gi)].filter(x => /[$]|dollar|bucks|usd/i.test(x[0])).map(x => +x[1]));
  return top > m ? {m, s: Math.ceil(top)} : null;
}
