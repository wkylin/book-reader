import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import JSZip from "jszip";
import { createServer } from "vite";

let server;
let parseBookFile;
let readPdfOutline;

before(async () => {
  // Vite resolves the same extensionless imports and ?url assets used by the browser.
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true, ws: false, watch: null },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
  });
  ({ parseBookFile } = await server.ssrLoadModule("/src/parsers/index.ts"));
  ({ readPdfOutline } = await server.ssrLoadModule("/src/parsers/pdf.ts"));
});

after(async () => {
  await server?.close();
});

test("dispatches an uppercase TXT file and returns readable content", async () => {
  const oldDocument = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => null }) };
  try {
    const book = await parseBookFile(new File(["First line\nSecond line"], "My book.TXT"));
    assert.equal(book.format, "txt");
    assert.equal(book.title, "My book");
    assert.equal(book.pages[0].text, "First line\nSecond line");
    assert.deepEqual(book.toc, [{ label: "My book", pageIndex: 0 }]);
  } finally {
    if (oldDocument === undefined) delete globalThis.document;
    else globalThis.document = oldDocument;
  }
});

test("rejects unsupported extensions with a useful error", async () => {
  await assert.rejects(parseBookFile(new File(["x"], "book.doc")), /Supported files/);
});

test("rejects a CBZ archive with no readable images", async () => {
  const zip = new JSZip();
  zip.file("readme.txt", "no images");
  const bytes = await zip.generateAsync({ type: "uint8array" });
  await assert.rejects(parseBookFile(new File([bytes], "empty.cbz")), /does not contain any images/);
});

test("recognizes standalone TXT chapter headings without dropping the preface", async () => {
  const previous = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => null }) };
  try {
    const book = await parseBookFile(new File(["题记\n\n第一章 清晨\n打开窗户。\n第二章 黄昏\n合上书页。"], "试读.txt"));
    assert.deepEqual(book.toc.map((entry) => [entry.label, entry.location.index]), [
      ["试读", 0], ["第一章 清晨", 1], ["第二章 黄昏", 2],
    ]);
    assert.equal(book.pages[0].text, "题记");
    assert.equal(book.pages[1].text, "打开窗户。");
    assert.equal(book.pages[2].text, "合上书页。");
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
});

test("preserves PDF outline depth and physical-page destinations", async () => {
  const pdf = {
    numPages: 10,
    getOutline: async () => [
      { title: "First", dest: "named", items: [{ title: "Subsection", dest: [{ num: 8, gen: 0 }], items: [] }] },
      { title: "External", dest: null, items: [] },
      { title: "Last", dest: [9], items: [] },
    ],
    getDestination: async () => [1],
    getPageIndex: async () => 4,
  };
  assert.deepEqual(await readPdfOutline(pdf), [
    { label: "First", pageIndex: 0, location: { index: 1, offset: 0 }, depth: 0 },
    { label: "Subsection", pageIndex: 2, location: { index: 4, offset: 0 }, depth: 1 },
    { label: "Last", pageIndex: 4, location: { index: 9, offset: 0 }, depth: 0 },
  ]);
});

test("CBZ chapter folders keep physical image indices and matching legacy leaves", async () => {
  const previous = globalThis.FileReader;
  globalThis.FileReader = class {
    async readAsDataURL(blob) {
      this.result = `data:${blob.type};base64,${Buffer.from(await blob.arrayBuffer()).toString("base64")}`;
      this.onload();
    }
  };
  try {
    const zip = new JSZip();
    zip.file("Chapter 1/01.jpg", new Uint8Array([1]));
    zip.file("Chapter 1/02.jpg", new Uint8Array([2]));
    zip.file("Chapter 1/03.jpg", new Uint8Array([3]));
    zip.file("Chapter 2/01.jpg", new Uint8Array([4]));
    const bytes = await zip.generateAsync({ type: "uint8array" });
    const book = await parseBookFile(new File([bytes], "comic.cbz"));
    assert.deepEqual(book.toc.map(({ label, pageIndex, location }) => [label, pageIndex, location.index]), [
      ["Chapter 1", 0, 0], ["Chapter 2", 1, 3],
    ]);
  } finally {
    if (previous === undefined) delete globalThis.FileReader;
    else globalThis.FileReader = previous;
  }
});

test("TXT reads UTF-8, Chinese legacy encoding and UTF-16 without replacement characters", async () => {
  const previous = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => null }) };
  try {
    const gbk = new Uint8Array([0xc4, 0xe3, 0xba, 0xc3]);
    const utf16 = new Uint8Array([0xff, 0xfe, 0x60, 0x4f, 0x7d, 0x59]);
    for (const input of ["你好", gbk, utf16]) {
      const book = await parseBookFile(new File([input], "三种编码.txt"));
      assert.equal(book.pages[0].text, "你好");
    }
    await assert.rejects(parseBookFile(new File(["\n  "], "empty.txt")), /does not contain any readable pages/);
    await assert.rejects(parseBookFile(new File([new Uint8Array([0xff])], "bad.txt")), /Unsupported TXT encoding/);
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
});
