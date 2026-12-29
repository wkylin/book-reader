import { useCallback, useEffect, useRef, useState } from "react";
import { InvalidLibraryDataError, loadLibrary, saveLibrary } from "../infrastructure/bookStorage";
import { useReaderStore } from "../store/readerStore";
import { createLibrarySaveQueue } from "./librarySaveQueue";

const enqueueSave = createLibrarySaveQueue(saveLibrary);
const LEGACY_STARTER_ID = /^starter-\d{2}$/;
const LEGACY_STARTER_FLAG = "qiyue-starter-library-v1";

/**
 * Earlier builds wrote the showcase books into the personal library. Pull them
 * out on load so "我的书架" only contains books the reader added themselves;
 * the built-in sample shelf is kept separately in the store.
 */
function isLegacyStarterBook(book: { id: string }): boolean {
  return LEGACY_STARTER_ID.test(book.id);
}

export function useLibraryPersistence() {
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "invalid">("loading");
  const [saveError, setSaveError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(false);

  const save = useCallback(() => {
    const snapshot = useReaderStore.getState().library;
    void enqueueSave(snapshot).then(() => {
      if (mounted.current) setSaveError(false);
    }).catch((error: unknown) => {
      console.error("failed to save library", error);
      if (mounted.current) setSaveError(true);
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    mounted.current = true;

    void loadLibrary().then(async (books) => {
      if (cancelled) return;
      let ownBooks = books;
      if (books.some(isLegacyStarterBook)) {
        ownBooks = books.filter((book) => !isLegacyStarterBook(book));
        try {
          await saveLibrary(ownBooks);
        } catch (error: unknown) {
          console.error("failed to migrate starter books out of the personal library", error);
          if (!cancelled) setSaveError(true);
        }
      }
      try {
        window.localStorage.removeItem(LEGACY_STARTER_FLAG);
      } catch {
        // Ignore storage cleanup failures; the flag is no longer used.
      }
      if (cancelled) return;
      const store = useReaderStore.getState();
      store.setLibrary(ownBooks);
      // Always land on the showcase shelf; the reader can switch to their own books.
      useReaderStore.getState().setShelfSource("sample");
      unsubscribe = useReaderStore.subscribe((state, previous) => {
        if (state.library !== previous.library) save();
      });
      setStatus("ready");
    }).catch((error: unknown) => {
      console.error("failed to load library", error);
      if (!cancelled) setStatus(error instanceof InvalidLibraryDataError ? "invalid" : "error");
    });

    return () => {
      cancelled = true;
      mounted.current = false;
      unsubscribe?.();
    };
  }, [attempt, save]);

  const retryLoad = () => {
    setStatus("loading");
    setAttempt((value) => value + 1);
  };

  return { status, saveError, retryLoad, retrySave: save };
}
