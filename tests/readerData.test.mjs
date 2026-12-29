import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chapterForLocation,
  clampLocation,
  compareLocations,
  getBookAnnotations,
  getTocLocation,
  initialReadingLocation,
  locationFromLeaf,
  locationProgress,
  locationToLeaf,
} from "../src/domain/book.ts";
import { DEFAULT_READER_SETTINGS, getEffectiveSettings } from "../src/domain/reader.ts";

const makeBook = (overrides = {}) => ({
  id: "text-reader-test",
  format: "txt",
  title: "Reader test",
  cover: "",
  sourceFile: "reader.txt",
  pages: [{ kind: "text", text: "First text chunk." }, { kind: "text", text: "Second text chunk." }],
  toc: [
    { label: "Intro", pageIndex: 0 },
    { label: "Part I", pageIndex: 0, location: { index: 0, offset: 6 } },
    { label: "Part II", pageIndex: 1 },
  ],
  bookmarks: [0],
  progress: 0,
  ...overrides,
});

test("old image and PDF directory entries resolve original physical page numbers", () => {
  const imageBook = makeBook({
    format: "cbz",
    pages: [0, 1, 2, 3, 4].map((n) => ({ kind: "image", src: String(n) })),
    faceCount: 5,
    toc: [{ label: "Page 4", pageIndex: 3 }],
  });
  const pdf = makeBook({
    format: "pdf",
    pdfBlob: new Blob(["pdf"]),
    pages: [],
    faceCount: 5,
    toc: [{ label: "Page 4", pageIndex: 1 }],
  });
  for (const book of [imageBook, pdf]) {
    assert.deepEqual(getTocLocation(book, book.toc[0]), { index: 3, offset: 0 });
    assert.deepEqual(locationFromLeaf(book, 1), { index: 2, offset: 0 });
    assert.equal(locationToLeaf(book, { index: 3, offset: 0 }), 1);
    assert.equal(locationProgress(book, { index: 4, offset: 0 }), 1);
  }
});

test("exact text anchors survive saved progress and distinguish chapters within one text record", () => {
  const book = makeBook({ lastLocation: { index: 0, offset: 6 } });
  assert.deepEqual(initialReadingLocation(book), { index: 0, offset: 6 });
  assert.equal(chapterForLocation(book, { index: 0, offset: 5 })?.label, "Intro");
  assert.equal(chapterForLocation(book, { index: 0, offset: 6 })?.label, "Part I");
  assert.equal(chapterForLocation(book, { index: 1, offset: 0 })?.label, "Part II");
  assert.ok(compareLocations({ index: 0, offset: 7 }, { index: 0, offset: 6 }) > 0);
  assert.deepEqual(clampLocation(book, { index: 8, offset: 99 }), { index: 1, offset: 18 });
  const manyPages = makeBook({
    pages: Array.from({ length: 1000 }, () => ({ kind: "text", text: "Hello" })),
    progress: 0.001,
  });
  assert.deepEqual(initialReadingLocation(manyPages), { index: 1, offset: 0 });
});

test("legacy bookmarks migrate on access and an explicitly emptied canonical list stays empty", () => {
  const old = makeBook();
  const entries = getBookAnnotations(old);
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0].location, { index: 0, offset: 0 });
  assert.equal(entries[0].kind, "bookmark");
  assert.deepEqual(getBookAnnotations({ ...old, annotations: [] }), []);
  assert.deepEqual(old.bookmarks, [0]);
});

test("book preferences override global preferences without losing newly introduced defaults", () => {
  const global = { theme: "sepia", pageMargin: 30 };
  const book = makeBook({ readingSettings: { fontSize: 24, mode: "single" } });
  const effective = getEffectiveSettings(book, global);
  assert.equal(effective.theme, "sepia");
  assert.equal(effective.pageMargin, 30);
  assert.equal(effective.fontSize, 24);
  assert.equal(effective.mode, "single");
  assert.equal(effective.paragraphSpacing, DEFAULT_READER_SETTINGS.paragraphSpacing);
});

test("reader state lazily migrates records, supports editing and deletion, and saves exact reading positions", async () => {
  const saved = new Map([
    ["qiyue-reader-settings", JSON.stringify({ state: { settings: { theme: "dark", pageMargin: 30 } }, version: 0 })],
  ]);
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key) => saved.get(key) ?? null,
        setItem: (key, value) => saved.set(key, value),
        removeItem: (key) => saved.delete(key),
      },
    },
  });
  try {
    const { useReaderStore } = await import("../src/store/readerStore.ts");
    const store = useReaderStore.getState;
    const book = makeBook();
    store().setLibrary([book]);
    assert.equal(store().settings.theme, "dark");
    assert.equal(store().settings.fontSize, DEFAULT_READER_SETTINGS.fontSize);
    const currentBook = () => store().library[0];
    const pos = { index: 0, offset: 6 };
    store().toggleBookmarkAtLocation(book.id, pos);
    assert.equal(getBookAnnotations(currentBook()).length, 2);
    assert.deepEqual(currentBook().bookmarks, [0]);
    assert.equal(currentBook().annotations[0].id, "legacy-bookmark-0");
    store().toggleBookmarkAtLocation(book.id, pos);
    assert.equal(getBookAnnotations(currentBook()).length, 1);
    store().addAnnotation(book.id, {
      id: "quote",
      kind: "excerpt",
      location: pos,
      endOffset: 11,
      quote: "text ",
      color: "gold",
    });
    store().updateAnnotation(book.id, "quote", { color: "moss", note: "review later", tag: "待回顾" });
    assert.equal(currentBook().annotations[1].note, "review later");
    assert.equal(currentBook().annotations[1].color, "moss");
    assert.equal(currentBook().annotations[1].tag, "待回顾");
    store().removeAnnotation(book.id, "quote");
    assert.equal(getBookAnnotations(currentBook()).length, 1);
    store().setReadingLocation(book.id, pos);
    assert.deepEqual(initialReadingLocation(currentBook()), pos);
    store().setReadingLocation(book.id, { index: 1, offset: 16 }, true);
    assert.equal(currentBook().progress, 1);
    store().setBookSettings(book.id, { fontSize: 22 });
    assert.equal(getEffectiveSettings(currentBook(), store().settings).fontSize, 22);
    store().resetBookSettings(book.id);
    assert.equal(getEffectiveSettings(currentBook(), store().settings).fontSize, DEFAULT_READER_SETTINGS.fontSize);
  } finally {
    if (oldWindow) Object.defineProperty(globalThis, "window", oldWindow);
    else delete globalThis.window;
  }
});
