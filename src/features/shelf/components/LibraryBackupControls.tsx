import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { useReaderStore } from "@/store/readerStore";

export function LibraryBackupControls() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const librarySize = useReaderStore((state) => state.library.length);

  const download = async () => {
    setBusy(true);
    setMessage("正在打包书籍和阅读记录…");
    try {
      const { createLibraryBackup } = await import("../libraryBackup");
      const { library, getFullBook } = useReaderStore.getState();
      const backup = await createLibraryBackup(library.map((book) => book.id), getFullBook);
      const url = URL.createObjectURL(backup);
      const link = document.createElement("a");
      link.href = url;
      link.download = `栖页书库-${new Date().toISOString().slice(0, 10)}.zip`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setMessage(`备份已生成，含 ${library.length} 本个人藏书及阅读记录。`);
    } catch {
      setMessage("备份生成失败，请重试。");
    } finally {
      setBusy(false);
    }
  };

  const restore = async (file: File) => {
    setBusy(true);
    setMessage("正在检查备份…");
    try {
      const { readLibraryBackup } = await import("../libraryBackup");
      const books = await readLibraryBackup(file);
      const { library, setLibrary } = useReaderStore.getState();
      const existing = new Set(library.map((book) => book.id));
      const additions = books.filter((book) => !existing.has(book.id));
      if (additions.length) setLibrary([...library, ...additions]);
      const skipped = books.length - additions.length;
      setMessage(`已恢复 ${additions.length} 本书${skipped ? `，跳过 ${skipped} 本已有藏书` : ""}。`);
    } catch {
      setMessage("无法恢复，请选择完整的栖页书库备份。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="library-backup" aria-label="个人书库备份">
      <button type="button" disabled={busy || !librarySize} onClick={() => void download()}>
        <Download size={14} />导出备份
      </button>
      <button type="button" disabled={busy} onClick={() => fileRef.current?.click()}>
        <Upload size={14} />恢复备份
      </button>
      <input type="file" hidden ref={fileRef} accept=".zip,application/zip" aria-label="选择书库备份" onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) void restore(file);
      }} />
      {message && <span role="status">{message}</span>}
    </div>
  );
}
