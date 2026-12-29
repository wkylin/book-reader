import assert from "node:assert/strict";
import { test } from "node:test";
import { fromBookPosition, highlightedText, splitReaderParagraphs, toBookPosition } from "../src/features/reader/readerContent.ts";

test("source offsets track text across reflow including supplementary Unicode characters", () => {
  const book = { pages: [{ kind: "text", title: "📚 第一章", text: "晨光😀落在书页上。" }] };
  const source = { index: 0, offset: 4 };
  const physical = toBookPosition(book, source);
  assert.equal(physical.offset, Array.from("📚 第一章晨光😀").length);
  assert.deepEqual(fromBookPosition(book, physical), source);
  assert.deepEqual(fromBookPosition(book, { index: 0, offset: 2 }), { index: 0, offset: 0 });
});

test("paragraph spacing never changes stored character offsets", () => {
  const source = "第一段。\n下一行。\n\n第二段。\n\n\n最后。";
  const paragraphs = splitReaderParagraphs(source);
  assert.equal(paragraphs.map(({ text, separator }) => text + separator).join(""), source);
  for (const paragraph of paragraphs) assert.equal(source.slice(paragraph.start, paragraph.start + paragraph.text.length), paragraph.text);
});

test("overlapping highlights preserve the full text and their anchor ranges", () => {
  const highlights = [
    { id: "a", kind: "highlight", location: { index: 0, offset: 6 }, endOffset: 9, color: "gold" },
    { id: "b", kind: "highlight", location: { index: 0, offset: 8 }, endOffset: 11, color: "rose" },
  ];
  const runs = highlightedText("abcdefgh", 4, highlights);
  assert.equal(runs.map((run) => run.text).join(""), "abcdefgh");
  assert.deepEqual(runs.map((run) => [run.text, run.annotation?.id]), [
    ["ab", undefined], ["cd", "a"], ["e", "b"], ["fg", "b"], ["h", undefined],
  ]);
});

test("notes can underline the same characters as highlights without losing either record", () => {
  const runs = highlightedText("abcdef", 0, [
    { id: "highlight", kind: "highlight", location: { index: 0, offset: 1 }, endOffset: 5, color: "gold" },
    { id: "note", kind: "note", location: { index: 0, offset: 2 }, endOffset: 4, color: "moss" },
  ]);
  assert.deepEqual(runs.map(({ text, annotation, note }) => [text, annotation?.id, note?.id]), [
    ["a", undefined, undefined], ["b", "highlight", undefined], ["cd", "highlight", "note"],
    ["e", "highlight", undefined], ["f", undefined, undefined],
  ]);
});
