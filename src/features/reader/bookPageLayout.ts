export const DEFAULT_BOOK_ASPECT = 350 / 500;

export function pageAspectFromImage(width: number, height: number): number {
  if (width <= 0 || height <= 0) return DEFAULT_BOOK_ASPECT;
  const aspect = width / height;
  return Number.isFinite(aspect) && aspect > 0 ? aspect : DEFAULT_BOOK_ASPECT;
}

export function fitBookPage(containerWidth: number, containerHeight: number, aspect: number) {
  if (containerWidth <= 0 || containerHeight <= 0) return null;
  // InteractiveBook reserves 32px above and 128px below the page for its controls.
  // Keep a usable minimum and let the reader scroll on very short screens.
  const maxHeight = Math.max(220, containerHeight - 160);
  const maxWidth = containerWidth >= 760
    ? Math.max(180, Math.floor((containerWidth - 96) / 2))
    : Math.max(180, containerWidth - 40);
  const width = Math.min(maxWidth, Math.round(maxHeight * aspect));
  return { width, height: Math.round(width / aspect) };
}

/** Reader fit and zoom retain the page aspect while allowing oversized media to scroll. */
export function fitReadingPage(
  containerWidth: number,
  containerHeight: number,
  aspect: number,
  spread: 1 | 2,
  fit: "page" | "width",
  zoom = 1,
) {
  if (containerWidth <= 0 || containerHeight <= 0) return null;
  const maxHeight = Math.max(220, containerHeight - 160);
  const availableWidth = Math.max(120, Math.floor((containerWidth - (spread === 2 ? 96 : 40)) / spread));
  const fitWidth = fit === "width" ? availableWidth : Math.min(availableWidth, Math.floor(maxHeight * aspect));
  const width = Math.max(1, Math.round(fitWidth * zoom));
  return { width, height: Math.round(width / aspect) };
}
