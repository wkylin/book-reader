import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { readingLeafCount, type ReaderPage } from "@/domain/book";
import { useReaderStore } from "@/store/readerStore";
import { BookRenderer } from "@/features/reader/BookRenderer";

const themeMap = {
  dark: { bg: "#0c0c0c", text: "#e2e2e2", paper: "#181818" },
  sepia: { bg: "#f2e9d8", text: "#3a3224", paper: "#fff8e8" },
  warm: { bg: "#2b2218", text: "#e9d9bc", paper: "#3c3020" },
};

function usePagePreload(pages: ReaderPage[], current: number) {
  useEffect(() => {
    const preloadIndexes = [current - 2, current - 1, current + 1, current + 2];
    preloadIndexes.forEach((idx) => {
      const page = pages[idx];
      if (page?.kind === "image") {
        const img = new Image();
        img.src = page.src;
      }
    });
  }, [current, pages]);
}

export const ReadingView: React.FC = () => {
  const { activeBookId, library, closeBook, setProgress, toggleBookmark, settings, setSettings } = useReaderStore();
  const book = library.find((b) => b.id === activeBookId);
  const bookId = book?.id;
  const pageCount = book ? readingLeafCount(book) : 0;
  const [currentPage, setCurrentPage] = useState(() =>
    book ? Math.max(0, Math.min(pageCount - 1, Math.round(book.progress * pageCount))) : 0
  );
  const [panel, setPanel] = useState<"toc" | "bookmarks" | "settings" | null>(null);
  const theme = themeMap[settings.theme];
  const togglePanel = (next: "toc" | "bookmarks" | "settings") => {
    setPanel((current) => (current === next ? null : next));
  };

  usePagePreload(book?.pages || [], currentPage);

  useEffect(() => {
    if (!bookId || pageCount === 0) return;
    setProgress(bookId, currentPage / pageCount);
  }, [currentPage, bookId, pageCount, setProgress]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!pageCount) return;
      if (e.key === "ArrowRight") setCurrentPage((p) => Math.min(p + 1, pageCount - 1));
      if (e.key === "ArrowLeft") setCurrentPage((p) => Math.max(p - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pageCount]);

  if (!book) return null;

  return (
    <motion.div
      layoutId={`book-${book.id}`}
      className="fixed inset-0 z-50 flex flex-col"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      <div className="flex justify-between items-center px-4 py-3 backdrop-blur bg-black/20">
        <button onClick={closeBook} className="text-amber-300 hover:text-amber-200">← Shelf</button>
        <span className="text-sm">{book.title}</span>
        <div className="flex gap-3">
          <button onClick={() => togglePanel("toc")}>📑</button>
          <button onClick={() => togglePanel("bookmarks")}>🔖</button>
          <button onClick={() => togglePanel("settings")}>⚙️</button>
        </div>
      </div>

      <div className="flex-1 flex relative min-h-0 overflow-hidden">
        <AnimatePresence>
          {panel === "toc" && (
            <motion.aside
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              className="absolute left-0 top-0 bottom-0 z-20 w-60 p-4 overflow-y-auto"
              style={{ backgroundColor: theme.paper, color: theme.text }}
            >
              <h4 className="mb-2">Table of Contents</h4>
              {book.toc.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => setCurrentPage(item.pageIndex)}
                  className="py-1 cursor-pointer hover:text-amber-300"
                >
                  {item.label}
                </div>
              ))}
            </motion.aside>
          )}
        </AnimatePresence>

        <div className="flex-1 min-h-0 overflow-auto" style={{ padding: settings.pageMargin }}>
          <BookRenderer book={book} pageIndex={currentPage} onPageChange={setCurrentPage} />
        </div>

        <AnimatePresence>
          {panel === "settings" && (
            <motion.aside
              initial={{ x: 240 }}
              animate={{ x: 0 }}
              exit={{ x: 240 }}
              className="absolute right-0 top-0 bottom-0 z-20 w-60 p-4 overflow-y-auto"
              style={{ backgroundColor: theme.paper, color: theme.text }}
            >
              <h4 className="mb-2">Reader Settings</h4>
              <div className="mb-3">
                <div>Theme</div>
                {(["dark", "sepia", "warm"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setSettings({ theme: t })}
                    className={`block w-full text-left py-1 ${settings.theme === t ? "text-amber-300" : ""}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {panel === "bookmarks" && (
            <motion.aside
              initial={{ x: 240 }}
              animate={{ x: 0 }}
              exit={{ x: 240 }}
              className="absolute right-0 top-0 bottom-0 z-20 w-60 p-4 overflow-y-auto"
              style={{ backgroundColor: theme.paper, color: theme.text }}
            >
              <h4 className="mb-2">Bookmarks</h4>
              {book.bookmarks.length === 0 ? (
                <div className="text-sm opacity-70">No bookmarks yet.</div>
              ) : (
                book.bookmarks.map((p) => (
                  <div
                    key={p}
                    onClick={() => setCurrentPage(p)}
                    className="py-1 cursor-pointer hover:text-amber-300"
                  >
                    Page {p + 1}
                  </div>
                ))
              )}
              <button onClick={() => toggleBookmark(book.id, currentPage)} className="mt-3 text-amber-300">
                {book.bookmarks.includes(currentPage) ? "Remove Bookmark" : "Add Bookmark"}
              </button>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      <div className="px-4 pb-4">
        <input
          type="range"
          min={0}
          max={Math.max(0, pageCount - 1)}
          value={currentPage}
          onChange={(e) => setCurrentPage(Number(e.target.value))}
          className="w-full accent-amber-500"
        />
        <div className="text-center text-sm mt-1">
          Page {currentPage + 1} / {pageCount}
        </div>
      </div>
    </motion.div>
  );
};

