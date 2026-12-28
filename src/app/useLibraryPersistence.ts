import { useCallback, useEffect, useRef, useState } from "react";
import { InvalidLibraryDataError, loadLibrary, saveLibrary } from "../infrastructure/bookStorage";
import { useReaderStore } from "../store/readerStore";
import { createLibrarySaveQueue } from "./librarySaveQueue";

const enqueueSave = createLibrarySaveQueue(saveLibrary);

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

    void loadLibrary().then((books) => {
      if (cancelled) return;
      useReaderStore.getState().setLibrary(books);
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
