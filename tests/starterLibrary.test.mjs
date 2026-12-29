import assert from "node:assert/strict";
import test from "node:test";
import { STARTER_BOOKS, createStarterLibrary } from "../src/data/starterBooks.ts";

test("starter library reproduces the 16-book showcase shelf in preview order", () => {
  assert.equal(STARTER_BOOKS.length, 16);
  assert.deepEqual(STARTER_BOOKS.slice(0, 4).map((book) => book.title), [
    "百年孤独",
    "瓦尔登湖",
    "局外人",
    "献给阿尔吉侬的花束",
  ]);
  assert.deepEqual(STARTER_BOOKS.slice(-4).map((book) => book.title), [
    "深度工作",
    "思考，快与慢",
    "围城",
    "活着",
  ]);
  assert.equal(new Set(STARTER_BOOKS.map((book) => book.id)).size, 16);
  assert.equal(new Set(STARTER_BOOKS.map((book) => book.title)).size, 16);
  assert.deepEqual([...new Set(STARTER_BOOKS.map((book) => book.format))].sort(), ["epub", "txt"]);
  assert.equal(STARTER_BOOKS.filter((book) => book.progress > 0).length, 4);
  assert.equal(STARTER_BOOKS.reduce((count, book) => count + book.bookmarks.length, 0), 4);
});

test("every starter book has artwork and readable sample pages", () => {
  for (const book of STARTER_BOOKS) {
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
});
