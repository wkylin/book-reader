import assert from "node:assert/strict";
import test from "node:test";
import { createLibraryBackup, readLibraryBackup } from "../src/features/shelf/libraryBackup.ts";

test("a library backup restores text, PDF bytes and reading records with their original IDs", async () => {
  const text = {
    id: "txt-1", format: "txt", sourceFile: "notes.txt", title: "札记", cover: "",
    pages: [{ kind: "text", text: "风吹过窗前。" }], toc: [], bookmarks: [], progress: 0.4,
    lastLocation: { index: 0, offset: 2 }, lastReadAt: 20,
    annotations: [{ id: "note-1", kind: "note", color: "gold", location: { index: 0, offset: 2 }, note: "重读" }],
  };
  const pdf = {
    ...text, id: "pdf-2", format: "pdf", sourceFile: "images.pdf", pages: [], faceCount: 2,
    pdfBlob: new Blob(["%PDF-1.7\n"], { type: "application/pdf" }),
  };
  const source = new Map([[text.id, text], [pdf.id, pdf]]);
  const archive = await createLibraryBackup([...source.keys()], async (id) => source.get(id));
  const [textCopy, pdfCopy] = await readLibraryBackup(archive);
  assert.deepEqual(textCopy, text);
  assert.deepEqual({ ...pdfCopy, pdfBlob: undefined }, { ...pdf, pdfBlob: undefined });
  assert.equal(await pdfCopy.pdfBlob.text(), await pdf.pdfBlob.text());
  await assert.rejects(readLibraryBackup(new Blob(["{}"])));
});
