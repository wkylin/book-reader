import type { BookTransitionOrigin } from "@/app/bookTransition";

export interface ReturnFrame {
  rect: BookTransitionOrigin;
  alreadyClosed: boolean;
  leftPage?: HTMLElement;
  rightPage?: HTMLElement;
}

// Keep only the visible paper. The engine also mounts off-screen faces for measurement.
export function captureReturnFrame(root: HTMLElement, ready: boolean): ReturnFrame | null {
  const viewport = ready && root.querySelector<HTMLElement>('[data-interactive-book-viewport][data-book-open="true"]');
  if (!viewport) {
    const rect = root.querySelector(".journey-volume")?.getBoundingClientRect();
    return rect?.width ? { rect, alreadyClosed: true } : null;
  }
  const bounds = viewport.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return null;
  const pageWidth = parseFloat(getComputedStyle(viewport).getPropertyValue("--page-width")) || bounds.width;
  const double = bounds.width > pageWidth * 1.5;
  const width = double ? bounds.width / 2 : bounds.width;
  const center = bounds.right - width / 2;
  // For printed matter include the whole sheet surface so its gutter and footer
  // stay in place during the fold. The binding and the artwork use different wrappers.
  const faces = [...viewport.querySelectorAll<HTMLElement>(
    '[data-book-source-face], [class*="pageImage--"], .bookFlipContent > [data-book-matter], .bookFlipContent > :has(> [data-book-matter])',
  )].filter((face) => {
    const box = face.getBoundingClientRect();
    return box.width > width * .65 && box.height > bounds.height * .65;
  });
  const pageAt = (x: number) => faces.find((face) => {
    const box = face.getBoundingClientRect();
    return box.left < x && box.right > x;
  });
  return {
    rect: { left: bounds.right - width, top: bounds.top, width, height: bounds.height },
    alreadyClosed: false, leftPage: double ? pageAt(center - width) : undefined, rightPage: pageAt(center),
  };
}
