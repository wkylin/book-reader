import {
  compareLocations, getBookAnnotations, isImageBook, locationCount, locationToLeaf,
  type BookMeta, type BookSummary, type ReaderAnnotation, type ReadingLocation, type ShelfBook,
} from "../domain/book.ts";

const DB_NAME = "book-reader-library";
// The original store now retains only records we cannot migrate safely.
const LEGACY = "books";
const CATALOG = "catalog";
const CONTENT = "content";
const READING = "reading";

export class InvalidLibraryDataError extends Error {
  constructor() {
    super("Stored book data does not match the current format.");
    this.name = "InvalidLibraryDataError";
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);
    let abandoned = false;
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LEGACY)) db.createObjectStore(LEGACY, { keyPath: "id" });
      const tx = request.transaction!;
      for (const name of [CATALOG, CONTENT, READING]) db.createObjectStore(name, { keyPath: "id" });
      const cursor = tx.objectStore(LEGACY).openCursor();
      cursor.onsuccess = () => {
        const row = cursor.result;
        if (!row) return;
        if (isCurrentBook(row.value)) {
          // Old installations put the immutable examples into the personal library.
          if (!/^starter-\d{2}$/.test(row.value.id)) writeNewBook(tx, row.value);
          row.delete();
        }
        row.continue();
      };
    };
    request.onsuccess = () => {
      if (abandoned) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => reject(request.error ?? new Error("Failed to open book storage"));
    request.onblocked = () => {
      abandoned = true;
      reject(new Error("Book storage is blocked by another open tab."));
    };
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Book storage request failed"));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Book storage transaction failed"));
    tx.onabort = () => reject(tx.error ?? new Error("Book storage transaction aborted"));
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function isPage(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (value.kind === "image") return typeof value.src === "string" && (value.alt === undefined || typeof value.alt === "string");
  return value.kind === "text" && typeof value.text === "string" &&
    (value.title === undefined || typeof value.title === "string");
}

function isIndex(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function isLocation(value: unknown): value is ReadingLocation {
  return isRecord(value) && isIndex(value.index) && isIndex(value.offset);
}

function isAnnotation(value: unknown): boolean {
  if (!isRecord(value) || typeof value.id !== "string" || !value.id ||
      typeof value.kind !== "string" || !["bookmark", "highlight", "note", "excerpt"].includes(value.kind) ||
      typeof value.color !== "string" || !["gold", "moss", "rose"].includes(value.color) || !isLocation(value.location)) return false;
  return (value.endOffset === undefined || (isIndex(value.endOffset) && value.endOffset >= value.location.offset)) &&
    (value.title === undefined || typeof value.title === "string") &&
    (value.quote === undefined || typeof value.quote === "string") &&
    (value.note === undefined || typeof value.note === "string") &&
    (value.tag === undefined || typeof value.tag === "string") &&
    (value.createdAt === undefined || isIndex(value.createdAt)) &&
    (value.updatedAt === undefined || isIndex(value.updatedAt));
}

function validBookFields(value: Record<string, unknown>): boolean {
  return typeof value.id === "string" && Boolean(value.id) && typeof value.title === "string" &&
    typeof value.cover === "string" && typeof value.sourceFile === "string" && Boolean(value.sourceFile) &&
    typeof value.format === "string" && ["pdf", "epub", "fb2", "txt", "cbz"].includes(value.format) &&
    typeof value.progress === "number" && Number.isFinite(value.progress) && value.progress >= 0 && value.progress <= 1 &&
    Array.isArray(value.bookmarks) && value.bookmarks.every(isIndex) &&
    Array.isArray(value.toc) && value.toc.every((entry: unknown) =>
      isRecord(entry) && typeof entry.label === "string" && isIndex(entry.pageIndex) &&
      (entry.location === undefined || isLocation(entry.location)) &&
      (entry.depth === undefined || isIndex(entry.depth))) &&
    (value.lastLocation === undefined || isLocation(value.lastLocation)) &&
    (value.lastReadAt === undefined || isIndex(value.lastReadAt)) &&
    (value.annotations === undefined || (Array.isArray(value.annotations) && value.annotations.every(isAnnotation))) &&
    (value.readingSettings === undefined || (isRecord(value.readingSettings) && !Array.isArray(value.readingSettings)));
}

export function isCurrentBook(value: unknown): value is BookMeta {
  if (!isRecord(value) || "contentInfo" in value || !validBookFields(value) || !Array.isArray(value.pages) || !value.pages.every(isPage)) return false;
  if (value.format === "pdf" || value.format === "cbz") {
    if (!isIndex(value.faceCount) || value.faceCount < 1) return false;
    return value.format === "pdf" ? value.pdfBlob instanceof Blob : value.pdfBlob === undefined;
  }
  return value.pdfBlob === undefined && value.faceCount === undefined;
}

type ReadingRecord = Pick<BookMeta, "id" | "progress" | "bookmarks" | "annotations" | "readingSettings" | "lastLocation" | "lastReadAt">;
type CatalogRecord = Omit<BookSummary, Exclude<keyof ReadingRecord, "id">>;
type BookPayload = Pick<BookMeta, "id" | "pages" | "faceCount" | "pdfBlob">;

function readingRecord(book: ShelfBook): ReadingRecord {
  const { id, progress, bookmarks, annotations, readingSettings, lastLocation, lastReadAt } = book;
  return { id, progress, bookmarks, annotations, readingSettings, lastLocation, lastReadAt };
}

function catalogRecord(book: BookMeta): CatalogRecord {
  const { id, format, sourceFile, cover, title, toc, pages } = book;
  const firstText = pages.find(page => page.kind === "text" && page.text.trim());
  return {
    id, format, sourceFile, cover, title, toc,
    contentInfo: {
      locationCount: locationCount(book), imageOnly: isImageBook(book),
      blurb: firstText?.kind === "text" ? firstText.text.replace(/\s+/g, " ").trim().slice(0, 79) : "",
    },
  };
}

/** Produce the metadata shown after a committed book is closed. */
export function shelfRecord(book: ShelfBook): ShelfBook {
  if ("contentInfo" in book) return book;
  return { ...catalogRecord(book), ...readingRecord(book) };
}

function writeNewBook(tx: IDBTransaction, book: BookMeta) {
  const { id, pages, faceCount, pdfBlob } = book;
  tx.objectStore(CATALOG).add(catalogRecord(book));
  tx.objectStore(CONTENT).add({ id, pages, faceCount, pdfBlob } satisfies BookPayload);
  tx.objectStore(READING).add(readingRecord(book));
}

function isSummary(book: unknown): book is BookSummary {
  if (!isRecord(book) || !isRecord(book.contentInfo)) return false;
  const { contentInfo } = book;
  if (!isIndex(contentInfo.locationCount) || contentInfo.locationCount < 1 || typeof contentInfo.imageOnly !== "boolean" ||
      typeof contentInfo.blurb !== "string") return false;
  return validBookFields(book);
}

interface IsolatedRecord { store: "legacy" | "catalog"; key: IDBValidKey }

export async function loadLibraryIndex(): Promise<{ books: BookSummary[]; isolated: IsolatedRecord[] }> {
  const db = await openDb();
  try {
    const tx = db.transaction([CATALOG, READING, LEGACY], "readonly");
    const [catalog, states, legacyKeys] = await Promise.all([
      requestToPromise<CatalogRecord[]>(tx.objectStore(CATALOG).getAll()),
      requestToPromise<ReadingRecord[]>(tx.objectStore(READING).getAll()),
      requestToPromise(tx.objectStore(LEGACY).getAllKeys()),
      transactionDone(tx),
    ]);
    const reading = new Map(states.map(state => [state.id, state]));
    const isolated: IsolatedRecord[] = legacyKeys.map(key => ({ key, store: "legacy" }));
    const books: BookSummary[] = [];
    for (const entry of catalog) {
      const book = { ...entry, ...reading.get(entry.id) };
      if (isSummary(book)) books.push(book);
      else isolated.push({ key: entry.id, store: "catalog" });
    }
    return { books, isolated };
  } finally {
    db.close();
  }
}

export async function loadFullBook(summary: BookSummary): Promise<BookMeta> {
  const db = await openDb();
  try {
    const tx = db.transaction(CONTENT, "readonly");
    const [payload] = await Promise.all([requestToPromise<BookPayload | undefined>(tx.objectStore(CONTENT).get(summary.id)), transactionDone(tx)]);
    if (!payload) throw new InvalidLibraryDataError();
    const { contentInfo: _, ...meta } = summary;
    const book = { ...meta, ...payload };
    if (!isCurrentBook(book)) throw new InvalidLibraryDataError();
    return book;
  } finally {
    db.close();
  }
}

function sameAnnotation(before: ReaderAnnotation | undefined, after: ReaderAnnotation) {
  if (!before) return false;
  if (before === after) return true;
  return compareLocations(before.location, after.location) === 0 &&
    (["kind", "endOffset", "quote", "title", "note", "tag", "color", "createdAt", "updatedAt"] as const)
      .every(field => before[field] === after[field]);
}

function mergeAnnotations(current: ReadingRecord, before: ShelfBook, after: ShelfBook) {
  const base = getBookAnnotations(before);
  const next = getBookAnnotations(after);
  const baseById = new Map(base.map(note => [note.id, note]));
  const nextIds = new Set(next.map(note => note.id));
  const merged = new Map(getBookAnnotations({ ...after, ...current }).map(note => [note.id, note]));
  for (const entry of base) {
    if (!nextIds.has(entry.id)) merged.delete(entry.id);
  }
  for (const entry of next) {
    if (!sameAnnotation(baseById.get(entry.id), entry)) merged.set(entry.id, entry);
  }
  const annotations: ReaderAnnotation[] = [...merged.values()].sort((a, b) =>
    compareLocations(a.location, b.location) || (a.createdAt ?? 0) - (b.createdAt ?? 0));
  const bookmarks = [...new Set(annotations.filter(note => note.kind === "bookmark").map(note => locationToLeaf(after, note.location)))];
  return { annotations, bookmarks };
}

function readingChanged(before: ShelfBook, after: ShelfBook) {
  return before.progress !== after.progress || before.lastLocation !== after.lastLocation ||
    before.lastReadAt !== after.lastReadAt || before.readingSettings !== after.readingSettings ||
    before.annotations !== after.annotations || before.bookmarks !== after.bookmarks;
}

async function updateBookRecords(tx: IDBTransaction, before: ShelfBook, after: ShelfBook) {
  if (readingChanged(before, after)) {
    const store = tx.objectStore(READING);
    // IndexedDB serializes readwrite transactions across tabs, so this is the most recently committed version.
    const current = await requestToPromise<ReadingRecord | undefined>(store.get(after.id));
    if (!current) return; // A different tab explicitly removed the book.
    if (before.progress !== after.progress || before.lastLocation !== after.lastLocation) {
      current.progress = after.progress;
      current.lastLocation = after.lastLocation;
    }
    if (before.lastReadAt !== after.lastReadAt) current.lastReadAt = Math.max(current.lastReadAt ?? 0, after.lastReadAt ?? 0);
    if (before.readingSettings !== after.readingSettings) {
      const previous = before.readingSettings ?? {};
      const next = after.readingSettings ?? {};
      const merged = { ...current.readingSettings };
      for (const key of Object.keys({ ...previous, ...next }) as (keyof typeof merged)[]) {
        if (previous[key] === next[key]) continue;
        if (next[key] === undefined) delete merged[key];
        else Object.assign(merged, { [key]: next[key] });
      }
      current.readingSettings = Object.keys(merged).length ? merged : undefined;
    }
    if (before.annotations !== after.annotations || before.bookmarks !== after.bookmarks) {
      Object.assign(current, mergeAnnotations(current, before, after));
    }
    store.put(current);
  }
  if (before.cover !== after.cover) {
    const store = tx.objectStore(CATALOG);
    const entry = await requestToPromise<CatalogRecord | undefined>(store.get(after.id));
    if (entry) store.put({ ...entry, cover: after.cover });
  }
}

/** Apply only local changes since this tab's last commit. An absent, never-seen ID is not a deletion. */
export async function saveLibraryChanges(before: ShelfBook[], after: ShelfBook[]) {
  const previous = new Map(before.map(book => [book.id, book]));
  const next = new Map(after.map(book => [book.id, book]));
  const added = after.filter(book => !previous.has(book.id));
  const removed = before.filter(book => !next.has(book.id));
  const updated = after.flatMap(book => {
    const old = previous.get(book.id);
    return old && old !== book && (old.cover !== book.cover || readingChanged(old, book)) ? [{ old, book }] : [];
  });
  if (!added.length && !removed.length && !updated.length) return;
  for (const book of added) if (!isCurrentBook(book)) throw new InvalidLibraryDataError();
  const db = await openDb();
  try {
    const tx = db.transaction([CATALOG, CONTENT, READING], "readwrite");
    const done = transactionDone(tx);
    try {
      for (const book of added) if (!("contentInfo" in book)) writeNewBook(tx, book);
      for (const book of removed) {
        for (const name of [CATALOG, CONTENT, READING]) tx.objectStore(name).delete(book.id);
      }
      await Promise.all(updated.map(({ old, book }) => updateBookRecords(tx, old, book)));
    } catch (error) {
      try { tx.abort(); } catch { /* Already aborted. */ }
      await done.catch(() => undefined);
      throw error;
    }
    await done;
  } finally {
    db.close();
  }
}

async function encodeRecoveryValue(value: unknown): Promise<unknown> {
  if (value instanceof Blob) {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(value);
    });
    return { type: "Blob", data };
  }
  if (Array.isArray(value)) return Promise.all(value.map(encodeRecoveryValue));
  if (!isRecord(value)) return value;
  return Object.fromEntries(await Promise.all(Object.entries(value).map(async ([key, item]) => [key, await encodeRecoveryValue(item)])));
}

export async function exportIsolatedRecords(records: IsolatedRecord[]) {
  const db = await openDb();
  try {
    const tx = db.transaction([LEGACY, CATALOG, CONTENT, READING], "readonly");
    const [rows] = await Promise.all([Promise.all(records.map(async ({ key, store }) => {
      if (store === "legacy") return requestToPromise(tx.objectStore(LEGACY).get(key));
      const pairs = await Promise.all([CATALOG, CONTENT, READING].map(async name => [name, await requestToPromise(tx.objectStore(name).get(key))]));
      return Object.fromEntries(pairs);
    })), transactionDone(tx)]);
    const data = await encodeRecoveryValue(rows);
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "栖页-待恢复书籍.json";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    db.close();
  }
}
