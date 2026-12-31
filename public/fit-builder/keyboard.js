// The phone keyboard. Phones slide the whole page up to show the field that is being typed in, and iPhones don't always slide it back.
// While someone types, the app fits the part of the screen above the keyboard. After that the page goes back to the top.
const V = window.visualViewport, R = document.documentElement, app = document.getElementById('app');
const field = () => { const e = document.activeElement; return e?.matches('textarea, input:not([type]), input[type=search], input[type=text]') && e.getClientRects().length ? e : null; };
let shown = null, waits = [];

const zoomed = () => V && Math.abs(V.scale - 1) > .02;
// The dialogs sit above the app and scroll by themselves
const typing = () => { const e = field(); return V && !zoomed() && e && app.contains(e) && R.clientHeight - V.height > 120 ? e : null; };

function layout() {
  if (zoomed()) return;
  const e = typing(), off = V ? Math.round(V.pageTop) : 0, open = !!e; document.body.classList.toggle('typing', open);
  app.style.height = open ? V.height - parseFloat(getComputedStyle(document.body).paddingTop) + 'px' : ''; app.style.top = off > (open ? 0 : 40) ? off + 'px' : '';
  if (e && e !== shown) { const box = e.closest('#look, #video, #add'); if (box) box.scrollTop += e.getBoundingClientRect().top - box.getBoundingClientRect().top - 12; }
  shown = e;
}
function home() { // back to the top. The page never scrolls by itself, only its panels do
  if (field() || zoomed()) return layout();
  if (scrollY || V?.pageTop > 1) { R.style.height = 'calc(100dvh + 2px)'; scrollTo(0, 1); scrollTo(0, 0); R.style.height = ''; document.body.scrollTop = 0; }
  layout();
}
function settle() { waits.forEach(clearTimeout); waits = [60, 300, 700, 1300].map(t => setTimeout(home, t)); } // the keyboard takes a moment to leave

export const doneTyping = () => { const e = field(); if (e) e.blur(); };
addEventListener('focusout', settle); addEventListener('focusin', () => { if (field()) layout(); });
addEventListener('scroll', () => field() ? layout() : settle(), {passive: true}); addEventListener('orientationchange', settle); addEventListener('pageshow', settle);
V?.addEventListener('resize', () => { layout(); if (!field()) settle(); }); V?.addEventListener('scroll', () => field() ? layout() : settle());
addEventListener('keydown', ev => { if (ev.key === 'Enter' && !ev.isComposing && ev.target.matches?.('input') && !ev.target.form) doneTyping(); });
