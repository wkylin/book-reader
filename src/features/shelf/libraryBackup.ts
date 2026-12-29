import JSZip from "jszip";
import type { BookMeta } from "../../domain/book.ts";
import { isCurrentBook } from "../../infrastructure/bookStorage.ts";

const MANIFEST = "library.json";
const BACKUP_FORMAT = "qiyue-library";

export async function createLibraryBackup(ids: string[], getBook: (id: string) => Promise<BookMeta>): Promise<Blob> {
  const zip = new JSZip();
  const books: Omit<BookMeta, "pdfBlob">[] = [];
  for (const id of ids) {
    const book = await getBook(id);
    const { pdfBlob, ...record } = book;
    if (pdfBlob) zip.file(`pdf/${books.length}.pdf`, await pdfBlob.arrayBuffer());
    books.push(record);
  }
  zip.file(MANIFEST, JSON.stringify({ format: BACKUP_FORMAT, version: 1, books }));
  return zip.generateAsync({ type: "blob" });
}

export async function readLibraryBackup(file: Blob): Promise<BookMeta[]> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const manifest = zip.file(MANIFEST);
  if (!manifest) throw new Error("备份缺少书库目录。");
  const archive = JSON.parse(await manifest.async("string"));
  if (archive?.format !== BACKUP_FORMAT || archive.version !== 1 || !Array.isArray(archive.books)) {
    throw new Error("无法识别这份书库备份。");
  }
  const books: BookMeta[] = [];
  const ids = new Set<string>();
  for (const record of archive.books) {
    let book: unknown = record;
    if (record?.format === "pdf") {
      const pdf = zip.file(`pdf/${books.length}.pdf`);
      if (!pdf) throw new Error("备份缺少 PDF 正文。");
      book = { ...record, pdfBlob: new Blob([await pdf.async("arraybuffer")], { type: "application/pdf" }) };
    }
    if (!isCurrentBook(book) || ids.has(book.id) || book.id.startsWith("starter-")) {
      throw new Error("备份的书籍记录不完整。");
    }
    books.push(book);
    ids.add(book.id);
  }
  return books;
}
