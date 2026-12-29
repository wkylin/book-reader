import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BookMeta } from "../domain/book";
import type { BookTransitionOrigin } from "../app/bookTransition";
import { createStarterLibrary } from "../data/starterBooks.ts";

export interface ReaderSettings {
  theme: "dark" | "sepia" | "warm";
  pageMargin: number;
}

export type ShelfSource = "mine" | "sample";

function updateBook(list: BookMeta[], id: string, update: (book: BookMeta) => BookMeta): BookMeta[] {
  let changed = false;
  const next = list.map((book) => {
    if (book.id !== id) return book;
    changed = true;
    return update(book);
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
  toggleBookmark: (id: string, page: number) => void;
  setSettings: (partial: Partial<ReaderSettings>) => void;
  addBook: (book: BookMeta) => void;
  removeBook: (id: string) => void;
  updateBookCover: (id: string, cover: string) => void;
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
      settings: { theme: "warm", pageMargin: 24 },
      setLibrary: (library) => set({ library }),
      setShelfSource: (shelfSource) => set({ shelfSource }),
      resetSampleLibrary: () => set({ sampleLibrary: createStarterLibrary() }),
      openBook: (activeBookId, transitionOrigin = null) => set({ activeBookId, transitionOrigin, view: "reading" }),
      closeBook: () => set({ view: "shelf", activeBookId: null, transitionOrigin: null }),
      setProgress: (id, progress) => set((state) => {
        const library = updateBook(state.library, id, (book) => ({ ...book, progress }));
        if (library !== state.library) return { library };
        const sampleLibrary = updateBook(state.sampleLibrary, id, (book) => ({ ...book, progress }));
        return sampleLibrary !== state.sampleLibrary ? { sampleLibrary } : { library: state.library };
      }),
      toggleBookmark: (id, page) => set((state) => {
        const toggle = (book: BookMeta): BookMeta => ({
          ...book,
          bookmarks: book.bookmarks.includes(page)
            ? book.bookmarks.filter((bookmark) => bookmark !== page)
            : [...book.bookmarks, page],
        });
        const library = updateBook(state.library, id, toggle);
        if (library !== state.library) return { library };
        const sampleLibrary = updateBook(state.sampleLibrary, id, toggle);
        return sampleLibrary !== state.sampleLibrary ? { sampleLibrary } : { library: state.library };
      }),
      setSettings: (partial) => set((state) => ({ settings: { ...state.settings, ...partial } })),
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
        const library = updateBook(state.library, id, (book) => ({ ...book, cover }));
        if (library !== state.library) return { library };
        const sampleLibrary = updateBook(state.sampleLibrary, id, (book) => ({ ...book, cover }));
        return sampleLibrary !== state.sampleLibrary ? { sampleLibrary } : { library: state.library };
      }),
    }),
    {
      name: "qiyue-reader-settings",
      partialize: (state) => ({
        settings: state.settings,
        sampleLibrary: state.sampleLibrary,
      }),
    },
  ),
);
