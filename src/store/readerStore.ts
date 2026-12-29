import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  clampLocation,
  compareLocations,
  getBookAnnotations,
  locationFromLeaf,
  locationProgress,
  locationToLeaf,
  type BookMeta,
  type ReaderAnnotation,
  type ReadingLocation,
} from "../domain/book.ts";
import type { BookTransitionOrigin } from "../app/bookTransition";
import { createStarterComic, createStarterLibrary } from "../data/starterBooks.ts";
import { DEFAULT_READER_SETTINGS, normalizeSettingsPatch, type ReaderSettings } from "../domain/reader.ts";
export type { ReaderSettings } from "../domain/reader.ts";

export type ShelfSource = "mine" | "sample";

function updateBook(list: BookMeta[], id: string, update: (book: BookMeta) => BookMeta): BookMeta[] {
  let changed = false;
  const next = list.map((book) => {
    if (book.id !== id) return book;
    const replacement = update(book);
    if (replacement !== book) changed = true;
    return replacement;
  });
  return changed ? next : list;
}

interface ReaderStore {
  /** The reader's own imported library, persisted in IndexedDB. */
  library: BookMeta[];
  /** Editable copy of the built-in showcase library, kept separate from library. */
  sampleLibrary: BookMeta[];
  /** null means "choose automatically": own books when present, otherwise the sample shelf. */
  shelfSource: ShelfSource | null;
  activeBookId: string | null;
  transitionOrigin: BookTransitionOrigin | null;
  view: "shelf" | "reading";
  settings: ReaderSettings;
  setLibrary: (books: BookMeta[]) => void;
  setShelfSource: (source: ShelfSource) => void;
  resetSampleLibrary: () => void;
  openBook: (id: string, origin?: BookTransitionOrigin | null) => void;
  closeBook: () => void;
  setProgress: (id: string, progress: number) => void;
  setReadingLocation: (id: string, location: ReadingLocation, completed?: boolean) => void;
  toggleBookmark: (id: string, page: number) => void;
  toggleBookmarkAtLocation: (id: string, location: ReadingLocation) => void;
  addAnnotation: (id: string, annotation: ReaderAnnotation) => void;
  updateAnnotation: (id: string, annotationId: string, partial: Partial<Omit<ReaderAnnotation, "id">>) => void;
  removeAnnotation: (id: string, annotationId: string) => void;
  setSettings: (partial: Partial<ReaderSettings>) => void;
  resetSettings: () => void;
  setBookSettings: (id: string, partial: Partial<ReaderSettings>) => void;
  resetBookSettings: (id: string) => void;
  addBook: (book: BookMeta) => void;
  removeBook: (id: string) => void;
  updateBookCover: (id: string, cover: string) => void;
}

function updateStoredBook(state: ReaderStore, id: string, update: (book: BookMeta) => BookMeta): Partial<ReaderStore> {
  if (state.library.some((book) => book.id === id)) {
    const library = updateBook(state.library, id, update);
    return library === state.library ? state : { library };
  }
  const sampleLibrary = updateBook(state.sampleLibrary, id, update);
  return sampleLibrary === state.sampleLibrary ? state : { sampleLibrary };
}

function normalizeAnnotation(book: BookMeta, annotation: ReaderAnnotation): ReaderAnnotation {
  const location = clampLocation(book, annotation.location);
  const page = book.pages[location.index];
  let endOffset: number | undefined;
  if (typeof annotation.endOffset === "number" && page?.kind === "text") {
    endOffset = Math.max(location.offset, clampLocation(book, { ...location, offset: annotation.endOffset }).offset);
  }
  return { ...annotation, location, endOffset };
}

/** The richer records are canonical. Preserve the numeric summary for older callers. */
function withAnnotations(book: BookMeta, annotations: ReaderAnnotation[]): BookMeta {
  const sorted = [...annotations].sort((a, b) =>
    compareLocations(a.location, b.location) || (a.createdAt ?? 0) - (b.createdAt ?? 0),
  );
  const bookmarks = [...new Set(sorted.filter((entry) => entry.kind === "bookmark")
    .map((entry) => locationToLeaf(book, entry.location)))];
  return { ...book, annotations: sorted, bookmarks };
}

function withBookmarkToggled(book: BookMeta, target: ReadingLocation): BookMeta {
  const location = clampLocation(book, target);
  const annotations = getBookAnnotations(book);
  const bookmark = annotations.find((entry) => entry.kind === "bookmark" && compareLocations(entry.location, location) === 0);
  if (bookmark) return withAnnotations(book, annotations.filter((entry) => entry.id !== bookmark.id));
  const now = Date.now();
  return withAnnotations(book, [...annotations, {
    id: `bookmark-${location.index}-${location.offset}`,
    kind: "bookmark",
    location,
    color: "gold",
    createdAt: now,
    updatedAt: now,
  }]);
}

export const useReaderStore = create<ReaderStore>()(
  persist(
    (set) => ({
      library: [],
      sampleLibrary: createStarterLibrary(),
      shelfSource: "sample",
      activeBookId: null,
      transitionOrigin: null,
      view: "shelf",
      settings: { ...DEFAULT_READER_SETTINGS },
      setLibrary: (library) => set({ library }),
      setShelfSource: (shelfSource) => set({ shelfSource }),
      resetSampleLibrary: () => set({ sampleLibrary: createStarterLibrary() }),
      openBook: (activeBookId, transitionOrigin = null) => set({ activeBookId, transitionOrigin, view: "reading" }),
      closeBook: () => set({ view: "shelf", activeBookId: null, transitionOrigin: null }),
      setProgress: (id, progress) => set((state) => updateStoredBook(state, id, (book) => {
        const normalized = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
        return book.progress === normalized ? book : { ...book, progress: normalized };
      })),
      setReadingLocation: (id, target, completed) => set((state) => updateStoredBook(state, id, (book) => {
        const lastLocation = clampLocation(book, target);
        const sameLocation = book.lastLocation && compareLocations(book.lastLocation, lastLocation) === 0;
        const progress = completed || (completed === undefined && sameLocation && book.progress === 1)
          ? 1 : locationProgress(book, lastLocation);
        return sameLocation && book.progress === progress ? book : { ...book, progress, lastLocation };
      })),
      toggleBookmark: (id, leaf) => set((state) => updateStoredBook(state, id, (book) => {
        const target = locationFromLeaf(book, leaf);
        const currentLeaf = locationToLeaf(book, target);
        const annotations = getBookAnnotations(book);
        const onLeaf = (entry: ReaderAnnotation) =>
          entry.kind === "bookmark" && locationToLeaf(book, entry.location) === currentLeaf;
        return annotations.some(onLeaf)
          ? withAnnotations(book, annotations.filter((entry) => !onLeaf(entry)))
          : withBookmarkToggled(book, target);
      })),
      toggleBookmarkAtLocation: (id, location) => set((state) => updateStoredBook(state, id,
        (book) => withBookmarkToggled(book, location))),
      addAnnotation: (id, annotation) => set((state) => updateStoredBook(state, id, (book) => {
        const entries = getBookAnnotations(book);
        const normalized = normalizeAnnotation(book, annotation);
        if (entries.some((entry) => entry.id === normalized.id || (
          entry.kind === "bookmark" && normalized.kind === "bookmark" &&
          compareLocations(entry.location, normalized.location) === 0
        ))) return book;
        const createdAt = normalized.createdAt ?? Date.now();
        return withAnnotations(book, [...entries, {
          ...normalized, createdAt, updatedAt: normalized.updatedAt ?? createdAt,
        }]);
      })),
      updateAnnotation: (id, annotationId, partial) => set((state) => updateStoredBook(state, id, (book) => {
        const entries = getBookAnnotations(book);
        if (!entries.some((entry) => entry.id === annotationId)) return book;
        return withAnnotations(book, entries.map((entry) => entry.id === annotationId
          ? normalizeAnnotation(book, { ...entry, ...partial, id: entry.id, updatedAt: Date.now() })
          : entry,
        ));
      })),
      removeAnnotation: (id, annotationId) => set((state) => updateStoredBook(state, id, (book) => {
        const entries = getBookAnnotations(book);
        return entries.some((entry) => entry.id === annotationId)
          ? withAnnotations(book, entries.filter((entry) => entry.id !== annotationId))
          : book;
      })),
      setSettings: (partial) => set((state) => ({ settings: { ...state.settings, ...normalizeSettingsPatch(partial) } })),
      resetSettings: () => set({ settings: { ...DEFAULT_READER_SETTINGS } }),
      setBookSettings: (id, partial) => set((state) => updateStoredBook(state, id, (book) => ({
        ...book, readingSettings: { ...normalizeSettingsPatch(book.readingSettings), ...normalizeSettingsPatch(partial) },
      }))),
      resetBookSettings: (id) => set((state) => updateStoredBook(state, id, (book) => book.readingSettings
        ? { ...book, readingSettings: undefined }
        : book)),
      addBook: (book) => set((state) => ({ library: [...state.library, book] })),
      removeBook: (id) => set((state) => {
        const library = state.library.some((book) => book.id === id)
          ? state.library.filter((book) => book.id !== id)
          : state.library;
        const sampleLibrary = state.sampleLibrary.some((book) => book.id === id)
          ? state.sampleLibrary.filter((book) => book.id !== id)
          : state.sampleLibrary;
        return { library, sampleLibrary };
      }),
      updateBookCover: (id, cover) => set((state) => {
        return updateStoredBook(state, id, (book) => book.cover === cover ? book : { ...book, cover });
      }),
    }),
    {
      name: "qiyue-reader-settings",
      version: 1,
      partialize: (state) => ({
        settings: state.settings,
        sampleLibrary: state.sampleLibrary,
      }),
      migrate: (persisted, version) => {
        const saved = persisted as Partial<ReaderStore> | undefined;
        const books = Array.isArray(saved?.sampleLibrary) ? saved.sampleLibrary : createStarterLibrary();
        const comic = createStarterComic();
        return {
          settings: { ...DEFAULT_READER_SETTINGS, ...normalizeSettingsPatch(saved?.settings) },
          // The old showcase only contained text books. Add the new sample once,
          // respecting all earlier edits and removals to the user's showcase.
          sampleLibrary: version < 1 && !books.some((book) => book.id === comic.id) ? [...books, comic] : books,
        };
      },
      merge: (persisted, current) => {
        const saved = persisted as Partial<ReaderStore> | undefined;
        return {
          ...current,
          settings: { ...DEFAULT_READER_SETTINGS, ...normalizeSettingsPatch(saved?.settings) },
          sampleLibrary: Array.isArray(saved?.sampleLibrary) ? saved.sampleLibrary : current.sampleLibrary,
        };
      },
    },
  ),
);
