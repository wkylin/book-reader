import type { PersistStorage, StorageValue } from "zustand/middleware";
import { createStarterLibrary, STARTER_BOOKS } from "../data/starterBooks.ts";
import type { BookMeta } from "../domain/book.ts";
import { isCurrentBook } from "../infrastructure/bookStorage.ts";
import type { ReaderSettings } from "../domain/reader.ts";

type SampleEdit = Partial<Pick<BookMeta, "progress" | "bookmarks" | "lastLocation" | "lastReadAt" | "annotations" | "readingSettings">>;
type SampleChanges = { removed: string[]; edits: Record<string, SampleEdit> };

export interface ShelfPreferences {
  settings?: Partial<ReaderSettings>;
  shelfSource?: "mine" | "sample" | null;
  samples?: SampleChanges;
}

const sampleCache = new WeakMap<BookMeta[], SampleChanges>();

export function sampleChanges(books: BookMeta[]): SampleChanges {
  const cached = sampleCache.get(books);
  if (cached) return cached;
  const ids = new Set(books.map(book => book.id));
  const changes: SampleChanges = { removed: STARTER_BOOKS.filter(book => !ids.has(book.id)).map(book => book.id), edits: {} };
  for (const book of books) {
    const { progress, bookmarks, lastLocation, lastReadAt, annotations, readingSettings } = book;
    const edit: SampleEdit = {};
    if (progress) edit.progress = progress;
    if (bookmarks.length) edit.bookmarks = bookmarks;
    if (lastLocation) edit.lastLocation = lastLocation;
    if (lastReadAt) edit.lastReadAt = lastReadAt;
    if (annotations?.length) edit.annotations = annotations;
    if (readingSettings) edit.readingSettings = readingSettings;
    if (Object.keys(edit).length) changes.edits[book.id] = edit;
  }
  sampleCache.set(books, changes);
  return changes;
}

export function restoreSamples(changes?: SampleChanges): BookMeta[] {
  const removed = new Set(Array.isArray(changes?.removed) ? changes.removed : []);
  return createStarterLibrary().filter(book => !removed.has(book.id))
    .map(book => {
      const edit = changes?.edits?.[book.id];
      if (!edit || typeof edit !== "object") return book;
      const restored = { ...book };
      for (const key of ["progress", "bookmarks", "lastLocation", "lastReadAt", "annotations", "readingSettings"] as const) {
        if (edit[key] !== undefined) Object.assign(restored, { [key]: edit[key] });
      }
      return isCurrentBook(restored) ? restored : book;
    });
}

export function migratePreferences(value: unknown, version: number): ShelfPreferences {
  const old = value as ShelfPreferences & { sampleLibrary?: BookMeta[] } | null;
  if (!Array.isArray(old?.sampleLibrary)) return { settings: old?.settings, shelfSource: old?.shelfSource };
  const books = old.sampleLibrary.filter(book => book && typeof book.id === "string" && Array.isArray(book.bookmarks)).map(book => {
    const original = STARTER_BOOKS.find(entry => entry.id === book.id);
    if (!original || book.lastLocation || book.annotations) return book;
    return { ...book, progress: book.progress === original.progress ? 0 : book.progress,
      bookmarks: JSON.stringify(book.bookmarks) === JSON.stringify(original.bookmarks) ? [] : book.bookmarks };
  });
  const comic = STARTER_BOOKS.at(-1)!;
  if (version < 1 && !books.some(book => book.id === comic.id)) books.push(comic);
  return { settings: old.settings, shelfSource: old.shelfSource, samples: sampleChanges(books) };
}

// Zustand calls setItem for every state change. Only serialize fields actually changed
// on this tab, preserving an independent tab's shelf preference or global settings.
let previous: StorageValue<ShelfPreferences> | null = null;

function readPreferences(name: string): StorageValue<ShelfPreferences> | null {
  try {
    const raw = window.localStorage.getItem(name);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    return saved && typeof saved.state === "object" && saved.state !== null ? saved : null;
  } catch {
    return null;
  }
}

export const preferenceStorage: PersistStorage<ShelfPreferences> = {
  getItem(name) {
    previous = readPreferences(name);
    return previous;
  },
  setItem(name, value) {
    const old = previous?.state;
    const next = value.state;
    if (old && old.settings === next.settings && old.samples === next.samples && old.shelfSource === next.shelfSource) return;
    const latest = readPreferences(name);
    let state = value.state;
    if (latest && latest.version === value.version && old) {
      state = { ...latest.state };
      if (old.settings !== next.settings) state.settings = next.settings;
      if (old.samples !== next.samples) state.samples = next.samples;
      if (old.shelfSource !== next.shelfSource) state.shelfSource = next.shelfSource;
    }
    try {
      window.localStorage.setItem(name, JSON.stringify({ ...value, state }));
      previous = value;
    } catch {
      // Preferences remain usable in memory, including in storage-restricted contexts.
    }
  },
  removeItem(name) {
    previous = null;
    try { window.localStorage.removeItem(name); } catch { /* In-memory state is already clear. */ }
  },
};
