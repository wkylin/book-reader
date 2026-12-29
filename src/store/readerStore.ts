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
  type ShelfBook,
  type ReaderAnnotation,
  type ReadingLocation,
} from "../domain/book.ts";
import type { BookTransitionOrigin } from "../app/bookTransition";
import { createStarterLibrary } from "../data/starterBooks.ts";
import { DEFAULT_READER_SETTINGS, normalizeSettingsPatch, type ReaderSettings } from "../domain/reader.ts";
import { loadFullBook } from "../infrastructure/bookStorage.ts";
import { migratePreferences, preferenceStorage, restoreSamples, sampleChanges, type ShelfPreferences } from "./shelfPreferences.ts";
export type { ReaderSettings } from "../domain/reader.ts";

export type ShelfSource = "mine" | "sample";

function updateBook<T extends ShelfBook>(list: T[], id: string, update: (book: T) => T): T[] {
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
  library: ShelfBook[];
  bookLoadError: string | null;
  /** Editable copy of the built-in showcase library, kept separate from library. */
  sampleLibrary: BookMeta[];
  /** null means "choose automatically": own books when present, otherwise the sample shelf. */
  shelfSource: ShelfSource | null;
  activeBookId: string | null;
  transitionOrigin: BookTransitionOrigin | null;
  view: "shelf" | "reading";
  settings: ReaderSettings;
  setLibrary: (books: ShelfBook[]) => void;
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
  clearBookSettings: (id: string, keys: readonly (keyof ReaderSettings)[]) => void;
  resetBookSettings: (id: string) => void;
  getFullBook: (id: string) => Promise<BookMeta>;
  restoreBook: (book: BookMeta, source: ShelfSource, index: number) => void;
  addBook: (book: BookMeta) => void;
  removeBook: (id: string) => void;
  updateBookCover: (id: string, cover: string) => void;
}

function updateStoredBook(state: ReaderStore, id: string, update: (book: BookMeta) => BookMeta): Partial<ReaderStore> {
  if (state.library.some((book) => book.id === id)) {
    const library = updateBook(state.library, id, book => "contentInfo" in book ? book : update(book));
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

let openRequest = 0;

export const useReaderStore = create<ReaderStore>()(
  persist<ReaderStore, [], [], ShelfPreferences>(
    (set, get) => ({
      library: [],
      sampleLibrary: createStarterLibrary(),
      shelfSource: null,
      bookLoadError: null,
      activeBookId: null,
      transitionOrigin: null,
      view: "shelf",
      settings: { ...DEFAULT_READER_SETTINGS },
      setLibrary: (library) => set({ library }),
      setShelfSource: (shelfSource) => set({ shelfSource }),
      resetSampleLibrary: () => set({ sampleLibrary: createStarterLibrary() }),
      getFullBook: async (id) => {
        const state = get();
        const book = state.library.find(entry => entry.id === id) ?? state.sampleLibrary.find(entry => entry.id === id);
        if (!book) throw new Error("书籍已从书架移除。");
        return "contentInfo" in book ? loadFullBook(book) : book;
      },
      openBook: (activeBookId, transitionOrigin = null) => {
        const state = get();
        const entry = state.library.find(book => book.id === activeBookId) ?? state.sampleLibrary.find(book => book.id === activeBookId);
        if (!entry) return;
        performance.clearMarks("qiyue:open-book");
        performance.mark("qiyue:open-book");
        const request = ++openRequest;
        const lastReadAt = Date.now();
        set({ activeBookId, transitionOrigin, view: "reading", bookLoadError: null });
        if (!("contentInfo" in entry)) {
          set(current => updateStoredBook(current, activeBookId, book => ({ ...book, lastReadAt })));
          return;
        }
        void loadFullBook(entry).then(full => {
          if (request !== openRequest || get().activeBookId !== activeBookId) return;
          set(current => ({ library: updateBook(current.library, activeBookId, () => ({ ...full, lastReadAt })) }));
        }).catch(() => {
          if (request === openRequest && get().activeBookId === activeBookId) set({ bookLoadError: "无法读取这本书的正文，请重试或返回书架。" });
        });
      },
      closeBook: () => {
        openRequest++;
        set({ view: "shelf", activeBookId: null, transitionOrigin: null, bookLoadError: null });
      },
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
      clearBookSettings: (id, keys) => set((state) => updateStoredBook(state, id, (book) => {
        if (!book.readingSettings || keys.length === 0) return book;
        const next = { ...book.readingSettings };
        let changed = false;
        for (const key of keys) {
          if (key in next) {
            delete next[key];
            changed = true;
          }
        }
        if (!changed) return book;
        return { ...book, readingSettings: Object.keys(next).length ? next : undefined };
      })),
      resetBookSettings: (id) => set((state) => updateStoredBook(state, id, (book) => book.readingSettings
        ? { ...book, readingSettings: undefined }
        : book)),
      restoreBook: (book, source, index) => set(state => {
        const key = source === "mine" ? "library" : "sampleLibrary";
        if (state[key].some(entry => entry.id === book.id)) return state;
        const position = Math.max(0, Math.min(index, state[key].length));
        return { [key]: [...state[key].slice(0, position), book, ...state[key].slice(position)] };
      }),
      addBook: (book) => set((state) => state.library.some(entry => entry.id === book.id)
        ? state : { library: [...state.library, book] }),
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
      version: 2,
      storage: preferenceStorage,
      partialize: state => ({ settings: state.settings, shelfSource: state.shelfSource, samples: sampleChanges(state.sampleLibrary) }),
      migrate: migratePreferences,
      merge: (persisted, current) => {
        const saved = persisted as ShelfPreferences | undefined;
        return {
          ...current,
          settings: { ...DEFAULT_READER_SETTINGS, ...normalizeSettingsPatch(saved?.settings) },
          shelfSource: saved?.shelfSource === "mine" || saved?.shelfSource === "sample" ? saved.shelfSource : null,
          sampleLibrary: restoreSamples(saved?.samples),
        };
      },
    },
  ),
);
