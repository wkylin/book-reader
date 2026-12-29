export const SHELF_MOTION_MS = 560;
export const SHELF_ROW_VERTICAL_SPACE = 52;
export const SHELF_COVER_ASPECT = 0.68;
export const SHELF_SELECTED_ANGLE = 18;
const SELECTED_SINE = Math.sin(SHELF_SELECTED_ANGLE * Math.PI / 180);
const SELECTED_COSINE = Math.cos(SHELF_SELECTED_ANGLE * Math.PI / 180);
export const SHELF_MAX_COVER_HEIGHT = 296;
export const SHELF_MIN_COVER_HEIGHT = 72;
export const SHELF_MIN_SPINE_WIDTH = 24;
export const SHELF_MAX_SPINE_WIDTH = 44;
export const SHELF_PREVIEW_SCALE = 1.12;
export const SHELF_PREVIEW_VERTICAL_SPACE = 44;
export const SHELF_PREVIEW_SIDE_SPACE = 24;
export const SHELF_MAX_SHOWCASE_HEIGHT = Math.max(
  SHELF_MAX_COVER_HEIGHT + SHELF_ROW_VERTICAL_SPACE,
  Math.round(SHELF_MAX_COVER_HEIGHT * SHELF_PREVIEW_SCALE) + SHELF_PREVIEW_VERTICAL_SPACE,
);

export interface ShelfGeometry {
  coverHeight: number;
  coverWidth: number;
  spineWidth: number;
  rowPadding: number;
  /** Breathing room on either side of the pulled-out book. */
  activeGap: number;
  previewWidth: number;
  previewHeight: number;
}

export interface ShelfBookShape {
  /** Relative spine thickness, between 0.86 and 1.14. */
  spineScale: number;
  /** Relative height while resting on the shelf, between 0.88 and 0.98. */
  heightScale: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Stable 32-bit FNV-1a hash so a book keeps its shelf shape between visits. */
export function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function shelfBookShape(book: { id: string; title: string }): ShelfBookShape {
  const hash = hashString(`${book.id}:${book.title}`);
  return {
    spineScale: Math.round((0.86 + (hash % 29) / 100) * 100) / 100,
    heightScale: Math.round((0.88 + ((hash >>> 9) % 11) / 100) * 100) / 100,
  };
}

export function computeShelfGeometry(width: number, height: number): ShelfGeometry {
  const safeWidth = Number.isFinite(width) ? Math.max(0, width) : 0;
  const safeHeight = Number.isFinite(height) ? Math.max(0, height) : 0;
  const coverHeight = Math.round(clamp(
    safeHeight - SHELF_ROW_VERTICAL_SPACE,
    SHELF_MIN_COVER_HEIGHT,
    SHELF_MAX_COVER_HEIGHT,
  ));
  const coverWidth = Math.round(coverHeight * SHELF_COVER_ASPECT);
  const spineWidth = Math.round(clamp(
    Math.min(safeWidth * 0.036, coverHeight * 0.155),
    SHELF_MIN_SPINE_WIDTH,
    SHELF_MAX_SPINE_WIDTH,
  ));
  const rowPadding = safeWidth > 0 && safeWidth < 640 ? 18 : 36;
  const activeGap = Math.round(clamp(coverWidth * 0.12, 12, 26));
  const maxPreviewHeight = Math.max(SHELF_MIN_COVER_HEIGHT, safeHeight - SHELF_PREVIEW_VERTICAL_SPACE);
  const maxPreviewWidth = Math.max(
    Math.round(SHELF_MIN_COVER_HEIGHT * SHELF_COVER_ASPECT * 2),
    safeWidth - activeGap * 2 - SHELF_PREVIEW_SIDE_SPACE,
  );
  let previewHeight = Math.round(coverHeight * SHELF_PREVIEW_SCALE);
  let previewWidth = Math.round(previewHeight * SHELF_COVER_ASPECT * 2);
  if (previewHeight > maxPreviewHeight) {
    previewHeight = Math.round(maxPreviewHeight);
    previewWidth = Math.round(previewHeight * SHELF_COVER_ASPECT * 2);
  }
  if (previewWidth > maxPreviewWidth) {
    previewWidth = Math.floor(maxPreviewWidth);
    previewHeight = Math.max(SHELF_MIN_COVER_HEIGHT, Math.round(previewWidth / (2 * SHELF_COVER_ASPECT)));
  }
  return { coverHeight, coverWidth, spineWidth, rowPadding, activeGap, previewWidth, previewHeight };
}

/** Project the two outer edges around the binding, which stays on the camera plane. */
export function selectedBookProjection(geometry: ShelfGeometry, spineScale: number) {
  const cover = geometry.coverWidth;
  const depth = geometry.spineWidth * spineScale;
  const perspective = cover * 7;
  const spineWidth = depth * SELECTED_SINE / (1 + depth * SELECTED_COSINE / perspective);
  const coverWidth = cover * SELECTED_COSINE / (1 + cover * SELECTED_SINE / perspective);
  return { perspective, spineWidth, width: spineWidth + coverWidth };
}

/**
 * Horizontal scroll offset that centers the active book using the final slot
 * widths, so the shelf scrolls in step with the cover-opening transition.
 */
export function shelfScrollTarget(
  shapes: readonly ShelfBookShape[],
  activeIndex: number,
  geometry: ShelfGeometry,
  viewportWidth: number,
  previewOpen = false,
): number {
  if (shapes.length === 0) return 0;
  const index = clamp(Math.trunc(activeIndex), 0, shapes.length - 1);
  const widths = shapes.map((shape, itemIndex) => (
    itemIndex === index
      ? (previewOpen ? geometry.previewWidth : selectedBookProjection(geometry, shape.spineScale).width)
      : geometry.spineWidth * shape.spineScale
  ));
  const before = widths.slice(0, index).reduce((sum, width) => sum + width, 0);
  const contentWidth = widths.reduce((sum, width) => sum + width, geometry.rowPadding * 2 + geometry.activeGap * 2);
  const activeCenter = geometry.rowPadding + before + geometry.activeGap + widths[index] / 2;
  const maxScroll = Math.max(0, contentWidth - Math.max(0, viewportWidth));
  return Math.round(clamp(activeCenter - Math.max(0, viewportWidth) / 2, 0, maxScroll));
}

/** Select the nearest drag detent, with a small dead band between adjacent books. */
export function shelfDragIndex(position: number, selectedIndex: number, bookCount: number): number {
  if (bookCount <= 0) return -1;
  const distance = position - selectedIndex;
  const steps = Math.sign(distance) * Math.floor(Math.abs(distance) + 0.42);
  return clamp(selectedIndex + steps, 0, bookCount - 1);
}

export function readingPercent(progress: number): number {
  if (!Number.isFinite(progress)) return 0;
  return Math.round(clamp(progress, 0, 1) * 100);
}

export function formatLabel(format: string): string {
  return format.toLocaleUpperCase();
}

export interface ShelfBookAngle {
  tilt: number;
  rotation: number;
}

export interface ShelfBookViewPreset extends ShelfBookAngle {
  id: string;
  label: string;
}

/** Closed-book poses from InteractiveBook: front, 3/4, spine, back and top view. */
export const SHELF_BOOK_VIEW_PRESETS: readonly ShelfBookViewPreset[] = [
  { id: "front", label: "正面", tilt: 0, rotation: 0 },
  { id: "three-quarter", label: "3/4", tilt: 4, rotation: 24 },
  { id: "spine", label: "书脊", tilt: 4, rotation: -90 },
  { id: "back", label: "封底", tilt: 4, rotation: 180 },
  { id: "top", label: "俯视", tilt: -48, rotation: 24 },
] as const;

/** Open the 3D cover in the same pose as the flat CSS shelf book, so it never
    has to rotate into place when the scene takes over. */
export function shelfBookAngle(): ShelfBookAngle {
  return { tilt: 0, rotation: -SHELF_SELECTED_ANGLE };
}
