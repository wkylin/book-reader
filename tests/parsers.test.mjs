import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import JSZip from "jszip";
import { createServer } from "vite";

let server;
let parseBookFile;

before(async () => {
  // Vite resolves the same extensionless imports and ?url assets used by the browser.
  server = await createServer({
    configFile: false,
    server: { middlewareMode: true, ws: false, watch: null },
    appType: "custom",
    optimizeDeps: { noDiscovery: true },
  });
  ({ parseBookFile } = await server.ssrLoadModule("/src/parsers/index.ts"));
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
