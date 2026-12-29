import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCoverPalette,
  contrastRatio,
  dominantCoverColor,
  hslToRgb,
  paletteFromSeed,
  readableInk,
  rgbToHsl,
  toHex,
  DARK_INK,
  LIGHT_INK,
} from "../src/features/shelf/coverPalette.ts";
import {
  computeShelfGeometry,
  formatLabel,
  readingPercent,
  selectedBookProjection,
  shelfBookAngle,
  shelfBookShape,
  shelfDragIndex,
  shelfScrollTarget,
  SHELF_BOOK_VIEW_PRESETS,
  SHELF_SELECTED_ANGLE,
} from "../src/features/shelf/shelfGeometry.ts";
import { bookBlurb, bookPreviewMeta, recentPersonalBook, resumePosition, shelfReadLabel } from "../src/features/shelf/bookPreview.ts";

const HEX_COLOR = /^#[0-9a-f]{6}$/;

test("shelf geometry scales cover and spine sizes with the stage and clamps extremes", () => {
  const desktop = computeShelfGeometry(1296, 382);
  assert.equal(desktop.coverHeight, 296);
  assert.equal(desktop.coverWidth, Math.round(296 * 0.68));
  assert.ok(desktop.spineWidth >= 24 && desktop.spineWidth <= 44);
  assert.equal(desktop.rowPadding, 36);
  assert.equal(desktop.activeGap, 24);
  assert.equal(desktop.previewHeight, 332);
  assert.equal(desktop.previewWidth, 452);

  const laptop = computeShelfGeometry(1152, 238);
  assert.equal(laptop.coverHeight, 186);
  assert.ok(laptop.spineWidth < desktop.spineWidth);
  assert.ok(laptop.previewHeight <= 194);
  assert.ok(laptop.previewHeight > laptop.coverHeight);

  const phone = computeShelfGeometry(350, 300);
  assert.equal(phone.coverHeight, 248);
  assert.equal(phone.spineWidth, 24);
  assert.equal(phone.rowPadding, 18);
  assert.ok(phone.activeGap >= 16 && phone.activeGap <= 22);
  assert.ok(phone.previewWidth + phone.activeGap * 2 <= 350);
  assert.ok(phone.previewWidth > phone.coverWidth);

  const tiny = computeShelfGeometry(100, 0);
  assert.equal(tiny.coverHeight, 72);
  assert.equal(tiny.coverWidth, 49);
  assert.equal(tiny.spineWidth, 24);
  assert.ok(tiny.previewWidth > 0 && tiny.previewHeight >= 72);

  const huge = computeShelfGeometry(3000, 1200);
  assert.equal(huge.coverHeight, 296);
  assert.equal(huge.spineWidth, 44);
  assert.equal(huge.rowPadding, 36);
  assert.equal(huge.activeGap, 24);
  assert.equal(huge.previewHeight, 332);
});

test("each book keeps a stable, bounded shelf shape", () => {
  const first = shelfBookShape({ id: "epub-1", title: "百年孤独" });
  const second = shelfBookShape({ id: "epub-2", title: "瓦尔登湖" });
  assert.deepEqual(first, shelfBookShape({ id: "epub-1", title: "百年孤独" }));
  for (const shape of [first, second]) {
    assert.ok(shape.spineScale >= 0.86 && shape.spineScale <= 1.14);
    assert.ok(shape.heightScale >= 0.88 && shape.heightScale <= 0.98);
  }
});

test("drag detents follow the pointer across books in either direction without threshold jitter", () => {
  assert.equal(shelfDragIndex(2.57, 2, 8), 2);
  assert.equal(shelfDragIndex(2.59, 2, 8), 3);
  assert.equal(shelfDragIndex(2.49, 3, 8), 3);
  assert.equal(shelfDragIndex(2.41, 3, 8), 2);

  assert.equal(shelfDragIndex(5.8, 2, 8), 6);
  assert.equal(shelfDragIndex(1.2, 6, 8), 1);
  assert.equal(shelfDragIndex(2, 1, 8), 2);
  assert.equal(shelfDragIndex(20, 2, 8), 7);
  assert.equal(shelfDragIndex(-10, 7, 8), 0);
  assert.equal(shelfDragIndex(10, 0, 1), 0);
  assert.equal(shelfDragIndex(0, -1, 0), -1);
});

test("the shelf scroll target keeps the pulled-out book centered when the row overflows", () => {
  const shapes = Array.from({ length: 20 }, () => ({ spineScale: 1, heightScale: 0.94 }));
  const geometry = computeShelfGeometry(1296, 382);

  // All books fit in a wide viewport, so no scrolling is needed.
  assert.equal(shelfScrollTarget(shapes, 10, geometry, 1400), 0);

  const viewportWidth = 350;
  const selectedWidth = selectedBookProjection(geometry, 1).width;
  const contentWidth = 19 * geometry.spineWidth + selectedWidth + geometry.rowPadding * 2 + geometry.activeGap * 2;
  const maxScroll = contentWidth - viewportWidth;
  const firstCenter = geometry.rowPadding + geometry.activeGap + selectedWidth / 2;
  assert.equal(shelfScrollTarget(shapes, 0, geometry, viewportWidth), Math.max(0, Math.round(firstCenter - viewportWidth / 2)));
  const lastCenter = geometry.rowPadding + 19 * geometry.spineWidth + geometry.activeGap + selectedWidth / 2;
  assert.equal(shelfScrollTarget(shapes, 19, geometry, viewportWidth), Math.round(Math.min(maxScroll, lastCenter - viewportWidth / 2)));

  const middle = shelfScrollTarget(shapes, 10, geometry, viewportWidth);
  const activeCenter = geometry.rowPadding + 10 * geometry.spineWidth + geometry.activeGap + selectedWidth / 2;
  assert.equal(middle, Math.round(activeCenter - viewportWidth / 2));
  assert.ok(middle > 0 && middle < maxScroll);

  // Opening the preview widens the active slot and keeps it centered as well.
  const previewContentWidth = 19 * geometry.spineWidth + geometry.previewWidth + geometry.rowPadding * 2 + geometry.activeGap * 2;
  const previewMaxScroll = previewContentWidth - viewportWidth;
  const previewCenter = geometry.rowPadding + 10 * geometry.spineWidth + geometry.activeGap + geometry.previewWidth / 2;
  const previewTarget = shelfScrollTarget(shapes, 10, geometry, viewportWidth, true);
  assert.equal(previewTarget, Math.round(previewCenter - viewportWidth / 2));
  assert.ok(previewTarget > middle && previewTarget < previewMaxScroll);
  const lastPreviewCenter = geometry.rowPadding + 19 * geometry.spineWidth + geometry.activeGap + geometry.previewWidth / 2;
  assert.equal(shelfScrollTarget(shapes, 19, geometry, viewportWidth, true), Math.round(lastPreviewCenter - viewportWidth / 2));

  // On a phone-sized stage the first and last book clamp to the row edges.
  const phoneGeometry = computeShelfGeometry(350, 300);
  const phoneContent = 19 * phoneGeometry.spineWidth + selectedBookProjection(phoneGeometry, 1).width + phoneGeometry.rowPadding * 2 +
    phoneGeometry.activeGap * 2;
  const phoneMaxScroll = phoneContent - viewportWidth;
  assert.equal(shelfScrollTarget(shapes, 0, phoneGeometry, viewportWidth), 0);
  assert.equal(shelfScrollTarget(shapes, 19, phoneGeometry, viewportWidth), Math.round(phoneMaxScroll));

  assert.equal(shelfScrollTarget([], 0, geometry, viewportWidth), 0);
  assert.equal(shelfScrollTarget(shapes, 99, geometry, viewportWidth), Math.round(Math.min(maxScroll, lastCenter - viewportWidth / 2)));
  assert.equal(shelfScrollTarget(shapes, -5, geometry, viewportWidth), Math.max(0, Math.round(firstCenter - viewportWidth / 2)));
});

test("open-book previews pick a short excerpt and readable metadata", () => {
  const book = {
    id: "txt-1",
    title: "测试书",
    cover: "",
    pages: [{ kind: "text", title: "第一章", text: "  窗外  的光。\n落在书页上。 " }],
    toc: [],
    format: "txt",
    progress: 0.64,
    bookmarks: [0],
    sourceFile: "测试书.txt",
  };
  assert.equal(bookBlurb(book), "窗外 的光。 落在书页上。");
  assert.equal(bookPreviewMeta(book), "TXT · 流式正文 · 64%");

  const longBlurb = bookBlurb({
    ...book,
    pages: [{ kind: "text", text: "长".repeat(200) }],
  });
  assert.equal(longBlurb.length, 79);
  assert.ok(longBlurb.endsWith("…"));

  const imageOnly = {
    ...book,
    format: "epub",
    pages: [{ kind: "image", src: "data:image/png;base64,AA==" }],
    progress: 0,
  };
  assert.match(bookBlurb(imageOnly), /^一本 EPUB 藏书，共 1 页/);
  assert.equal(bookPreviewMeta(imageOnly), "EPUB · 1 页");

  const comic = {
    ...imageOnly,
    format: "cbz",
    faceCount: 6,
    pages: Array.from({ length: 6 }, () => imageOnly.pages[0]),
  };
  assert.match(bookBlurb(comic), /^一本 CBZ 藏书，共 6 页/);
  assert.equal(bookPreviewMeta(comic), "CBZ · 6 页");
});

test("reading progress and format labels are normalized for display", () => {
  assert.equal(readingPercent(0), 0);
  assert.equal(readingPercent(0.384), 38);
  assert.equal(readingPercent(1.7), 100);
  assert.equal(readingPercent(-0.3), 0);
  assert.equal(readingPercent(Number.NaN), 0);
  assert.equal(formatLabel("epub"), "EPUB");
  assert.equal(formatLabel("pdf"), "PDF");
});

test("RGB and HSL conversions round-trip and produce valid hex colors", () => {
  for (const color of [[28, 74, 63], [239, 226, 189], [31, 53, 89], [201, 77, 54], [13, 14, 15]]) {
    const [hue, saturation, lightness] = rgbToHsl(...color);
    const roundTrip = hslToRgb(hue, saturation, lightness);
    for (let channel = 0; channel < 3; channel += 1) {
      assert.ok(Math.abs(roundTrip[channel] - color[channel]) <= 1);
    }
    assert.match(toHex(roundTrip), HEX_COLOR);
  }
  assert.deepEqual(rgbToHsl(128, 128, 128), [0, 0, 128 / 255]);
});

test("the dominant cover color ignores transparency and picks the largest color cluster", () => {
  const pixels = new Uint8ClampedArray(6 * 4);
  const colors = [
    [30, 80, 160, 255], [30, 80, 160, 255], [31, 84, 164, 255],
    [230, 200, 40, 255], [0, 0, 0, 0], [255, 255, 255, 20],
  ];
  colors.forEach((color, index) => pixels.set(color, index * 4));
  const dominant = dominantCoverColor(pixels);
  assert.ok(dominant);
  assert.ok(Math.abs(dominant[0] - 30.33) < 0.1);
  assert.ok(Math.abs(dominant[1] - 81.33) < 0.1);
  assert.ok(Math.abs(dominant[2] - 161.33) < 0.1);
  assert.equal(dominantCoverColor(new Uint8ClampedArray(16)), null);
});

test("cover palettes stay shelf-friendly and keep spine text readable", () => {
  const samples = [
    [30, 80, 160], [240, 228, 196], [13, 14, 15], [244, 240, 232],
    [128, 128, 128], [214, 170, 60], [190, 60, 50], [40, 110, 70],
  ];
  for (const sample of samples) {
    const palette = buildCoverPalette(sample);
    for (const value of Object.values(palette)) assert.match(value, HEX_COLOR);
    const ink = palette.ink === toHex(LIGHT_INK) ? LIGHT_INK : DARK_INK;
    const base = [1, 3, 5].map((offset) => Number.parseInt(palette.base.slice(offset, offset + 2), 16));
    for (const tone of ["base", "highlight", "shadow"]) {
      const rgb = [1, 3, 5].map((offset) => Number.parseInt(palette[tone].slice(offset, offset + 2), 16));
      assert.ok(contrastRatio(rgb, ink) >= 4.5, `expected readable ink on ${tone} ${palette[tone]}`);
    }
    assert.equal(readableInk(base).length, 3);
  }

  const seeded = paletteFromSeed("epub-demo:百年孤独");
  assert.deepEqual(seeded, paletteFromSeed("epub-demo:百年孤独"));
  assert.notDeepEqual(seeded, paletteFromSeed("epub-demo:瓦尔登湖"));
  for (const value of Object.values(seeded)) assert.match(value, HEX_COLOR);
});


test("personal reading actions resume the most recently opened book across formats", () => {
  const book = { title: "A", id: "a", format: "txt", progress: 0, pages: [{ kind: "text", text: "abc" }], toc: [{ label: "第一章", pageIndex: 0 }] };
  assert.equal(shelfReadLabel(book, true), "阅读示例");
  assert.equal(shelfReadLabel(book, false), "开始阅读");
  assert.equal(recentPersonalBook([book]), undefined);
  const legacy = { ...book, lastLocation: { index: 0, offset: 1 }, progress: .2 };
  const recent = { ...legacy, id: "b", lastReadAt: 21 };
  assert.equal(recentPersonalBook([legacy, recent]), recent);
  assert.equal(recentPersonalBook([recent, legacy]), recent);
  assert.equal(resumePosition(recent), "第一章");
  assert.equal(shelfReadLabel(recent, false), "继续阅读");
  assert.equal(resumePosition({ ...recent, format: "pdf", faceCount: 6, lastLocation: { index: 3, offset: 0 } }), "第 4 页");
});


test("the 3D shelf cover opens in the CSS book pose with stable view presets", () => {
  assert.deepEqual(shelfBookAngle(), { tilt: 0, rotation: -SHELF_SELECTED_ANGLE });
  assert.deepEqual(SHELF_BOOK_VIEW_PRESETS.map(({ label }) => label), ["正面", "3/4", "书脊", "封底", "俯视"]);
  const poses = [shelfBookAngle(), ...SHELF_BOOK_VIEW_PRESETS];
  assert.equal(new Set(poses.map(({ tilt, rotation }) => `${tilt}:${rotation}`)).size, poses.length);
});
