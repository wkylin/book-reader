import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { IDBFactory } from "fake-indexeddb";
import { InvalidLibraryDataError, loadFullBook, loadLibraryIndex, saveLibraryChanges } from "../src/infrastructure/bookStorage.ts";

const book = {
  id: "epub-1", title: "A book", cover: "", pages: [{ kind: "text", title: "Chapter", text: "Hello" }],
  progress: 0.5, bookmarks: [], toc: [{ label: "Chapter", pageIndex: 0 }], sourceFile: "book.epub", format: "epub",
};
const note = id => ({ id, kind: "note", color: "moss", location: { index: 0, offset: 2 }, note: id });
beforeEach(() => { globalThis.indexedDB = new IDBFactory(); });

function createOldLibrary(books) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("book-reader-library", 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore("books", { keyPath: "id" });
      for (const entry of books) store.put(entry);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { request.result.close(); resolve(); };
  });
}

test("keeps an empty library empty and loads only summaries on startup", async () => {
  assert.deepEqual(await loadLibraryIndex(), { books: [], isolated: [] });
  const file = new Blob(["PDF data"], { type: "application/pdf" });
  await saveLibraryChanges([], [book, { ...book, id: "pdf-2", format: "pdf", pdfBlob: file, pages: [], faceCount: 12 }]);
  const { books } = await loadLibraryIndex();
  assert.equal(books.length, 2);
  assert.ok(books.every(entry => !("pages" in entry) && !("pdfBlob" in entry)));
  assert.equal(books[0].contentInfo.blurb, "Hello");
  assert.equal(books[1].contentInfo.locationCount, 12);
  const [text, pdf] = await Promise.all(books.map(loadFullBook));
  assert.deepEqual(text.pages, book.pages);
  assert.equal(await pdf.pdfBlob.text(), "PDF data");
});

test("migrates legacy progress, original PDF, annotations and preferences atomically; isolates bad rows", async () => {
  const original = { ...book, annotations: [note("one")], readingSettings: { theme: "day" }, lastLocation: { index: 0, offset: 3 } };
  const pdf = { ...book, id: "pdf-2", format: "pdf", pdfBlob: new Blob(["legacy PDF"]), pages: [], faceCount: 8 };
  await createOldLibrary([original, pdf, { ...book, id: "bad", pages: ["unsupported"] }, { ...book, id: "starter-01" }]);
  const index = await loadLibraryIndex();
  assert.equal(index.books.length, 2);
  assert.equal(await (await loadFullBook(index.books[1])).pdfBlob.text(), "legacy PDF");
  assert.deepEqual(index.isolated, [{ store: "legacy", key: "bad" }]);
  const restored = await loadFullBook(index.books[0]);
  for (const [key, value] of Object.entries(original)) assert.deepEqual(restored[key], value);
  await saveLibraryChanges(index.books, []);
  const next = await loadLibraryIndex();
  assert.deepEqual(next, { books: [], isolated: index.isolated });
});

test("independent tabs can import and annotate without overwriting each other's work", async () => {
  const other = { ...book, id: "epub-2" };
  await Promise.all([saveLibraryChanges([], [book]), saveLibraryChanges([], [other])]);
  const a = (await loadLibraryIndex()).books;
  const b = (await loadLibraryIndex()).books;
  assert.equal(a.length, 2);
  await Promise.all([
    saveLibraryChanges(a, [{ ...a[0], annotations: [note("A")], readingSettings: { theme: "day" } }, a[1]]),
    saveLibraryChanges(b, [{ ...b[0], annotations: [note("B")], readingSettings: { fontSize: 22 } }, b[1]]),
  ]);
  const [first] = (await loadLibraryIndex()).books;
  assert.deepEqual(new Set(first.annotations.map(entry => entry.id)), new Set(["A", "B"]));
  assert.deepEqual(first.readingSettings, { theme: "day", fontSize: 22 });
});

test("deletion is explicit and a stale tab writing its position cannot resurrect a removed book", async () => {
  const other = { ...book, id: "epub-2" };
  await saveLibraryChanges([], [book]);
  const a = (await loadLibraryIndex()).books;
  await saveLibraryChanges([], [other]);
  await saveLibraryChanges(a, []);
  await saveLibraryChanges(a, [{ ...a[0], progress: 0.8 }]);
  assert.deepEqual((await loadLibraryIndex()).books.map(entry => entry.id), [other.id]);
  await assert.rejects(loadFullBook(a[0]), InvalidLibraryDataError);
});

test("a stale annotation edit merges deletions by ID and keeps the numeric bookmark summary", async () => {
  const legacyBook = { ...book, bookmarks: [0] };
  await saveLibraryChanges([], [legacyBook]);
  const [{ ...stored }] = (await loadLibraryIndex()).books;
  const local = { ...stored, annotations: [note("local")], bookmarks: [] };
  await saveLibraryChanges([stored], [local]);
  await saveLibraryChanges([stored], [{ ...stored, progress: 1 }]);
  const [result] = (await loadLibraryIndex()).books;
  assert.equal(result.progress, 1);
  assert.deepEqual(result.annotations, [note("local")]);
  assert.deepEqual(result.bookmarks, []);
});

test("invalid imports and failed transactions leave earlier records intact", async () => {
  await saveLibraryChanges([], [book]);
  await assert.rejects(saveLibraryChanges([], [{ ...book, id: "bad", sourceFile: undefined }]), InvalidLibraryDataError);
  // The second insertion collides with an ID committed in another tab.
  await assert.rejects(saveLibraryChanges([], [{ ...book, id: "new" }, book]));
  assert.deepEqual((await loadLibraryIndex()).books.map(row => row.id), [book.id]);
});

test("a concurrent first edit to a legacy numeric bookmark does not bring back a removed mark", async () => {
  await saveLibraryChanges([], [{ ...book, bookmarks: [0] }]);
  const a = (await loadLibraryIndex()).books;
  const b = (await loadLibraryIndex()).books;
  await saveLibraryChanges(a, [{ ...a[0], annotations: [], bookmarks: [] }]);
  const legacyMark = { id: "legacy-bookmark-0", kind: "bookmark", location: { index: 0, offset: 0 }, color: "gold" };
  await saveLibraryChanges(b, [{ ...b[0], annotations: [legacyMark, note("later")] }]);
  const [result] = (await loadLibraryIndex()).books;
  assert.deepEqual(result.annotations, [note("later")]);
  assert.deepEqual(result.bookmarks, []);
});
