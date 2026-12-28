import assert from "node:assert/strict";
import test from "node:test";
import { paginateText, titleFromFilename } from "../src/parsers/text.ts";

test("empty text yields a readable empty page", () => {
  assert.deepEqual(paginateText(" \r\n ", "Chapter"), [{ kind: "text", title: "Chapter", text: "" }]);
});

test("text pagination normalizes line endings and keeps the title on the first page", () => {
  const first = "a".repeat(600);
  const second = "b".repeat(650);
  const pages = paginateText(`  ${first}\r\n${second}\u00a0end  `, "Chapter");
  assert.equal(pages.length, 2);
  assert.equal(pages[0].text, first);
  assert.equal(pages[0].title, "Chapter");
  assert.equal(pages[1].text, `${second} end`);
  assert.equal(pages[1].title, undefined);
});

test("long unbroken text is split without dropping characters", () => {
  const text = "长".repeat(2001);
  const pages = paginateText(text);
  assert.deepEqual(pages.map((page) => page.text.length), [900, 900, 201]);
  assert.equal(pages.map((page) => page.text).join(""), text);
});

test("a useful word boundary is preferred when there is no line break", () => {
  const pages = paginateText(`${"a".repeat(600)} ${"b".repeat(400)}`);
  assert.deepEqual(pages.map((page) => page.text), ["a".repeat(600), "b".repeat(400)]);
});

test("filename titles remove only the final extension", () => {
  assert.equal(titleFromFilename("my.book.TXT"), "my.book");
  assert.equal(titleFromFilename(".txt"), "Untitled Book");
  assert.equal(titleFromFilename("no extension"), "no extension");
});
