import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Bookmark, LibraryBig, Plus, Search } from "lucide-react";
import { useReaderStore } from "@/store/readerStore";
import { FormatSelect } from "@/features/shelf/components/FormatSelect";
import { ImportModal } from "@/features/shelf/components/ImportModal";
import { ShelfBookCard } from "@/features/shelf/components/ShelfBookCard";
import "@/features/shelf/shelf.css";

export const ShelfView: React.FC = () => {
  const { library, openBook, addBook, removeBook } = useReaderStore();
  const [showImport, setShowImport] = useState(false);
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState("all");
  const formats = [
    ...new Set(
      library.map((book) => book.format),
    ),
  ].sort();
  const visibleBooks = library.filter((book) => {
    return book.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) &&
      (format === "all" || book.format === format);
  });
  const readingCount = library.filter((book) => book.progress > 0).length;
  const bookmarkCount = library.reduce((count, book) => count + book.bookmarks.length, 0);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="library-shell">
      <header className="library-topbar">
        <div className="library-brand">
          <span className="library-brand-mark"><BookOpen size={19} /></span>
          <div>
            <div className="library-brand-name">栖页</div>
            <div className="library-brand-subtitle">你的私人书房</div>
          </div>
        </div>
      </header>
      <main className="library-main">
        <section className="library-intro">
          <div>
            <h1 className="library-intro-title">在书页间，安放时光。</h1>
            <p className="library-intro-copy">为喜欢的书，留一处安静的角落。</p>
          </div>
          <div className="library-stats" aria-label="书架概况">
            <div className="library-stat"><span className="library-stat-value">{library.length}</span><span className="library-stat-label">本藏书</span></div>
            <div className="library-stat"><span className="library-stat-value">{readingCount}</span><span className="library-stat-label">本有进度</span></div>
            <div className="library-stat"><span className="library-stat-value">{bookmarkCount}</span><span className="library-stat-label">枚书签</span></div>
          </div>
        </section>
        <section className="library-section" aria-labelledby="library-title">
          <div className="library-section-header">
            <div>
              <h2 id="library-title" className="library-section-title">
                我的书架 <span className="library-section-count">{visibleBooks.length}</span>
              </h2>
              <p className="library-section-hint">拖动书本，或切换视角看看封面。</p>
            </div>
            <div className="library-tools">
              <label className="library-search">
                <Search size={17} aria-hidden="true" />
                <span className="sr-only">搜索书名</span>
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索书名" />
              </label>
              <FormatSelect value={format} formats={formats} onChange={setFormat} />
              <button type="button" onClick={() => setShowImport(true)} className="library-import" aria-label="导入书籍">
                <Plus size={17} aria-hidden="true" />
                <span className="library-import-label">导入<span className="library-import-label-suffix">书籍</span></span>
              </button>
            </div>
          </div>
          {visibleBooks.length > 0 ? (
            <div className="library-grid">
              {visibleBooks.map((book) => (
                <ShelfBookCard
                  key={book.id}
                  book={book}
                  onOpen={() => openBook(book.id)}
                  onRemove={() => removeBook(book.id)}
                />
              ))}
            </div>
          ) : (
            <div className="library-empty">
              <div className="library-empty-mark">
                {library.length ? <Search size={25} /> : <LibraryBig size={27} />}
              </div>
              <h3 className="library-empty-title">{library.length ? "没有找到这本书" : "书架还空着"}</h3>
              <p className="library-empty-copy">
                {library.length ? "试试其他书名或格式。" : "把喜欢的书放进来，开始你的阅读时光。"}
              </p>
              {library.length ? (
                <button type="button" className="library-clear" onClick={() => { setQuery(""); setFormat("all"); }}>
                  清除筛选
                </button>
              ) : (
                <button type="button" className="library-clear" onClick={() => setShowImport(true)}>
                  <Plus size={15} /> 导入第一本书
                </button>
              )}
            </div>
          )}
        </section>
        <div className="library-footer"><Bookmark size={14} /> <span>留一页，给自己。</span></div>
      </main>
      <AnimatePresence>
        {showImport && <ImportModal onAdd={addBook} onClose={() => setShowImport(false)} />}
      </AnimatePresence>
    </motion.div>
  );
};
