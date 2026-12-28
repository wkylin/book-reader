export interface BookTransitionOrigin {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function openingBookTransform(origin: BookTransitionOrigin | null, viewportWidth: number, viewportHeight: number) {
  if (!origin || origin.width <= 0 || origin.height <= 0 || viewportWidth <= 0 || viewportHeight <= 0) {
    return { x: 0, y: 0, scale: 0.95, rotateY: 0, opacity: 0 };
  }
  // Keep the cover proportional while starting at the position of the shelf preview.
  const coverHeight = Math.min(viewportHeight * 0.56, 400, viewportWidth);
  const scale = Math.min(1, origin.height / coverHeight, origin.width / (coverHeight * 0.7));
  return {
    x: origin.left + origin.width / 2 - viewportWidth / 2,
    y: origin.top + origin.height / 2 - viewportHeight / 2,
    scale,
    rotateY: 68,
    opacity: 0.35,
  };
}
