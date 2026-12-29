import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_BOOK_ASPECT, fitBookPage, fitReadingPage, pageAspectFromImage } from "../src/features/reader/bookPageLayout.ts";

test("PDF page sizing preserves portrait and landscape proportions", () => {
  for (const [containerWidth, containerHeight, aspect] of [
    [1440, 900, 612 / 792],
    [390, 844, 792 / 612],
  ]) {
    const page = fitBookPage(containerWidth, containerHeight, aspect);
    assert.ok(page);
    assert.ok(Math.abs(page.width / page.height - aspect) < 0.01);
    assert.ok(page.height <= Math.max(220, containerHeight - 160) + 1);
  }
});

test("missing or invalid cover dimensions use the normal book proportions", () => {
  assert.equal(pageAspectFromImage(0, 0), DEFAULT_BOOK_ASPECT);
  assert.equal(pageAspectFromImage(10, 0), DEFAULT_BOOK_ASPECT);
  assert.equal(fitBookPage(0, 600, DEFAULT_BOOK_ASPECT), null);
});

test("reader width fit, double-page layout and media zoom keep the original aspect", () => {
  const aspect = 612 / 792;
  const fit = fitReadingPage(1200, 500, aspect, 2, "page");
  const widthFit = fitReadingPage(1200, 500, aspect, 2, "width");
  const zoom = fitReadingPage(1200, 500, aspect, 2, "width", 2);
  assert.ok(fit.height <= 340);
  // With an odd height, rounding the width up would add a pixel of vertical scroll.
  assert.ok(fitReadingPage(1200, 521, 0.5, 2, "page").height <= 361);
  assert.ok(widthFit.width > fit.width);
  assert.equal(zoom.width, widthFit.width * 2);
  assert.ok(Math.abs(zoom.width / zoom.height - aspect) < 0.01);
});
