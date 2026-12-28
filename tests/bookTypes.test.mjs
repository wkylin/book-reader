import assert from "node:assert/strict";
import test from "node:test";
import {
  SUPPORTED_EXTENSIONS,
  fileExtension,
  imagePageUrls,
  isImageBook,
  readingLeafCount,
} from "../src/domain/book.ts";

test("supported file extensions are recognized without regard to case", () => {
  assert.deepEqual(SUPPORTED_EXTENSIONS, [".pdf", ".epub", ".fb2", ".txt", ".cbz"]);
  assert.equal(fileExtension("a.book.EPUB"), ".epub");
  assert.equal(fileExtension("book"), "");
  assert.equal(fileExtension("book.txt"), ".txt");
});

test("image URLs are selected from current page records", () => {
  const text = { kind: "text", text: "A page", title: "Chapter" };
  const image = { kind: "image", src: "data:image/png;base64,YQ==" };
  assert.deepEqual(imagePageUrls([text, image]), [image.src]);
});

test("leaf count follows the rendering mode: two image or PDF faces per leaf", () => {
  const images = ["a", "b", "c"].map((src) => ({ kind: "image", src }));
  const text = [{ kind: "text", text: "a" }, { kind: "text", text: "b" }];
  const pdfBlob = new Blob(["pdf"]);
  assert.equal(isImageBook({ pages: images }), true);
  assert.equal(readingLeafCount({ format: "cbz", pages: images, faceCount: 3 }), 2);
  assert.equal(readingLeafCount({ format: "cbz", pages: [...images, { kind: "image", src: "d" }], faceCount: 4 }), 2);
  assert.equal(readingLeafCount({ format: "txt", pages: text }), 2);
  assert.equal(isImageBook({ pages: [...images, ...text] }), false);
  assert.equal(readingLeafCount({ format: "pdf", pages: [], pdfBlob, faceCount: 5 }), 3);
  assert.equal(readingLeafCount({ format: "pdf", pages: images, pdfBlob, faceCount: 1 }), 1);
  assert.equal(readingLeafCount({ format: "txt", pages: [] }), 1);
});
