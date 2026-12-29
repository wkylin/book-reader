import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { readingLeafCount, type ReaderPage } from "@/domain/book";
import { useReaderStore } from "@/store/readerStore";
import { BookRenderer } from "@/features/reader/BookRenderer";
import { openingBookTransform, type BookTransitionOrigin } from "@/app/bookTransition";

const themeMap = {
  dark: { bg: "#0c0c0c", text: "#e2e2e2", paper: "#181818" },
  sepia: { bg: "#f2e9d8", text: "#3a3224", paper: "#fff8e8" },
  warm: { bg: "#2b2218", text: "#e9d9bc", paper: "#3c3020" },
};
const BOOK_TRANSITION_MS = 550;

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

/** Restore the saved leaf, except for progress too small to show even as 1%. */
function savedLeaf(progress: number, pageCount: number): number {
  if (!Number.isFinite(progress) || progress <= 0 || Math.round(progress * 100) < 1) return 0;
  return Math.max(0, Math.min(pageCount - 1, Math.round(progress * pageCount)));
}

export const ReadingView: React.FC<{ origin: BookTransitionOrigin | null }> = ({ origin }) => {
  const { activeBookId, library, sampleLibrary, closeBook, setProgress, toggleBookmark, settings, setSettings } = useReaderStore();
  const book = library.find((b) => b.id === activeBookId) ?? sampleLibrary.find((b) => b.id === activeBookId);
  const bookId = book?.id;
  const pageCount = book ? readingLeafCount(book) : 0;
  const [currentPage, setCurrentPage] = useState(() =>
    book ? savedLeaf(book.progress, pageCount) : 0
  );
  const [panel, setPanel] = useState<"toc" | "bookmarks" | "settings" | null>(null);
  const [readerReady, setReaderReady] = useState(false);
  const [flipRequest, setFlipRequest] = useState<{ page: number; nonce: number } | null>(null);
  const flipSeq = useRef(0);
  const [flightComplete, setFlightComplete] = useState(false);
  const reducedMotion = useReducedMotion();
  const showPages = readerReady && (reducedMotion || flightComplete);
  const onReaderReady = useCallback(() => setReaderReady(true), []);
  const initialBookTransform = openingBookTransform(origin, window.innerWidth, window.innerHeight);
  const theme = themeMap[settings.theme];
  const togglePanel = (next: "toc" | "bookmarks" | "settings") => {
    setPanel((current) => (current === next ? null : next));
  };
  const jumpToPage = (page: number) => {
    flipSeq.current += 1;
    setFlipRequest({
      page: Math.max(0, Math.min(pageCount - 1, Math.floor(page))),
      nonce: flipSeq.current,
    });
  };

  usePagePreload(book?.pages || [], currentPage);

  useEffect(() => {
    const timeout = setTimeout(() => setFlightComplete(true), BOOK_TRANSITION_MS + 250);
    return () => clearTimeout(timeout);
  }, []);

  useEffect(() => {
    if (!bookId || pageCount === 0) return;
    setProgress(bookId, currentPage / pageCount);
  }, [currentPage, bookId, pageCount, setProgress]);

  if (!book) return null;

  return (
    <>
      <motion.div
        className="fixed inset-0 z-50 flex flex-col overflow-hidden overscroll-contain"
        style={{ backgroundColor: theme.bg, color: theme.text }}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.3, delay: reducedMotion ? 0 : 0.16 }}
      >
        {!showPages && <span className="sr-only" role="status">正在载入书籍</span>}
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
                    onClick={() => jumpToPage(item.pageIndex)}
                    className="py-1 cursor-pointer hover:text-amber-300"
                  >
                    {item.label}
                  </div>
                ))}
              </motion.aside>
            )}
          </AnimatePresence>

          <div className="flex-1 min-h-0 overflow-auto" style={{ padding: settings.pageMargin }}>
            <div
              className="h-full w-full"
              style={{ opacity: showPages ? 1 : 0, transition: reducedMotion ? "none" : "opacity .2s ease" }}
              inert={!showPages}
            >
              <BookRenderer
                book={book}
                pageIndex={currentPage}
                onPageChange={setCurrentPage}
                onReady={onReaderReady}
                flipRequest={flipRequest}
              />
            </div>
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
                      onClick={() => jumpToPage(p)}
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
      </motion.div>
      <div className="reader-transition-layer" aria-hidden="true">
        {reducedMotion ? !showPages && (
          <div className="reader-transition-book"><img src={book.cover} alt="" /></div>
        ) : (
          <motion.div
            className="reader-transition-book"
            initial={initialBookTransform}
            animate={{ x: 0, y: 0, scale: 1, rotateY: 0, opacity: showPages ? 0 : 1 }}
            onAnimationComplete={() => setFlightComplete(true)}
            transition={{
              default: { duration: BOOK_TRANSITION_MS / 1000, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.2, ease: "easeOut" },
            }}
          >
            <motion.img
              src={book.cover}
              alt=""
              initial={false}
              animate={{ rotateY: showPages ? -28 : 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              style={{ transformOrigin: "left center" }}
            />
          </motion.div>
        )}
      </div>
    </>
  );
};
