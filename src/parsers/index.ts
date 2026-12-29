import { fileExtension, type ParsedBook } from "../domain/book";

export async function parseBookFile(file: File): Promise<ParsedBook> {
  switch (fileExtension(file.name)) {
    case ".pdf":
      return (await import("./pdf")).parsePdf(file);
    case ".epub":
      return (await import("./epub")).parseEpub(file);
    case ".fb2":
      return (await import("./fb2")).parseFb2(file);
    case ".txt":
      return (await import("./txt")).parseTxt(file);
    case ".cbz":
      return (await import("./cbz")).parseCbz(file);
    default:
      throw new Error("Supported files: PDF, EPUB, FB2, TXT, CBZ.");
  }
}
