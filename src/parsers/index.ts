import { fileExtension, type ParsedBook } from "../domain/book";
import { parseCbz } from "./cbz";
import { parseEpub } from "./epub";
import { parseFb2 } from "./fb2";
import { parsePdf } from "./pdf";
import { parseTxt } from "./txt";

export async function parseBookFile(file: File): Promise<ParsedBook> {
  switch (fileExtension(file.name)) {
    case ".pdf":
      return parsePdf(file);
    case ".epub":
      return parseEpub(file);
    case ".fb2":
      return parseFb2(file);
    case ".txt":
      return parseTxt(file);
    case ".cbz":
      return parseCbz(file);
    default:
      throw new Error("Supported files: PDF, EPUB, FB2, TXT, CBZ.");
  }
}
