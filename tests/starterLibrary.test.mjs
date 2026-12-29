import assert from "node:assert/strict";
import test from "node:test";
import { STARTER_BOOKS, createStarterLibrary } from "../src/data/starterBooks.ts";
import { getTocLocation, imagePageUrls, isImageBook, readingLeafCount } from "../src/domain/book.ts";

test("starter library preserves the original showcase order and adds a single comic", () => {
  assert.equal(STARTER_BOOKS.length, 17);
  assert.deepEqual(STARTER_BOOKS.slice(0, 4).map((book) => book.title), [
    "百年孤独",
    "瓦尔登湖",
    "局外人",
    "献给阿尔吉侬的花束",
  ]);
  assert.deepEqual(STARTER_BOOKS.slice(12, 16).map((book) => book.title), [
    "深度工作",
    "思考，快与慢",
    "围城",
    "活着",
  ]);
  assert.equal(STARTER_BOOKS.at(-1).title, "云端邮局");
  assert.equal(new Set(STARTER_BOOKS.map((book) => book.id)).size, 17);
  assert.equal(new Set(STARTER_BOOKS.map((book) => book.title)).size, 17);
  assert.deepEqual([...new Set(STARTER_BOOKS.map((book) => book.format))].sort(), ["cbz", "epub", "txt"]);
  assert.equal(STARTER_BOOKS.filter((book) => book.progress > 0).length, 4);
  assert.equal(STARTER_BOOKS.reduce((count, book) => count + book.bookmarks.length, 0), 4);
});

test("original text starter books have artwork and readable sample pages", () => {
  for (const book of STARTER_BOOKS.filter((book) => book.format !== "cbz")) {
    assert.match(book.id, /^starter-\d{2}$/);
    assert.match(book.cover, /^data:image\/svg\+xml;charset=utf-8,/);
    assert.equal(book.pages.length, 4);
    assert.equal(book.toc.length, 4);
    assert.ok(book.pages.every((page) => page.kind === "text" && page.text.trim().length > 20));
    assert.equal(book.pages[0].title, `${book.title} · 栖页试读`);
    assert.ok(book.progress >= 0 && book.progress <= 1);
    assert.equal(book.sourceFile, `${book.title}.${book.format}`);
  }
});

test("the starter comic contains six image faces and physical page navigation", () => {
  const comics = STARTER_BOOKS.filter((book) => book.format === "cbz");
  assert.equal(comics.length, 1);
  const comic = comics[0];
  assert.equal(comic.id, "starter-17");
  assert.equal(comic.sourceFile, "云端邮局.cbz");
  assert.match(comic.cover, /^data:image\//);
  assert.equal(comic.faceCount, 6);
  assert.equal(comic.pages.length, comic.faceCount);
  assert.ok(isImageBook(comic));
  assert.equal(readingLeafCount(comic), 3);
  const images = imagePageUrls(comic.pages);
  assert.equal(images.length, 6);
  assert.equal(new Set(images).size, 6);
  for (const image of images) assert.match(image, /^data:image\/(?:webp|png|jpeg);base64,/);
  assert.ok(comic.toc.length > 1);
  let previous = -1;
  for (const entry of comic.toc) {
    const location = getTocLocation(comic, entry);
    assert.deepEqual(entry.location, location);
    assert.equal(location.offset, 0);
    assert.equal(entry.pageIndex, Math.floor(location.index / 2));
    assert.ok(location.index > previous && location.index < comic.faceCount);
    previous = location.index;
  }
  assert.equal(comic.toc[0].location.index, 0);
});

test("createStarterLibrary returns independent copies", () => {
  const first = createStarterLibrary();
  const second = createStarterLibrary();
  assert.deepEqual(first, second);
  first[0].progress = 1;
  first[0].bookmarks.push(3);
  first[0].pages.pop();
  first[0].toc.pop();
  assert.notDeepEqual(first[0], second[0]);
  assert.equal(STARTER_BOOKS[0].progress, 0.38);
  assert.equal(STARTER_BOOKS[0].pages.length, 4);
  assert.equal(STARTER_BOOKS[0].bookmarks.length, 1);
  first.at(-1).toc[0].location.index = 5;
  assert.equal(second.at(-1).toc[0].location.index, 0);
});

test("an existing sample shelf gets the comic once without losing edits or restoring removed books", async () => {
  const key = "qiyue-reader-settings";
  const books = createStarterLibrary();
  const existing = [{ ...books[1], progress: 0.75, bookmarks: [1, 2], lastLocation: { index: 2, offset: 9 } }];
  const saved = new Map([[key, JSON.stringify({ state: { sampleLibrary: existing, settings: { theme: "dark" } }, version: 0 })]]);
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (name) => saved.get(name) ?? null,
        setItem: (name, value) => saved.set(name, value),
        removeItem: (name) => saved.delete(name),
      },
    },
  });
  try {
    const { useReaderStore } = await import("../src/store/readerStore.ts");
    const store = useReaderStore.getState;
    assert.deepEqual(store().sampleLibrary, [...existing, books.at(-1)]);
    assert.equal(store().settings.theme, "dark");
    assert.equal(JSON.parse(saved.get(key)).version, 1);

    // Handles older shelves that already contain the new sample, preserving its progress.
    const existingComic = { ...books.at(-1), progress: 0.5, bookmarks: [1] };
    saved.set(key, JSON.stringify({ state: { sampleLibrary: [...existing, existingComic] }, version: 0 }));
    await useReaderStore.persist.rehydrate();
    assert.deepEqual(store().sampleLibrary, [...existing, existingComic]);

    // Deleting the sample after migration is a persistent, ordinary shelf edit.
    store().removeBook("starter-17");
    await useReaderStore.persist.rehydrate();
    assert.deepEqual(store().sampleLibrary, existing);
    store().resetSampleLibrary();
    assert.deepEqual(store().sampleLibrary, books);
  } finally {
    if (oldWindow) Object.defineProperty(globalThis, "window", oldWindow);
    else delete globalThis.window;
  }
});
