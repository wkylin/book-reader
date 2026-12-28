import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { InteractiveBook } from "@w.ui/wui-react/media";
import type { BookPage } from "@w.ui/wui-react/media";
import { BookOpen, Bookmark, LibraryBig, Plus, Search, Trash2, X } from "lucide-react";
import "./shelf.css";
import { FormatSelect } from "./components/FormatSelect";
import { BookFilePicker } from "./components/BookFilePicker";
import { loadLibrary, saveLibrary } from "./bookStorage";
import {
  SUPPORTED_EXTENSIONS,
  imagePageUrls,
  isImageBook,
  readingLeafCount,
  type BookMeta,
  type ReaderPage,
} from "./bookTypes";
import { parseBookFile } from "./parsers";

interface ReaderSettings {
  theme: "dark" | "sepia" | "warm";
  pageMargin: number;
}

interface ReaderStore {
  library: BookMeta[];
  activeBookId: string | null;
  view: "shelf" | "reading";
  sourceRect: DOMRect | null;
  settings: ReaderSettings;
  setLibrary: (books: BookMeta[]) => void;
  openBook: (id: string, rect: DOMRect) => void;
  closeBook: () => void;
  setProgress: (id: string, p: number) => void;
  toggleBookmark: (id: string, page: number) => void;
  setSettings: (partial: Partial<ReaderSettings>) => void;
  addBook: (book: BookMeta) => void;
  removeBook: (id: string) => void;
}

const useReaderStore = create<ReaderStore>()(
  persist(
    (set) => ({
      library: [],
      activeBookId: null,
      view: "shelf",
      sourceRect: null,
      settings: {
        theme: "warm",
        pageMargin: 24,
      },
      setLibrary: (library) => set({ library }),
      openBook: (activeBookId, sourceRect) =>
        set({ activeBookId, sourceRect, view: "reading" }),
      closeBook: () => set({ view: "shelf", activeBookId: null, sourceRect: null }),
      setProgress: (id, p) =>
        set((s) => ({
          library: s.library.map((b) => (b.id === id ? { ...b, progress: p } : b)),
        })),
      toggleBookmark: (id, page) =>
        set((s) => ({
          library: s.library.map((b) => {
            if (b.id !== id) return b;
            const has = b.bookmarks.includes(page);
            return {
              ...b,
              bookmarks: has ? b.bookmarks.filter((x) => x !== page) : [...b.bookmarks, page],
            };
          }),
        })),
      setSettings: (partial) => set((s) => ({ settings: { ...s.settings, ...partial } })),
      addBook: (book) => set((s) => ({ library: [...s.library, book] })),
      removeBook: (id) => set((s) => ({ library: s.library.filter((b) => b.id !== id) })),
    }),
    {
      name: "bookworm-reader-storage",
      partialize: (state) => ({
        settings: state.settings,
      }),
    }
  )
);

const themeMap = {
  dark: { bg: "#0c0c0c", text: "#e2e2e2", paper: "#181818" },
  sepia: { bg: "#f2e9d8", text: "#3a3224", paper: "#fff8e8" },
  warm: { bg: "#2b2218", text: "#e9d9bc", paper: "#3c3020" },
};

function useObjectUrl(blob?: Blob) {
  const [resource, setResource] = useState<{ blob: Blob; url: string }>();
  useEffect(() => {
    if (!blob) return;
    const next = URL.createObjectURL(blob);
    // The URL is an external browser resource and must be created and revoked by the effect.
    // oxlint-disable-next-line react/set-state-in-effect
    setResource({ blob, url: next });
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return resource && resource.blob === blob ? resource.url : undefined;
}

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

function toBookPages(pages: ReaderPage[]): BookPage[] {
  if (pages.length === 0) {
    return [{ pageNumber: 1, content: null }];
  }
  return pages.map((page, idx) => ({
    pageNumber: idx + 1,
    content:
      page.kind === "image" ? (
        <div className="book-image-page">
          <img src={page.src} alt={`page ${idx + 1}`} />
        </div>
      ) : (
        <div className="book-text-page">
          {page.title && <h3>{page.title}</h3>}
          <p>{page.text}</p>
        </div>
      ),
  }));
}

function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      setSize({ width: el.clientWidth, height: el.clientHeight });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, size };
}

const BookRenderer: React.FC<{
  book: BookMeta;
  pageIndex: number;
  onPageChange: (p: number) => void;
}> = ({ book, pageIndex, onPageChange }) => {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const pdfUrl = useObjectUrl(book.pdfBlob);
  const pageImages = isImageBook(book) ? imagePageUrls(book.pages) : undefined;
  const bookPages = toBookPages(book.pages);
  const pageSize = fitBookPage(size.width, size.height);

  return (
    <div ref={ref} className="h-full w-full min-h-0">
      {book.pdfBlob && !pdfUrl ? (
        <div className="text-amber-100">Loading PDF...</div>
      ) : pageSize ? (
        <InteractiveBook
          pages={bookPages}
          pdfUrl={pdfUrl}
          pageImages={pdfUrl ? undefined : pageImages}
          page={pageIndex}
          onPageChange={onPageChange}
          bookTitle={book.title}
          defaultOpen
          showNavigation
          enableKeyboard={false}
          width={pageSize.width}
          height={pageSize.height}
        />
      ) : null}
    </div>
  );
}

function fitBookPage(containerWidth: number, containerHeight: number) {
  if (containerWidth <= 0 || containerHeight <= 0) return null;
  const aspect = 350 / 500;
  // InteractiveBook reserves 32px above and 128px below the page for its controls.
  // Keep a usable minimum and let the reader scroll on very short screens.
  const maxHeight = Math.max(220, containerHeight - 160);
  const maxWidth = containerWidth >= 760
    ? Math.max(180, Math.floor((containerWidth - 96) / 2))
    : Math.max(180, containerWidth - 40);
  const width = Math.min(maxWidth, Math.round(maxHeight * aspect));
  return { width, height: Math.round(width / aspect) };
}

const ShelfBookCard: React.FC<{
  book: BookMeta;
  onOpen: (rect: DOMRect) => void;
  onRemove: () => void;
}> = ({ book, onOpen, onRemove }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const progress = Math.round(Math.min(1, Math.max(0, book.progress)) * 100);
  const format = book.format ?? book.sourceFile?.split(".").pop()?.toLowerCase();
  return (
    <motion.div
      layoutId={`book-${book.id}`}
      className="library-book"
    >
      <button ref={ref} type="button" className="library-book-open" onClick={() => {
        if (ref.current) onOpen(ref.current.getBoundingClientRect());
      }} aria-label={`打开 ${book.title}`}>
        <div className="library-book-cover">
          <span className="library-book-spine" aria-hidden="true" />
          <img className="library-book-cover-image" src={book.cover} alt="" />
        </div>
        <div className="library-book-details">
          <div className="library-book-title" title={book.title}>{book.title}</div>
          <div className="library-book-meta"><span>{format ? format.toUpperCase() : "书籍"}</span><span>{progress > 0 ? `已读 ${progress}%` : "未开始"}</span></div>
          <div className="library-book-progress" aria-label={`阅读进度 ${progress}%`}>
            <div className="library-book-progress-track"><div className="library-book-progress-fill" style={{ width: `${progress}%` }} /></div>
          </div>
        </div>
      </button>
      <button type="button" onClick={onRemove} className="library-book-remove" aria-label={`从书架移除 ${book.title}`} title="从书架移除"><Trash2 size={16} /></button>
    </motion.div>
  );
};

const ImportModal: React.FC<{ onAdd: (book: BookMeta) => void; onClose: () => void }> = ({ onAdd, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, [onClose]);
  const handleFile = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      const parsed = await parseBookFile(file);
      if (parsed.pages.length === 0 && !parsed.pdfBlob) {
        throw new Error("This file does not contain any readable pages.");
      }
      const newBook: BookMeta = {
        id: `${parsed.format}-${Date.now()}`,
        title: parsed.title || "Untitled Book",
        cover: parsed.cover,
        pages: parsed.pages,
        progress: 0,
        bookmarks: [],
        toc: parsed.toc,
        sourceFile: file.name,
        format: parsed.format,
        pdfBlob: parsed.pdfBlob,
        faceCount: parsed.faceCount,
      };
      onAdd(newBook);
      onClose();
    } catch (err) {
      console.error("book parse error", err);
      setError(err instanceof Error ? err.message : "Failed to import this file.");
    } finally {
      setLoading(false);
    }
  };
  return (
    <motion.div className="import-overlay" onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="import-title" onClick={(e) => e.stopPropagation()} className="import-dialog">
        <div className="import-dialog-heading"><div><span className="import-dialog-eyebrow">添加到书架</span><h3 id="import-title">导入书籍</h3></div><button ref={closeRef} type="button" className="import-dialog-close" onClick={onClose} aria-label="关闭"><X size={19} /></button></div>
        <p className="import-dialog-description">选择一本书，放进你的私人书房。</p>
        <BookFilePicker accept={SUPPORTED_EXTENSIONS.join(",")} disabled={loading} onFile={handleFile} />
        {loading && <div className="import-dialog-status" role="status">正在解析书籍…</div>}
        {error && <div className="import-dialog-error" role="alert">{error}</div>}
        <div className="import-dialog-footer"><span>支持 PDF、EPUB、FB2、TXT、CBZ</span><button type="button" onClick={onClose}>取消</button></div>
      </motion.div>
    </motion.div>
  );
};

const ShelfView: React.FC = () => {
  const { library, openBook, addBook, removeBook } = useReaderStore();
  const [showImport, setShowImport] = useState(false);
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState("all");
  const formats = [...new Set(library.map((book) => book.format ?? book.sourceFile?.split(".").pop()?.toLowerCase()).filter((value): value is string => Boolean(value)))].sort();
  const visibleBooks = library.filter((book) => {
    const bookFormat = book.format ?? book.sourceFile?.split(".").pop()?.toLowerCase();
    return book.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) && (format === "all" || bookFormat === format);
  });
  const readingCount = library.filter((book) => book.progress > 0).length;
  const bookmarkCount = library.reduce((count, book) => count + book.bookmarks.length, 0);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="library-shell">
      <header className="library-topbar">
        <div className="library-brand"><span className="library-brand-mark"><BookOpen size={19} /></span><div><div className="library-brand-name">栖页</div><div className="library-brand-subtitle">你的私人书房</div></div></div>
        <button type="button" onClick={() => setShowImport(true)} className="library-import"><Plus size={17} /> 导入书籍</button>
      </header>
      <main className="library-main">
        <section className="library-intro">
          <div><div className="library-kicker">A little space for reading</div><h1 className="library-intro-title">让好书，在这里相遇。</h1><p className="library-intro-copy">把想读的、正在读的，留在自己的书房里。</p></div>
          <div className="library-stats" aria-label="书架概况">
            <div className="library-stat"><span className="library-stat-value">{library.length}</span><span className="library-stat-label">本藏书</span></div>
            <div className="library-stat"><span className="library-stat-value">{readingCount}</span><span className="library-stat-label">本有进度</span></div>
            <div className="library-stat"><span className="library-stat-value">{bookmarkCount}</span><span className="library-stat-label">枚书签</span></div>
          </div>
        </section>
        <section className="library-section" aria-labelledby="library-title">
          <div className="library-section-header">
            <h2 id="library-title" className="library-section-title">我的书架 <span className="library-section-count">{visibleBooks.length}</span></h2>
            <div className="library-tools"><label className="library-search"><Search size={17} aria-hidden="true" /><span className="sr-only">搜索书名</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索书名" /></label><FormatSelect value={format} formats={formats} onChange={setFormat} /></div>
          </div>
          {visibleBooks.length > 0 ? <div className="library-grid">{visibleBooks.map((book) => <ShelfBookCard key={book.id} book={book} onOpen={(r) => openBook(book.id, r)} onRemove={() => removeBook(book.id)} />)}</div> : <div className="library-empty"><div className="library-empty-mark">{library.length ? <Search size={25} /> : <LibraryBig size={27} />}</div><h3 className="library-empty-title">{library.length ? "没有找到这本书" : "书架还空着"}</h3><p className="library-empty-copy">{library.length ? "试试其他书名或格式。" : "把喜欢的书放进来，开始你的阅读时光。"}</p>{library.length ? <button type="button" className="library-clear" onClick={() => { setQuery(""); setFormat("all"); }}>清除筛选</button> : <button type="button" className="library-clear" onClick={() => setShowImport(true)}><Plus size={15} /> 导入第一本书</button>}</div>}
        </section>
        <div className="library-footer"><Bookmark size={14} /> <span>留一页，给自己。</span></div>
      </main>
      <AnimatePresence>{showImport && <ImportModal onAdd={addBook} onClose={() => setShowImport(false)} />}</AnimatePresence>
    </motion.div>
  );
};

const ReadingView: React.FC = () => {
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

const BookReader: React.FC = () => {
  const { view, setLibrary } = useReaderStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadLibrary()
      .then((books) => {
        if (!cancelled) setLibrary(books);
      })
      .catch((err) => {
        console.error("failed to load library", err);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [setLibrary]);

  useEffect(() => {
    if (!ready) return;
    return useReaderStore.subscribe((state, prev) => {
      if (state.library !== prev.library) {
        void saveLibrary(state.library).catch((err) => {
          console.error("failed to save library", err);
        });
      }
    });
  }, [ready]);

  if (!ready) {
    return <div className="min-h-screen bg-stone-900 text-stone-300 p-8">Loading library...</div>;
  }

  return (
    <div className="font-serif">
      <AnimatePresence mode="wait">
        {view === "shelf" ? <ShelfView key="shelf" /> : <ReadingView key="reading" />}
      </AnimatePresence>
    </div>
  );
};

export default BookReader;
