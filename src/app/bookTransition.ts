export interface BookTransitionOrigin {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Map one viewport rectangle onto another with a top-left transform origin. */
export function transformBetween(from: BookTransitionOrigin, to: BookTransitionOrigin) {
  return `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
}

export function shelfBookElement(id: string) {
  return document.querySelector<HTMLElement>(`.shelf-book[data-book-id="${CSS.escape(id)}"]`);
}

export function shelfCoverElement(card: HTMLElement | null) {
  return card?.querySelector<HTMLElement>(card.classList.contains("is-preview") ? ".shelf-preview-cover" : ".shelf-book-cover") ?? null;
}
