import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { SUPPORTED_EXTENSIONS, type BookMeta } from "@/domain/book";
import { parseBookFile } from "@/parsers";
import { BookFilePicker } from "@/features/shelf/components/BookFilePicker";
import "@/features/shelf/components/ImportModal.css";

const IMPORT_FORMATS = ["PDF", "EPUB", "FB2", "TXT", "CBZ"];

function importErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/worker|dynamically imported module/i.test(message)) {
    return "解析组件加载失败，请重试。";
  }
  if (/Supported files/i.test(message)) {
    return "暂不支持这种文件格式，请选择 PDF、EPUB、FB2、TXT 或 CBZ。";
  }
  if (/does not contain any readable pages|does not contain any pages/i.test(message)) {
    return "这份文件里没有可阅读的页面。";
  }
  if (/not a valid EPUB/i.test(message)) return "这份 EPUB 文件无法读取，可能已损坏。";
  if (/not a valid FB2/i.test(message)) return "这份 FB2 文件无法读取，可能已损坏。";
  if (/does not contain any images/i.test(message)) return "这份 CBZ 压缩包里没有找到图片页面。";
  if (/Unsupported TXT encoding/i.test(message)) return "无法识别文本编码，请另存为 UTF-8 后重试。";
  if (/pdf/i.test(message)) return "这份 PDF 文件无法读取，请确认文件完整后重试。";
  return "导入失败，请确认文件完整后重试。";
}

export const ImportModal: React.FC<{ onAdd: (book: BookMeta) => void; onClose: () => void }> = ({ onAdd, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);
  const cancelRequest = useCallback(() => request.current?.abort(), []);
  const reducedMotion = useReducedMotion();
  const dismiss = useCallback(() => {
    cancelRequest();
    onClose();
  }, [onClose, cancelRequest]);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        dismiss();
      }
      if (event.key !== "Tab") return;
      const buttons = dialogRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
      if (!buttons?.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      const outside = !dialogRef.current?.contains(document.activeElement);
      if (event.shiftKey && (outside || document.activeElement === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (outside || document.activeElement === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      cancelRequest();
      document.removeEventListener("keydown", onKeyDown, true);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [dismiss, cancelRequest]);

  const handleFile = async (file: File) => {
    cancelRequest();
    const current = new AbortController();
    request.current = current;
    setError(null);
    setLoading(true);
    try {
      const parsed = await parseBookFile(file);
      if (current.signal.aborted) return;
      if (parsed.pages.length === 0 && !parsed.pdfBlob) {
        throw new Error("This file does not contain any readable pages.");
      }
      const uniqueId = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), (word) => word.toString(16).padStart(8, "0")).join("");
      const newBook: BookMeta = {
        ...parsed,
        id: `${parsed.format}-${uniqueId}`,
        title: parsed.title || "Untitled Book",
        progress: 0,
        bookmarks: [],
        sourceFile: file.name,
      };
      onAdd(newBook);
      dismiss();
    } catch (err) {
      if (current.signal.aborted) return;
      console.error("book parse error", err);
      setError(importErrorMessage(err));
    } finally {
      if (!current.signal.aborted) setLoading(false);
    }
  };

  return (
    <motion.div
      className="import-overlay"
      onClick={dismiss}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.2 }}
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-title"
        aria-describedby="import-description"
        onClick={(event) => event.stopPropagation()}
        className="import-dialog"
        initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.975 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0, y: 12, scale: 0.985 }}
        transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="import-dialog-visual" aria-hidden="true">
          <div className="import-book-stage">
            <div className="import-book">
              <div className="import-book-cover">
                <span className="import-book-cover-mark">栖页</span>
                <span className="import-book-cover-title">下一本书</span>
                <span className="import-book-cover-edition">QIYUE EDITION</span>
              </div>
              <div className="import-book-page">
                <span className="import-book-page-kicker">添加到私人书房</span>
                <strong className="import-book-page-title">把喜欢的故事，<br />放上书架。</strong>
                <p className="import-book-page-copy">一本书，一段可以反复回去的时光。</p>
                <div className="import-book-page-tags">
                  {IMPORT_FORMATS.map((format) => <span key={format}>{format}</span>)}
                </div>
                <span className="import-book-page-foot">文件只保存在这台设备</span>
              </div>
            </div>
            <div className="import-book-shelf" />
          </div>
          <p className="import-dialog-caption">下一本好书，正在等你。</p>
        </div>
        <div className="import-dialog-content">
          <div className="import-dialog-heading">
            <div>
              <span className="import-dialog-eyebrow">添加到书架</span>
              <h3 id="import-title">导入书籍</h3>
            </div>
            <button ref={closeRef} type="button" className="import-dialog-close" onClick={dismiss} aria-label="关闭">
              <X size={19} aria-hidden="true" />
            </button>
          </div>
          <p id="import-description" className="import-dialog-description">选择一本书，放进你的私人书房。</p>
          <BookFilePicker accept={SUPPORTED_EXTENSIONS.join(",")} disabled={loading} onFile={handleFile} />
          {loading && <div className="import-dialog-status" role="status">正在解析书籍…</div>}
          {error && <div className="import-dialog-error" role="alert">{error}</div>}
          <div className="import-dialog-footer">
            <span>支持 PDF、EPUB、FB2、TXT、CBZ</span>
            <button type="button" onClick={dismiss}>取消</button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
