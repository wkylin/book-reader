import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_BOOK_ASPECT, fitBookPage, pageAspectFromImage } from "../src/features/reader/bookPageLayout.ts";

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
