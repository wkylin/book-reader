import { normalizePages, type BookMeta } from "./bookTypes";

const DB_NAME = "book-reader-library";
const STORE = "books";
const LEGACY_KEY = "bookworm-reader-storage";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open book storage"));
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

function reviveBook(raw: BookMeta): BookMeta {
  const pages = normalizePages(raw.pages);
  const faceCount =
    typeof raw.faceCount === "number"
      ? raw.faceCount
      : raw.pdfBlob
        ? undefined
        : pages.length;
  return {
    ...raw,
    pages,
    bookmarks: Array.isArray(raw.bookmarks) ? raw.bookmarks : [],
    toc: Array.isArray(raw.toc) ? raw.toc : [],
    progress: typeof raw.progress === "number" ? raw.progress : 0,
    pdfBlob: raw.pdfBlob instanceof Blob ? raw.pdfBlob : undefined,
    faceCount,
  };
}

export async function loadLibrary(): Promise<BookMeta[]> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readonly");
  const books = await requestToPromise(tx.objectStore(STORE).getAll());
  await transactionDone(tx);
  db.close();
  if (books.length > 0) return (books as BookMeta[]).map(reviveBook);
  return migrateLegacyLibrary();
}

export async function saveLibrary(books: BookMeta[]): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  const store = tx.objectStore(STORE);
  const existing = await requestToPromise(store.getAllKeys());
  const ids = new Set(books.map((book) => book.id));
  for (const key of existing) {
    if (!ids.has(String(key))) store.delete(key);
  }
  for (const book of books) store.put(book);
  await transactionDone(tx);
  db.close();
}

function migrateLegacyLibrary(): BookMeta[] {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { state?: { library?: BookMeta[] } };
    const library = parsed.state?.library;
    if (!Array.isArray(library)) return [];
    return library.map(reviveBook);
  } catch {
    return [];
  }
}
