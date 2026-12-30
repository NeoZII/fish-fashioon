/**
 * True while any pop-up covers the page. Pop-ups that open by themselves check
 * this first: stacked ones hide each other and can leave the page unscrollable.
 */
export function modalOpen(): boolean {
  return document.querySelector('[aria-modal="true"]') !== null
}
