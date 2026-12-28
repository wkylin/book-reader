import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, Bookmark, Plus, Search } from "lucide-react";
import readingNookIllustration from "@/assets/reading-nook.webp";
import emptyShelfIllustration from "@/assets/empty-shelf.webp";
import { useReaderStore } from "@/store/readerStore";
import { FormatSelect } from "@/features/shelf/components/FormatSelect";
import { ImportModal } from "@/features/shelf/components/ImportModal";
import { ShelfBookCard } from "@/features/shelf/components/ShelfBookCard";
import "@/features/shelf/shelf.css";

export const ShelfView: React.FC = React.memo(() => {
  const library = useReaderStore((state) => state.library);
  const openBook = useReaderStore((state) => state.openBook);
  const addBook = useReaderStore((state) => state.addBook);
  const removeBook = useReaderStore((state) => state.removeBook);
  const [showImport, setShowImport] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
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
          <div className="library-intro-content">
            <h1 className="library-intro-title">在书页间，安放时光。</h1>
            <p className="library-intro-copy">为喜欢的书，留一处安静的角落。</p>
          </div>
          <img className="library-intro-illustration" src={readingNookIllustration} width={1536} height={1024} alt="" aria-hidden="true" />
          <div className="library-stats" aria-label="书架概况">
            <div className="library-stat"><span className="library-stat-value">{library.length}</span><span className="library-stat-label">本藏书</span></div>
            <div className="library-stat"><span className="library-stat-value">{readingCount}</span><span className="library-stat-label">本有进度</span></div>
            <div className="library-stat"><span className="library-stat-value">{bookmarkCount}</span><span className="library-stat-label">枚书签</span></div>
          </div>
        </section>
        <section className="library-section" aria-labelledby="library-title">
          <div className="library-section-header">
            <div>
              <div className="library-section-heading">
                <h2 id="library-title" className="library-section-title">
                  我的书架 <span className="library-section-count">{visibleBooks.length}</span>
                </h2>
                {library.length > 0 && (
                  <button type="button" className="library-manage" aria-pressed={isEditing} onClick={() => setIsEditing((editing) => !editing)}>
                    {isEditing ? "完成" : "管理"}
                  </button>
                )}
              </div>
              <p className="library-section-hint">点击书本阅读；书多时可左右滑动。</p>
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
            <div className={`library-shelf-display${isEditing ? " is-editing" : ""}`}>
              <div className="library-grid" style={{ backgroundImage: `url(${emptyShelfIllustration})` }}>
                <div className="library-books" role="list" aria-label="书架上的书，可左右滚动" tabIndex={0}>
                  {visibleBooks.map((book) => (
                    <ShelfBookCard
                      key={book.id}
                      book={book}
                      onOpen={(origin) => openBook(book.id, origin)}
                      onRemove={() => removeBook(book.id)}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className={`library-empty${library.length ? " library-empty--filtered" : ""}`}>
              {library.length ? (
                <div className="library-empty-mark"><Search size={25} aria-hidden="true" /></div>
              ) : (
                <img className="library-empty-illustration" src={emptyShelfIllustration} width={1774} height={887} alt="" aria-hidden="true" />
              )}
              <div className="library-empty-content">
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
                    <Plus size={15} aria-hidden="true" /> 导入第一本书
                  </button>
                )}
              </div>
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
});
