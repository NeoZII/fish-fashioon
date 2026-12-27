// Every word the tool shows. To add a language, copy `en`, translate the values and add it to ALL.
// {n} and the like are filled in. Where a number changes the words, add .one, .few, .many or .other.
const en = {
  'title': 'Fit builder', 'home': 'Fashion Sea',
  'mode.free': 'Free build', 'mode.budget': 'Under $150', 'mode.lock': 'Piece of the day',
  'pane.clothes': 'Clothes', 'pane.look': 'Look', 'pane.add': 'Add', 'pane.video': 'Post',
  'slot.outer': 'Jackets', 'slot.top': 'Tops', 'slot.bottom': 'Trousers', 'slot.shoes': 'Shoes', 'slot.head': 'Hats', 'slot.extra': 'Extras', 'slot.own': 'Yours',
  'sh.none': 'None', 'sh.soft': 'Soft', 'sh.lifted': 'Lifted', 'sh.hard': 'Hard', 'sh.long': 'Long', 'sh.cast': 'Cast', 'sh.glow': 'Glow', 'sh.sticker': 'Sticker',
  'arr.collage': 'Collage', 'arr.worn': 'Worn', 'arr.grid': 'Grid', 'arr.scatter': 'Scatter',
  'm.pop': 'Pop in', 'm.drop': 'Drop', 'm.slide': 'Slide', 'm.zoom': 'Zoom', 'm.cut': 'Appear', 'm.flip': 'Flipbook', 'm.layers': 'Layer by layer', 'm.rise': 'Rise', 'm.spin': 'Spin in', 'm.fade': 'Fade in', 'm.stamp': 'Stamp', 'm.swing': 'Swing', 'm.burst': 'Burst', 'm.turn': 'Turn', 'm.glitch': 'Glitch', 'm.orbit': 'Orbit',
  'tr.flow': 'Flow', 'tr.cut': 'Hard cut', 'tr.fade': 'Fade', 'tr.push': 'Swipe left', 'tr.up': 'Swipe up', 'tr.cover': 'Cover', 'tr.whip': 'Whip pan', 'tr.zoom': 'Zoom through', 'tr.circle': 'Circle', 'tr.blinds': 'Blinds', 'tr.flash': 'Flash', 'tr.rip': 'Paper rip', 'tr.glitch': 'Glitch', 'tr.pixel': 'Pixels', 'tr.doors': 'Doors', 'tr.turn': 'Flip over', 'tr.spin': 'Spin away', 'tr.slices': 'Slices',
  // Board
  'start': 'Pick a piece to start', 'undo': 'Undo', 'redo': 'Redo', 'clear': 'Clear', 'flip': 'Flip', 'front': 'Front', 'back': 'Back', 'reset': 'Reset', 'remove': 'Remove',
  'grip': 'Drag to resize and turn', 'keys': '{t}. Arrows move, plus and minus resize, brackets turn, Delete removes', 'bg': 'Background {c}',
  // Clothes
  'find': 'Search', 'price.any': 'Price', 'price.low': 'Under $30', 'price.mid': '$30 to $60', 'price.high': 'Over $60', 'price.left': 'Fits budget', 'price.label': 'Price',
  'hue.k': 'Black', 'hue.g': 'Grey', 'hue.w': 'White', 'hue.b': 'Blue', 'hue.c': 'Other colours',
  'nothing': 'Nothing here matches.', 'elsewhere': 'See {n} in {s}', 'unfilter': 'Clear filters', 'shoesSoon': 'More shoes dropping soon', 'week': 'This week', 'weekNew': 'New picks every Monday', 'seeAll': 'See all {n}', 'theRest': 'Everything else', 'addPhoto': 'Add photo', 'ownClothes': 'Your own clothes', 'plain': 'Plain background', 'yours': 'Yours', 'yourPiece': 'Your piece', 'badPhoto': 'That photo could not be opened',
  // Bottom bar
  'pieces.one': '{n} piece', 'pieces.other': '{n} pieces', 'asOf': 'Prices as of {d}', 'over': '{m} over budget', 'left': '{m} left', 'today': 'Today: {t}', 'shuffle': 'Shuffle', 'finish': 'Finish',
  'fits.one': '{n} fit', 'fits.other': '{n} fits', 'seconds': '{n} seconds', 'play': 'Play', 'stop': 'Stop', 'make': 'Make video', 'makePics': 'Make pictures', 'nPics.one': '{n} picture', 'nPics.other': '{n} pictures', 'cancel': 'Cancel', 'making': 'Keep this page open', 'cancelled': 'Cancelled', 'noVideo': 'This browser could not make the video. Try the latest Chrome, Edge or Safari.',
  // Look and video panels
  'h.shadow': 'Shadow', 'strength': 'Strength', 'size': 'Size', 'direction': 'Direction', 'colour': 'Colour', 'h.bg': 'Background', 'gradient': 'Gradient', 'none': 'None', 'photo': 'Your photo', 'anyColour': 'Any background colour',
  'h.ratio': 'Picture size', 'h.arrange': 'Arrange', 'h.text': 'Text', 'nameThis': 'Name this fit', 'x.name': 'Name', 'x.total': 'Total price', 'x.tags': 'Price on each piece', 'x.mark': 'Made using fashionsea',
  'kind.video': 'Video', 'kind.pics': 'Separate pictures', 'h.fits': 'Your post', 'openTile': 'Opening', 'endTile': 'Ending', 'moveLeft': 'Move left', 'moveRight': 'Move right', 'sameLook': 'Same look on all', 'newFit': 'New fit', 'fitN': 'Fit {n}', 'h.edges': 'Opening and ending', 'edge.open': 'Opening', 'edge.end': 'Ending', 'on.open': 'Start with an opening', 'on.end': 'Close with an ending', 'openWrite': 'Write your own, or pick a line below', 'by.open': 'Add "using fashionsea"', 'by.end': 'Add fashionsea.online', 'h.oLook': 'What is behind the text', 'h.oFx': 'Text animation', 'stays': 'Stays for',
  'look.pieces': 'Clothes around it', 'look.cards': 'Fits as cards', 'look.over': 'Over the first fit', 'look.plain': 'Nothing', 'look.wall': 'Wall of words', 'fx.slam': 'Slam', 'fx.bounce': 'Bounce', 'fx.glitch': 'Glitch', 'fx.words': 'Word by word', 'fx.type': 'Typing', 'fx.still': 'None',
  'h.styles': 'Style in one tap', 'surprise': 'Surprise me', 'style.clean': 'Clean', 'style.grunge': 'Grunge', 'style.scrapbook': 'Scrapbook', 'style.y2k': 'Y2K', 'style.tape': 'VHS tape', 'style.street': 'Street', 'style.lookbook': 'Lookbook', 'style.neon': 'Neon',
  'h.type': 'Lettering', 'h.letters': 'Letter style', 'h.tint': 'Accent colour', 'f.clean': 'Clean', 'f.heavy': 'Heavy', 'f.bubble': 'Bubble', 'f.serif': 'Serif', 'f.marker': 'Marker', 'f.gothic': 'Gothic', 'f.pixel': 'Pixel', 'l.plain': 'Plain', 'l.box': 'Label', 'l.outline': 'Outline', 'l.glow': 'Glow', 'l.deep': '3D',
  'h.anim': 'Animations', 'h.idle': 'After that they', 'idle.none': 'Stay still', 'idle.float': 'Float', 'idle.sway': 'Sway', 'idle.breathe': 'Breathe', 'idle.jitter': 'Tremble', 'h.count': 'The price', 'count.plain': 'Just shows', 'count.count': 'Counts up', 'count.guess': 'Stays secret, then shows', 'tap': 'Tap the beat of your sound', 'bpm': '{n} beats a minute', 'tapMore': 'Keep tapping',
  'h.fx': 'Effects', 'fxl.none': 'None', 'fxl.grain': 'Grain', 'fxl.vhs': 'VHS', 'fxl.film': 'Old film', 'fxl.bw': 'Black and white', 'fxl.leak': 'Light leak', 'fxl.sparkle': 'Sparkle', 'fxl.shake': 'Handheld', 'fxl.beat': 'Beat zoom', 'fxl.party': 'Party lights', 'x.drift': 'Moving background pattern',
  'h.pat': 'Pattern', 'pat.none': 'None', 'pat.grid': 'Grid', 'pat.dots': 'Dots', 'pat.check': 'Checks', 'pat.stripes': 'Stripes', 'pat.rays': 'Rays', 'pat.fade': 'Halftone', 'pat.stars': 'Stars', 'pat.paper': 'Folded paper',
  'h.colour': 'Colour', 'h.words': 'Text anywhere', 'wordsHint': 'Type something for on the fit', 'addText': 'Add text', 'newText': 'Done, start a new text', 'h.stickers': 'Stickers', 'h.draw': 'Draw', 'penOn': 'Draw on the fit', 'penOff': 'Stop drawing', 'thick': 'Thickness', 'aText': 'Text: {t}', 'aDrawing': 'Drawing', 'aSticker': 'Sticker', 'fullBits': 'That is the most this fit can hold. Remove one first.', 'colourIs': 'Colour {c}',
  'e.all': 'All available on fashionsea', 'e.most': 'Find more on fashionsea', 'e.where': 'Every piece is on fashionsea', 'e.buildYours': 'Build your own fit on fashionsea', 'e.linkBio': 'Every piece: link in bio', 'e.follow': 'Follow for a new fit every day', 'e.which.one': 'Would you wear it?', 'e.which.other': 'So which one are you taking?', 'e.part2': 'Part 2?',
  'cat.money': 'Budget', 'cat.best': 'Best fits', 'cat.ask': 'Ask people', 'cat.style': 'Style', 'cat.season': 'Season', 'cat.day': 'Occasion', 'cat.series': 'Series',
  'h.cap': 'Text above this fit', 'capHint': 'Anything you like',
  'h.trans': 'Between fits', 'h.motion': 'How the clothes come in', 'scopeAll': 'Every fit', 'scopeOne': 'Only fit {n}', 'eachPiece': 'Choose per piece', 'likeFit': 'Same as the fit', 'perFit': 'Per fit', 'h.quality': 'Size and quality', 'r.916': 'TikTok, Reels 9:16', 'fps': '{n} fps', 'x.zone': 'Show app buttons', 'more': 'Show more options',
  // Finished
  'nameFit': 'Name your fit', 'total': 'Total', 'noBg': 'Without background', 'send': 'Send to Discord', 'savePic': 'Save picture', 'sharePic': 'Share picture', 'copyPic': 'Copy picture', 'copyLink': 'Copy link', 'keepEditing': 'Keep editing', 'saveShare': 'Save or share', 'yourFit': 'Your finished fit',
  'postIt': 'Post it in #fit-builder on the', 'theDiscord': 'Fashion Sea Discord', 'notice': 'Prices as of {d}. The shop page has the real one.',
  'missing': 'A piece did not load. Check your connection, then open this again.', 'saved': 'Saved to your downloads.', 'copied': 'Copied. Paste it in Discord with Ctrl+V.', 'noCopy': 'Copying did not work here. Use Save picture.', 'linkCopied': 'Link copied. Whoever opens it can make their own version.',
  'picDone': 'Saved. Now show it off.', 'vidDone': 'Your video is ready', 'vidInfo': '{w} × {h}, {f} fps, {mb} MB. Add your sound in TikTok, Reels or your editor.', 'saveVid': 'Save video', 'shareVid': 'Share video', 'picsDone': 'Your pictures are ready', 'picsInfo': 'Post them in this order as a photo slideshow. Tap one to save only that picture.', 'saveAll': 'Save all {n}', 'shareAll': 'Share all {n}', 'shareSome': 'Share {a} to {b}', 'savedAll': 'Saved to your downloads. If your browser asks, allow several downloads.', 'saveOne': 'Save picture {n}', 'noPics': 'The pictures could not be made. Close other tabs and try again.',
  'plug.more': 'Make more fits at', 'plug.join': 'Join {n} people on Discord', 'join': 'Join',
  // Someone else's fit
  'remix': 'Remixing {t}. Change anything.', 'remixGone.one': '{n} piece has left the catalogue.', 'remixGone.other': '{n} pieces have left the catalogue.', 'built': 'Built on Fashion Sea', 'badLink': 'That link is not complete. Start with this fit instead.', 'close': 'Close', 'shareText': 'Remix my fit',
  // Printed on pictures and videos
  'untitled': 'Untitled', 'made': 'made using', 'using': 'using',
  // Ready lines for the opening
  'o.under.one': '1 fit under {m}', 'o.under.other': '{n} fits under {m}', 'o.nothingOver': 'Full fits, nothing over {m}', 'o.dressWell': 'How to dress well for under {m}', 'o.looksMore': 'It looks expensive. It\'s under {m}', 'o.budget': 'You have {m}. What are you wearing?',
  'o.coldest.one': 'The coldest fit right now', 'o.coldest.other': 'The coldest fits right now', 'o.coldWeek': 'Coldest fits of the week', 'o.tooHard.one': 'This fit goes way too hard', 'o.tooHard.other': 'These fits go way too hard', 'o.tomorrow.one': 'A fit I\'d wear tomorrow', 'o.tomorrow.other': '{n} fits I\'d wear tomorrow', 'o.notSeen.one': 'A fit you haven\'t seen yet', 'o.notSeen.other': '{n} fits you haven\'t seen yet', 'o.pov': 'POV: you finally know how to dress', 'o.saveThis': 'Save this for when you have nothing to wear',
  'o.which': 'Which fit are you wearing?', 'o.rate.one': 'Rate this fit from 1 to 10', 'o.rate.other': 'Rate these fits from 1 to 10', 'o.pickOne.one': 'Would you wear this?', 'o.pickOne.other': 'You can only pick one', 'o.cop': 'Cop or drop?', 'o.honest': 'Be honest, would you wear this?', 'o.nextFit': 'Comment what I should build next',
  'o.black': 'All black fits', 'o.baggy': 'Baggy fits only', 'o.grunge': 'Grunge fits', 'o.y2k': 'Y2K fits', 'o.vintage': 'Fits that look vintage', 'o.street': 'Streetwear fits', 'o.layering': 'Layering done right',
  'o.winter': 'Winter fits', 'o.coldDay': 'Freezing outside, still dressed well', 'o.rain': 'Rainy day fits', 'o.spring': 'Spring fits', 'o.summer': 'Summer fits', 'o.autumn': 'Autumn fits',
  'o.school': 'School fits', 'o.date': 'First date fits', 'o.airport': 'Airport fits', 'o.concert': 'Concert fits', 'o.night': 'Fits for a night out', 'o.lazy': 'Lazy day fits', 'o.week': 'A fit for every day of the week',
  'o.part1': 'Outfit ideas, part 1', 'o.day1': 'Day 1 of building the perfect fit', 'o.oneJacket': 'One jacket, {n} ways', 'o.followers': 'My followers chose these fits',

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
