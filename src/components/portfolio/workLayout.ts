/** The untransformed position in the deck, even while the card is sticky.
 * Read the list and sibling heights only on refresh or explicit navigation. */
export function projectTop(card: HTMLElement) {
  const list = card.parentElement!;
  const gap = parseFloat(getComputedStyle(list).rowGap) || 0;
  let top = list.getBoundingClientRect().top + window.scrollY;
  for (const sibling of list.children) {
    if (sibling === card) break;
    if (sibling instanceof HTMLElement) top += sibling.offsetHeight + gap;
  }
  return top;
}
