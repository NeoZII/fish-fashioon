// Every word the tool shows. To add a language, copy `en`, translate the values and add it to ALL.
// {n} and the like are filled in. Where a number changes the words, add .one, .few, .many or .other.
const en = {
  'title': 'Fit builder', 'home': 'Fashion Sea',
  'mode.free': 'Free build', 'mode.budget': 'Under $150', 'mode.lock': 'Piece of the day',
  'pane.clothes': 'Clothes', 'pane.look': 'Look', 'pane.video': 'Video',
  'slot.outer': 'Jackets', 'slot.top': 'Tops', 'slot.bottom': 'Trousers', 'slot.shoes': 'Shoes', 'slot.head': 'Hats', 'slot.extra': 'Extras', 'slot.own': 'Yours',
  'sh.none': 'None', 'sh.soft': 'Soft', 'sh.lifted': 'Lifted', 'sh.hard': 'Hard', 'sh.long': 'Long', 'sh.cast': 'Cast', 'sh.glow': 'Glow', 'sh.sticker': 'Sticker',
  'arr.collage': 'Collage', 'arr.worn': 'Worn', 'arr.grid': 'Grid', 'arr.scatter': 'Scatter',
  'm.pop': 'Pop in', 'm.drop': 'Drop', 'm.slide': 'Slide', 'm.zoom': 'Zoom', 'm.cut': 'Cut', 'm.whip': 'Whip pan', 'm.flip': 'Flipbook', 'm.layers': 'Layer by layer',
  // Board
  'start': 'Pick a piece to start', 'undo': 'Undo', 'redo': 'Redo', 'clear': 'Clear', 'flip': 'Flip', 'front': 'Front', 'back': 'Back', 'reset': 'Reset', 'remove': 'Remove',
  'grip': 'Drag to resize and turn', 'keys': '{t}. Arrows move, plus and minus resize, brackets turn, Delete removes', 'bg': 'Background {c}',
  // Clothes
  'find': 'Search', 'price.any': 'Price', 'price.low': 'Under $30', 'price.mid': '$30 to $60', 'price.high': 'Over $60', 'price.left': 'Fits budget', 'price.label': 'Price',
  'hue.k': 'Black', 'hue.g': 'Grey', 'hue.w': 'White', 'hue.b': 'Blue', 'hue.c': 'Other colours',
  'nothing': 'Nothing here matches.', 'elsewhere': 'See {n} in {s}', 'unfilter': 'Clear filters', 'shoesSoon': 'More shoes dropping soon', 'week': 'This week', 'weekNew': 'New picks every Monday', 'seeAll': 'See all {n}', 'theRest': 'Everything else', 'addPhoto': 'Add photo', 'ownClothes': 'Your own clothes', 'plain': 'Plain background', 'yours': 'Yours', 'yourPiece': 'Your piece', 'badPhoto': 'That photo could not be opened',
  // Bottom bar
  'pieces.one': '{n} piece', 'pieces.other': '{n} pieces', 'asOf': 'Prices as of {d}', 'over': '{m} over budget', 'left': '{m} left', 'today': 'Today: {t}', 'shuffle': 'Shuffle', 'finish': 'Finish',
  'fits.one': '{n} fit', 'fits.other': '{n} fits', 'seconds': '{n} seconds', 'play': 'Play', 'stop': 'Stop', 'make': 'Make video', 'cancel': 'Cancel', 'making': 'Keep this page open', 'cancelled': 'Cancelled', 'noVideo': 'This browser could not make the video. Try the latest Chrome, Edge or Safari.',
  // Look and video panels
  'h.shadow': 'Shadow', 'strength': 'Strength', 'size': 'Size', 'direction': 'Direction', 'colour': 'Colour', 'h.bg': 'Background', 'gradient': 'Gradient', 'none': 'None', 'photo': 'Your photo', 'anyColour': 'Any background colour',
  'h.ratio': 'Picture size', 'h.arrange': 'Arrange', 'h.text': 'Text', 'nameThis': 'Name this fit', 'x.name': 'Name', 'x.total': 'Total price', 'x.tags': 'Price on each piece', 'x.mark': 'Made using fashionsea',
  'h.fits': 'Fits in the video', 'moveLeft': 'Move left', 'moveRight': 'Move right', 'sameLook': 'Same look on all', 'newFit': 'New fit', 'fitN': 'Fit {n}', 'h.motion': 'Motion', 'perFit': 'Per fit', 'h.quality': 'Size and quality', 'r.916': 'TikTok, Reels 9:16', 'fps': '{n} fps', 'x.card': 'End card', 'x.zone': 'Show app buttons', 'more': 'Show more options',
  // Finished
  'nameFit': 'Name your fit', 'total': 'Total', 'noBg': 'Without background', 'send': 'Send to Discord', 'savePic': 'Save picture', 'sharePic': 'Share picture', 'copyPic': 'Copy picture', 'copyLink': 'Copy link', 'keepEditing': 'Keep editing', 'saveShare': 'Save or share', 'yourFit': 'Your finished fit',
  'postIt': 'Post it in #fit-builder on the', 'theDiscord': 'Fashion Sea Discord', 'notice': 'Prices as of {d}. The shop page has the real one.',
  'missing': 'A piece did not load. Check your connection, then open this again.', 'saved': 'Saved to your downloads.', 'copied': 'Copied. Paste it in Discord with Ctrl+V.', 'noCopy': 'Copying did not work here. Use Save picture.', 'linkCopied': 'Link copied. Whoever opens it can make their own version.',
  'picDone': 'Saved. Now show it off.', 'vidDone': 'Your video is ready', 'vidInfo': '{w} × {h}, {f} fps, {mb} MB. Add your sound in TikTok, Reels or your editor.', 'saveVid': 'Save video', 'shareVid': 'Share video',
  'plug.more': 'Make more fits at', 'plug.join': 'Join {n} people on Discord', 'join': 'Join',
  // Someone else's fit
  'remix': 'Remixing {t}. Change anything.', 'remixGone.one': '{n} piece has left the catalogue.', 'remixGone.other': '{n} pieces have left the catalogue.', 'built': 'Built on Fashion Sea', 'badLink': 'That link is not complete. Start with this fit instead.', 'close': 'Close', 'shareText': 'Remix my fit',
  // Printed on pictures and videos
  'untitled': 'Untitled', 'made': 'made using', 'card.title': 'Build yours free', 'card.link': 'Link in bio',
};
const ALL = {en};
export let lang = 'en';
export function speak(code) { const c = String(code || '').slice(0, 2).toLowerCase(); lang = Object.hasOwn(ALL, c) ? c : 'en'; }
try { speak(new URLSearchParams(location.search).get('lang') || navigator.language); } catch {}
export function t(key, v = {}) {
  const D = ALL[lang]; let s = D[key]; if (s === undefined && v.n !== undefined) { const rule = new Intl.PluralRules(lang).select(v.n); s = D[`${key}.${rule}`] ?? D[key + '.other']; }
  return (s ?? en[key] ?? en[key + '.other'] ?? key).replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
}
// The page is written in English. Other languages are put in here.
export function translate(root) {
  if (lang === 'en') return; document.documentElement.lang = lang;
  for (const e of root.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t); for (const e of root.querySelectorAll('[data-t-label]')) e.setAttribute('aria-label', t(e.dataset.tLabel)); for (const e of root.querySelectorAll('[data-t-hint]')) e.placeholder = t(e.dataset.tHint);
}
