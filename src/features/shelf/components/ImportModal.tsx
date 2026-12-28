import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { SUPPORTED_EXTENSIONS, type BookMeta } from "@/domain/book";
import { parseBookFile } from "@/parsers";
import { BookFilePicker } from "@/features/shelf/components/BookFilePicker";
import "@/features/shelf/components/ImportModal.css";

export const ImportModal: React.FC<{ onAdd: (book: BookMeta) => void; onClose: () => void }> = ({ onAdd, onClose }) => {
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
        ...parsed,
        id: `${parsed.format}-${Date.now()}`,
        title: parsed.title || "Untitled Book",
        progress: 0,
        bookmarks: [],
        sourceFile: file.name,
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
