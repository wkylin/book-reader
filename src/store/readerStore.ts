import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BookMeta } from "../domain/book";
import type { BookTransitionOrigin } from "../app/bookTransition";

export interface ReaderSettings {
  theme: "dark" | "sepia" | "warm";
  pageMargin: number;
}

interface ReaderStore {
  library: BookMeta[];
  activeBookId: string | null;
  transitionOrigin: BookTransitionOrigin | null;
  view: "shelf" | "reading";
  settings: ReaderSettings;
  setLibrary: (books: BookMeta[]) => void;
  openBook: (id: string, origin?: BookTransitionOrigin | null) => void;
  closeBook: () => void;
  setProgress: (id: string, progress: number) => void;
  toggleBookmark: (id: string, page: number) => void;
  setSettings: (partial: Partial<ReaderSettings>) => void;
  addBook: (book: BookMeta) => void;
  removeBook: (id: string) => void;
}

export const useReaderStore = create<ReaderStore>()(
  persist(
    (set) => ({
      library: [],
      activeBookId: null,
      transitionOrigin: null,
      view: "shelf",
      settings: { theme: "warm", pageMargin: 24 },
      setLibrary: (library) => set({ library }),
      openBook: (activeBookId, transitionOrigin = null) => set({ activeBookId, transitionOrigin, view: "reading" }),
      closeBook: () => set({ view: "shelf", activeBookId: null, transitionOrigin: null }),
      setProgress: (id, progress) => set((state) => ({
        library: state.library.map((book) => book.id === id ? { ...book, progress } : book),
      })),
      toggleBookmark: (id, page) => set((state) => ({
        library: state.library.map((book) => book.id !== id ? book : {
          ...book,
          bookmarks: book.bookmarks.includes(page)
            ? book.bookmarks.filter((bookmark) => bookmark !== page)
            : [...book.bookmarks, page],
        }),
      })),
      setSettings: (partial) => set((state) => ({ settings: { ...state.settings, ...partial } })),
      addBook: (book) => set((state) => ({ library: [...state.library, book] })),
      removeBook: (id) => set((state) => ({ library: state.library.filter((book) => book.id !== id) })),
    }),
    { name: "qiyue-reader-settings", partialize: (state) => ({ settings: state.settings }) },
  ),
);
