import type { ParsedBook, ReaderPage, TocEntry } from "../domain/book";
import { makeCover, paginateText, titleFromFilename } from "./text";

// Match standalone conventional chapter headings, not arbitrary short lines.
const CHAPTER_HEADING = /^(?:第\s*[〇零一二三四五六七八九十百千万两\d]+\s*[章节卷回篇部][^\n]{0,45}|(?:chapter|part|book)\s+(?:\d+|[ivxlcdm]+)(?:\b|[.：:、-])[^\n]{0,45}|序章|序言|前言|楔子|引子|尾声|终章|后记)\s*$/i;

export function parseTxtChapters(text: string, title: string): { pages: ReaderPage[]; toc: TocEntry[] } {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const chapters: { heading: string; lines: string[] }[] = [];
  let chapter = { heading: title, lines: [] as string[] };
  let foundHeading = false;
  for (const line of lines) {
    const heading = line.trim();
    if (CHAPTER_HEADING.test(heading)) {
      if (chapter.lines.some((content) => content.trim()) || foundHeading) chapters.push(chapter);
      chapter = { heading, lines: [] };
      foundHeading = true;
    } else {
      chapter.lines.push(line);
    }
  }
  if (!foundHeading) {
    return { pages: paginateText(text, title), toc: [{ label: title, pageIndex: 0 }] };
  }
  chapters.push(chapter);
  const pages: ReaderPage[] = [];
  const toc: TocEntry[] = [];
  for (const entry of chapters) {
    const index = pages.length;
    toc.push({ label: entry.heading, pageIndex: index, location: { index, offset: 0 }, depth: 0 });
    pages.push(...paginateText(entry.lines.join("\n"), entry.heading));
  }
  return { pages, toc };
}

function decodeTxt(bytes: Uint8Array): string {
  const encodings = bytes[0] === 0xff && bytes[1] === 0xfe ? ["utf-16le"] :
    bytes[0] === 0xfe && bytes[1] === 0xff ? ["utf-16be"] : ["utf-8", "gb18030"];
  for (const encoding of encodings) {
    try {
      const text = new TextDecoder(encoding, { fatal: true }).decode(bytes);
      if (!text.includes("\u0000")) return text;
    } catch {
      // Try the next supported encoding before reporting an unreadable file.
    }
  }
  throw new Error("Unsupported TXT encoding.");
}

export async function parseTxt(file: File): Promise<ParsedBook> {
  const text = decodeTxt(new Uint8Array(await file.arrayBuffer()));
  if (!text.trim()) throw new Error("This TXT does not contain any readable pages.");
  const title = titleFromFilename(file.name);
  const { pages, toc } = parseTxtChapters(text, title);
  return {
    title,
    cover: makeCover(title, "TXT"),
    pages,
    toc,
    format: "txt",
  };
}
