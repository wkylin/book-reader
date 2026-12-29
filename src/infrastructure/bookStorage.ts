import type { BookMeta, ReadingLocation } from "../domain/book";

const DB_NAME = "book-reader-library";
const STORE = "books";

export class InvalidLibraryDataError extends Error {
  constructor() {
    super("Stored book data does not match the current format.");
    this.name = "InvalidLibraryDataError";
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    let abandoned = false;
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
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
  if (value.kind === "image") return typeof value.src === "string";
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

function isCurrentBook(value: unknown): value is BookMeta {
  if (!isRecord(value)) return false;
  const formats = ["pdf", "epub", "fb2", "txt", "cbz"];
  if (typeof value.id !== "string" || !value.id || typeof value.title !== "string" ||
      typeof value.cover !== "string" || typeof value.sourceFile !== "string" || !value.sourceFile ||
      typeof value.format !== "string" || !formats.includes(value.format) ||
      typeof value.progress !== "number" || !Number.isFinite(value.progress) ||
      value.progress < 0 || value.progress > 1 ||
      !Array.isArray(value.pages) || !value.pages.every(isPage) ||
      !Array.isArray(value.bookmarks) || !value.bookmarks.every(isIndex) ||
      !Array.isArray(value.toc) || !value.toc.every((entry: unknown) =>
        isRecord(entry) && typeof entry.label === "string" && isIndex(entry.pageIndex) &&
        (entry.location === undefined || isLocation(entry.location)) &&
        (entry.depth === undefined || isIndex(entry.depth))) ||
      (value.lastLocation !== undefined && !isLocation(value.lastLocation)) ||
      (value.annotations !== undefined && (!Array.isArray(value.annotations) || !value.annotations.every(isAnnotation))) ||
      (value.readingSettings !== undefined && (!isRecord(value.readingSettings) || Array.isArray(value.readingSettings)))) return false;

  if (value.format === "pdf" || value.format === "cbz") {
    if (typeof value.faceCount !== "number" || !Number.isInteger(value.faceCount) || value.faceCount < 1) return false;
    return value.format === "pdf" ? value.pdfBlob instanceof Blob : value.pdfBlob === undefined;
  }
  return value.pdfBlob === undefined && value.faceCount === undefined;
}

function assertCurrentBooks(books: unknown): asserts books is BookMeta[] {
  if (!Array.isArray(books) || !books.every(isCurrentBook)) throw new InvalidLibraryDataError();
}

export async function loadLibrary(): Promise<BookMeta[]> {
  const db = await openDb();
  let books: unknown;
  try {
    const tx = db.transaction(STORE, "readonly");
    books = await requestToPromise(tx.objectStore(STORE).getAll());
    await transactionDone(tx);
  } finally {
    db.close();
  }
  assertCurrentBooks(books);
  return books;
}

export async function saveLibrary(books: BookMeta[]): Promise<void> {
  assertCurrentBooks(books);
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const existing = await requestToPromise(store.getAllKeys());
    const ids = new Set(books.map((book) => book.id));
    for (const key of existing) {
      if (!ids.has(String(key))) store.delete(key);
    }
    for (const book of books) store.put(book);
    await transactionDone(tx);
  } finally {
    db.close();
  }
}
