import type { ParsedBook } from "../domain/book";
import { makeCover, paginateText, titleFromFilename } from "./text";

export async function parseTxt(file: File): Promise<ParsedBook> {
  const text = await file.text();
  const title = titleFromFilename(file.name);
  const pages = paginateText(text, title);
  return {
    title,
    cover: makeCover(title, "TXT"),
    pages,
    toc: [{ label: title, pageIndex: 0 }],
    format: "txt",
  };
}
