import Epub from "epubjs";
import type { Book, NavItem } from "epubjs";
import type { ParsedBook, ReaderPage, ReadingLocation, TocEntry } from "../domain/book";
import { makeCover, paginateText, titleFromFilename, urlToDataUrl } from "./text";

function normalizeText(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function textFromElement(root: Element, fragments: Set<string>) {
  const blocks = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "li", "section", "article", "title", "blockquote"]);
  const pieces: string[] = [];
  const anchors = new Map<string, number>();
  let length = 0;
  const append = (text: string) => {
    pieces.push(text);
    length += text.length;
  };
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      append(node.textContent ?? "");
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as Element;
    const name = el.localName?.toLowerCase() ?? "";
    if (name === "script" || name === "style") return;
    const block = blocks.has(name);
    if (block || name === "br") append("\n");
    for (const id of [el.id, el.getAttribute("name")]) {
      if (id && fragments.has(id) && !anchors.has(id)) anchors.set(id, length);
    }
    for (const child of el.childNodes) walk(child);
    if (block) append("\n");
  };
  walk(root.querySelector("body") ?? root);
  const raw = pieces.join("");
  const text = normalizeText(raw);
  for (const [id, position] of anchors) {
    let offset = normalizeText(raw.slice(0, position)).length;
    while (offset < text.length && /\s/.test(text[offset])) offset += 1;
    anchors.set(id, offset);
  }
  return { text, anchors };
}

function decodePath(value: string): string {
  try { return decodeURIComponent(value); } catch { return value; }
}

function normalizedPath(value: string): string {
  try {
    return decodePath(new URL(value, "https://book.invalid/").pathname).replace(/^\/+/, "");
  } catch {
    return decodePath(value);
  }
}

function findSpineIndex(href: string, items: { href?: string; url?: string }[]): number {
  if (!href) return -1;
  const path = normalizedPath(href);
  const matches = items.flatMap((item, index) => {
    const candidates = [item.href, item.url].filter((value): value is string => Boolean(value)).map(normalizedPath);
    return candidates.includes(path) ? [index] : [];
  });
  if (matches.length === 1) return matches[0];
  const suffix = items.flatMap((item, index) => {
    const candidate = item.href && normalizedPath(item.href);
    return candidate && (path.endsWith(`/${candidate}`) || candidate.endsWith(`/${path}`)) ? [index] : [];
  });
  return suffix.length === 1 ? suffix[0] : -1;
}

function mapTextAnchors(text: string, anchors: Map<string, number>, pages: ReaderPage[], start: number) {
  let cursor = 0;
  const offsets = pages.map((page) => {
    const content = page.kind === "text" ? page.text : "";
    const found = text.indexOf(content, cursor);
    const offset = found < 0 ? cursor : found;
    cursor = offset + content.length;
    return { offset, end: cursor };
  });
  const locations = new Map<string, ReadingLocation>();
  for (const [id, position] of anchors) {
    let index = offsets.findIndex(({ end }) => position < end);
    if (index < 0) index = offsets.length - 1;
    if (index >= 0) {
      const { offset, end } = offsets[index];
      locations.set(id, { index: start + index, offset: Math.max(0, Math.min(end - offset, position - offset)) });
    }
  }
  return locations;
}

async function epubImageData(book: Book, src: string, sectionUrl?: string): Promise<string | undefined> {
  if (src.startsWith("data:") || src.startsWith("blob:")) return urlToDataUrl(src);
  const base = new URL(sectionUrl || "/", window.location.href);
  const url = new URL(src, base);
  if (!/^(?:https?:)?\/\//i.test(src) && book.archive) {
    try {
      const embedded = await book.archive.getBase64(url.pathname);
      if (embedded) return embedded;
    } catch {
      // Fall back to the linked location if the archive entry is unavailable.
    }
  }
  // Preserve existing support for books with a CORS-accessible linked image
  // when the file is not embedded in the EPUB archive.
  return urlToDataUrl(url.href);
}

function waitForEpubOpen(book: Book): Promise<void> {
  return new Promise((resolve, reject) => {
    const fail = (err: unknown) => {
      book.off("openFailed", fail);
      reject(err instanceof Error ? err : new Error("Failed to open EPUB"));
    };
    book.on("openFailed", fail);
    book.opened.then(() => {
      book.off("openFailed", fail);
      resolve();
    }, fail);
  });
}

export async function parseEpub(file: File): Promise<ParsedBook> {
  const book = Epub(await file.arrayBuffer());
  try {
    await waitForEpubOpen(book);
    const metadata = await book.loaded.metadata;
    const navigation = await book.loaded.navigation;
    const spine = book.spine as unknown as {
      length: number;
      items: { href?: string; url?: string }[];
      get: (index: number) => {
        load: (request: typeof book.load) => Promise<Element>;
        unload: () => void;
        url?: string;
      };
    };
    const pages: ReaderPage[] = [];
    const chapterStarts: number[] = [];
    const chapterTitles: string[] = [];
    const chapterAnchors: Map<string, ReadingLocation>[] = [];
    const navigationItems: { label: string; spineIndex: number; fragment: string; depth: number }[] = [];
    const walkToc = (items: NavItem[], depth = 0, parentIndex = -1) => {
      for (const item of items) {
        const [href, fragment = ""] = (item.href ?? "").split("#");
        const spineIndex = href ? findSpineIndex(href, spine.items) : parentIndex;
        navigationItems.push({ label: item.label?.trim() || "章节", spineIndex, fragment: decodePath(fragment), depth });
        if (item.subitems?.length) walkToc(item.subitems, depth + 1, spineIndex);
      }
    };
    walkToc(navigation.toc ?? []);

    for (let index = 0; index < spine.length; index += 1) {
      chapterStarts[index] = pages.length;
      const section = spine.get(index);
      const contents = await section.load(book.load.bind(book));
      chapterTitles[index] = contents.querySelector("h1, h2, h3")?.textContent?.trim() || `第 ${index + 1} 节`;
      const fragments = new Set(navigationItems.filter((item) => item.spineIndex === index && item.fragment).map((item) => item.fragment));
      const { text, anchors } = textFromElement(contents, fragments);
      if (text) {
        const sectionPages = paginateText(text);
        chapterAnchors[index] = mapTextAnchors(text, anchors, sectionPages, pages.length);
        pages.push(...sectionPages);
      } else {
        chapterAnchors[index] = new Map();
        const images = [...contents.querySelectorAll("img")];
        for (const image of images) {
          const src = image.getAttribute("src");
          if (!src) continue;
          try {
            const data = await epubImageData(book, src, section.url);
            if (data) {
              for (let element: Element | null = image; element; element = element.parentElement) {
                if (fragments.has(element.id) && !chapterAnchors[index].has(element.id)) {
                  chapterAnchors[index].set(element.id, { index: pages.length, offset: 0 });
                }
              }
              pages.push({ kind: "image", src: data });
            }
          } catch {
            // Skip images that cannot be inlined for offline reading.
          }
        }
      }
      section.unload();
    }

    if (pages.length === 0) {
      pages.push({ kind: "text", title: metadata.title || titleFromFilename(file.name), text: "" });
    }
    const imageOnly = pages.every((page) => page.kind === "image");
    const toc: TocEntry[] = navigationItems.filter((item) => item.spineIndex >= 0).map((item) => {
      const anchor = chapterAnchors[item.spineIndex]?.get(item.fragment);
      const location = anchor ?? { index: Math.min(pages.length - 1, chapterStarts[item.spineIndex] ?? 0), offset: 0 };
      return { label: item.label, pageIndex: imageOnly ? Math.floor(location.index / 2) : location.index, location, depth: item.depth };
    });
    if (!toc.length) {
      for (let section = 0; section < chapterStarts.length; section += 1) {
        const index = chapterStarts[section];
        if (index < pages.length && (section === 0 || index !== chapterStarts[section - 1])) {
          toc.push({ label: chapterTitles[section], pageIndex: imageOnly ? Math.floor(index / 2) : index, location: { index, offset: 0 }, depth: 0 });
        }
      }
    }

    let cover = makeCover(metadata.title || titleFromFilename(file.name), "EPUB");
    const coverUrl = await book.coverUrl();
    if (coverUrl) {
      try {
        cover = await urlToDataUrl(coverUrl);
      } catch {
        // Keep the generated cover when the EPUB cover cannot be inlined.
      }
    }

    return {
      title: metadata.title || titleFromFilename(file.name),
      cover,
      pages,
      toc: toc.length ? toc : [{ label: metadata.title || "Book", pageIndex: 0 }],
      format: "epub",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to import this file.";
    throw new Error(message.startsWith("Cannot load book") ? "This file is not a valid EPUB." : message);
  } finally {
    book.destroy();
  }
}
