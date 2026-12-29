import assert from "node:assert/strict";
import { test } from "node:test";
import { InvalidLibraryDataError, loadLibrary, saveLibrary } from "../src/infrastructure/bookStorage.ts";

const currentBook = {
  id: "epub-1",
  title: "A book",
  cover: "data:image/png;base64,YQ==",
  pages: [{ kind: "text", title: "Chapter", text: "Hello" }],
  progress: 0.5,
  bookmarks: [1],
  toc: [{ label: "Chapter", pageIndex: 0 }],
  sourceFile: "book.epub",
  format: "epub",
};

// A readwrite transaction completes only when the test commits or rejects it.
function fakeStorage(initialBooks = []) {
  const records = new Map(initialBooks.map((book) => [book.id, book]));
  let startWrite;
  let closeCount = 0;
  const writeReady = new Promise((resolve) => { startWrite = resolve; });
  const indexedDB = {
    open(name, version) {
      assert.equal(name, "book-reader-library");
      assert.equal(version, 1);
      const request = {};
      const db = {
        close() { closeCount++; },
        transaction(name, mode) {
          assert.equal(name, "books");
          const staged = new Map(records);
          const tx = {
            objectStore(storeName) {
              assert.equal(storeName, "books");
              const getRequest = (result) => {
                const resultRequest = { result };
                setImmediate(() => {
                  resultRequest.onsuccess?.();
                  setImmediate(() => {
                    if (mode === "readonly") tx.oncomplete?.();
                    else startWrite({
                      commit() {
                        records.clear();
                        for (const [key, book] of staged) records.set(key, book);
                        tx.oncomplete?.();
                      },
                      fail() {
                        tx.error = new Error("quota exceeded");
                        tx.onerror?.();
                      },
                    });
                  });
                });
                return resultRequest;
              };
              return {
                getAll: () => getRequest([...records.values()]),
                getAllKeys: () => getRequest([...records.keys()]),
                put: (book) => staged.set(book.id, book),
                delete: (key) => staged.delete(key),
              };
            },
          };
          return tx;
        },
      };
      setImmediate(() => { request.result = db; request.onsuccess?.(); });
      return request;
    },
  };
  return { indexedDB, records, writeReady, get closeCount() { return closeCount; } };
}

async function withStorage(run, initialBooks = []) {
  const previousIndexedDB = globalThis.indexedDB;
  const previousLocalStorage = globalThis.localStorage;
  const fake = fakeStorage(initialBooks);
  globalThis.indexedDB = fake.indexedDB;
  globalThis.localStorage = { getItem() { throw new Error("localStorage must not be read"); } };
  try { await run(fake); }
  finally {
    if (previousIndexedDB === undefined) delete globalThis.indexedDB;
    else globalThis.indexedDB = previousIndexedDB;
    if (previousLocalStorage === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previousLocalStorage;
  }
}

test("loads current books without modifying their data", async () => {
  await withStorage(async (storage) => {
    assert.deepEqual(await loadLibrary(), [currentBook]);
    assert.deepEqual(storage.records.get(currentBook.id), currentBook);
    assert.equal(storage.closeCount, 1);
  }, [currentBook]);
});

test("an empty database remains empty without reading localStorage", async () => {
  await withStorage(async (storage) => {
    assert.deepEqual(await loadLibrary(), []);
    assert.equal(storage.records.size, 0);
    assert.equal(storage.closeCount, 1);
  });
});

test("preserves precise reading locations, annotation records and per-book settings", async () => {
  const upgraded = {
    ...currentBook,
    lastLocation: { index: 0, offset: 2 },
    toc: [{ label: "Chapter", pageIndex: 0, location: { index: 0, offset: 0 }, depth: 1 }],
    annotations: [{
      id: "excerpt-1", kind: "excerpt", color: "gold", location: { index: 0, offset: 1 },
      endOffset: 4, quote: "ell", createdAt: 123, updatedAt: 124,
    }],
    readingSettings: { theme: "day", fontSize: 20 },
  };
  await withStorage(async (storage) => {
    assert.deepEqual(await loadLibrary(), [upgraded]);
    const saving = saveLibrary([upgraded]);
    const write = await storage.writeReady;
    write.commit();
    await saving;
    assert.deepEqual(storage.records.get(upgraded.id), upgraded);
  }, [upgraded]);
});

test("saves a current snapshot only after its transaction commits", async () => {
  const replacement = { ...currentBook, id: "epub-2" };
  await withStorage(async (storage) => {
    let finished = false;
    const saving = saveLibrary([replacement]).then(() => { finished = true; });
    const write = await storage.writeReady;
    assert.equal(finished, false);
    assert.deepEqual([...storage.records.values()], [currentBook]);
    write.commit();
    await saving;
    assert.deepEqual([...storage.records.values()], [replacement]);
    assert.equal(storage.closeCount, 1);
  }, [currentBook]);
});

test("rejects unsupported stored data without changing the database", async () => {
  const outdated = { ...currentBook, pages: ["old image"] };
  await withStorage(async (storage) => {
    await assert.rejects(loadLibrary(), InvalidLibraryDataError);
    assert.deepEqual([...storage.records.values()], [outdated]);
    assert.equal(storage.closeCount, 1);
  }, [outdated]);
});

test("rejects incomplete PDF data without changing the database", async () => {
  const invalidPdf = { ...currentBook, format: "pdf", sourceFile: "book.pdf", faceCount: 1 };
  await withStorage(async (storage) => {
    await assert.rejects(loadLibrary(), InvalidLibraryDataError);
    assert.deepEqual([...storage.records.values()], [invalidPdf]);
  }, [invalidPdf]);
});

test("a failed save leaves the existing snapshot intact and closes the database", async () => {
  const replacement = { ...currentBook, id: "epub-2" };
  await withStorage(async (storage) => {
    const saving = saveLibrary([replacement]);
    const write = await storage.writeReady;
    const rejected = assert.rejects(saving, /quota exceeded/);
    write.fail();
    await rejected;
    assert.deepEqual([...storage.records.values()], [currentBook]);
    assert.equal(storage.closeCount, 1);
  }, [currentBook]);
});

test("rejects invalid snapshots before opening a write transaction", async () => {
  const invalid = { ...currentBook, sourceFile: undefined };
  await withStorage(async (storage) => {
    await assert.rejects(saveLibrary([invalid]), InvalidLibraryDataError);
    assert.deepEqual([...storage.records.values()], [currentBook]);
    assert.equal(storage.closeCount, 0);
  }, [currentBook]);
});
