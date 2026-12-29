import { useEffect, useRef, useState } from "react";
import { getBookAnnotations, type BookMeta, type ShelfBook } from "@/domain/book";
import { useReaderStore } from "@/store/readerStore";

interface Props {
  book: ShelfBook;
  onCancel: () => void;
  onRemove: (book: BookMeta) => void;
}

export function RemoveBookDialog({ book, onCancel, onRemove }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const active = useRef(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const annotations = getBookAnnotations(book).length;
  useEffect(() => {
    const dialog = dialogRef.current;
    active.current = true;
    dialog?.showModal();
    return () => {
      active.current = false;
      dialog?.close();
    };
  }, []);
  const remove = async () => {
    setBusy(true);
    setError(false);
    try {
      const fullBook = await useReaderStore.getState().getFullBook(book.id);
      if (active.current) onRemove(fullBook);
    } catch {
      if (active.current) {
        setBusy(false);
        setError(true);
      }
    }
  };

  return (
    <dialog className="library-remove-dialog" ref={dialogRef} aria-labelledby="remove-title"
      aria-describedby="remove-description" onCancel={onCancel}>
      <h2 id="remove-title">移除《{book.title}》？</h2>
      <p id="remove-description">书籍和阅读进度将一并移除{annotations ? `，包含 ${annotations} 条书签或标注` : ""}。</p>
      {error && <p role="alert">暂时无法读取这本书，请重试。</p>}
      <div>
        <button type="button" onClick={onCancel}>取消</button>
        <button type="button" disabled={busy} onClick={() => void remove()}>{busy ? "正在移除…" : "移除书籍"}</button>
      </div>
    </dialog>
  );
}
