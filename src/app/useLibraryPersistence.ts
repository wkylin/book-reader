import { useCallback, useEffect, useRef, useState } from "react";
import { exportIsolatedRecords, loadLibraryIndex, saveLibraryChanges, shelfRecord } from "../infrastructure/bookStorage";
import { useReaderStore } from "../store/readerStore";
import { createLibrarySaveQueue } from "./librarySaveQueue";

export function useLibraryPersistence() {
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "invalid">("loading");
  const [saveError, setSaveError] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isolated, setIsolated] = useState<Awaited<ReturnType<typeof loadLibraryIndex>>["isolated"]>([]);
  const [attempt, setAttempt] = useState(0);
  const retryWrite = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    void loadLibraryIndex().then(({ books, isolated }) => {
      if (cancelled) return;
      const store = useReaderStore.getState();
      store.setLibrary(books);
      if (store.shelfSource === null && books.length) store.setShelfSource("mine");
      setIsolated(isolated);
      let committed = useReaderStore.getState().library;
      let pending = 0;
      const compactShelf = () => {
        const current = useReaderStore.getState();
        // Undo, retry and a second import can all run during a transaction. A
        // newer in-memory book must keep its body until its own commit finishes.
        if (cancelled || pending || current.library !== committed) return;
        const compact = current.library.map(book => book.id === current.activeBookId ? book : shelfRecord(book));
        if (compact.some((book, index) => book !== current.library[index])) current.setLibrary(compact);
      };
      const enqueue = createLibrarySaveQueue(async next => {
        await saveLibraryChanges(committed, next);
        committed = next;
      });
      const save = () => {
        pending++;
        void enqueue(useReaderStore.getState().library).then(() => {
          if (!cancelled) setSaveError(false);
        }).catch((error: unknown) => {
          console.error("failed to save library changes", error);
          if (!cancelled) setSaveError(true);
        }).finally(() => {
          pending--;
          compactShelf();
        });
      };
      retryWrite.current = save;
      unsubscribe = useReaderStore.subscribe((state, previous) => {
        if (state.library !== previous.library) save();
        else if (state.view === "shelf" && previous.view === "reading") compactShelf();
      });
      setStatus("ready");
    }).catch((error: unknown) => {
      console.error("failed to load the shelf", error);
      if (!cancelled) setStatus("error");
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
      retryWrite.current = null;
    };
  }, [attempt]);

  const retryLoad = () => {
    setStatus("loading");
    setAttempt(value => value + 1);
  };
  const retrySave = useCallback(() => retryWrite.current?.(), []);
  const exportIsolated = async () => {
    setExportError(null);
    try { await exportIsolatedRecords(isolated); }
    catch { setExportError("导出原记录失败，请重试。"); }
  };
  return { status, saveError, retryLoad, retrySave, isolatedCount: isolated.length, exportIsolated, exportError };
}
