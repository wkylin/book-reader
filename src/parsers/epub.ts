import Epub from "epubjs";
import type { Book, NavItem } from "epubjs";
import type { ParsedBook, ReaderPage, ReadingLocation, TocEntry } from "../domain/book";
import { makeCover, paginateText, titleFromFilename, urlToDataUrl } from "./text";

function normalizeText(text: string): string {
  return text.replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

const BLOCKS = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "li", "section",
  "article", "title", "blockquote", "figure", "figcaption", "caption", "tr", "pre"]);

type ContentEvent =
  | { kind: "text"; value: string }
  | { kind: "anchor"; id: string }
  | { kind: "image"; element: Element };

/** Walk in reading order, keeping an illustration between its own preceding and following text. */
function* contentEvents(node: Node, fragments: Set<string>): Generator<ContentEvent> {
  if (node.nodeType === Node.TEXT_NODE || node.nodeType === Node.CDATA_SECTION_NODE) {
    yield { kind: "text", value: node.textContent ?? "" };
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as Element;
  const name = el.localName.toLowerCase();
  if (name === "script" || name === "style" || name === "head") return;
  const block = BLOCKS.has(name);
  if (block || name === "br") yield { kind: "text", value: "\n" };
  for (const id of [el.id, el.getAttribute("name")]) {
    if (id && fragments.has(id)) yield { kind: "anchor", id };
  }
  if (name === "img" || name === "svg") {
    if (name === "svg") {
      for (const target of el.querySelectorAll("[id]")) {
        if (fragments.has(target.id)) yield { kind: "anchor", id: target.id };
      }
    }
    yield { kind: "image", element: el };
    return;
  }
  for (const child of el.childNodes) yield* contentEvents(child, fragments);
  if (block) yield { kind: "text", value: "\n" };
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
  const locations = new Map<string, ReadingLocation>();
  if (!anchors.size) return locations;
  let cursor = 0;
  const offsets = pages.map((page) => {
    const content = page.kind === "text" ? page.text : "";
    const found = text.indexOf(content, cursor);
    const offset = found < 0 ? cursor : found;
    cursor = offset + content.length;
    return { offset, end: cursor };
  });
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

async function illustrationUrl(book: Book, image: Element, sectionUrl?: string): Promise<string | undefined> {
  if (image.localName === "img") {
    const src = image.getAttribute("src");
    return src ? epubImageData(book, src, sectionUrl) : undefined;
  }

  const svg = image.cloneNode(true) as Element;
  const xlink = "http://www.w3.org/1999/xlink";
  for (const target of svg.querySelectorAll("image")) {
    const href = target.getAttribute("href") || target.getAttributeNS(xlink, "href");
    if (!href || href.startsWith("#")) continue;
    const data = await epubImageData(book, href, sectionUrl);
    if (!data) return undefined;
    target.setAttribute("href", data);
    target.removeAttributeNS(xlink, "href");
  }
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
}

async function appendSection(
  contents: Element, fragments: Set<string>, pages: ReaderPage[],
  readImage: (image: Element) => Promise<string | undefined>,
) {
  const locations = new Map<string, ReadingLocation>();
  const anchors = new Map<string, number>();
  let raw = "";
  let readable = false;

  // Anchors at the end of a text run (e.g. on the wrapping <figure>) belong
  // to the upcoming image. Anchors inside the text use UTF-16 source offsets.
  const flushText = () => {
    const text = normalizeText(raw);
    const records = text ? paginateText(text) : [];
    const end = raw.trimEnd().length;
    const inText = new Map<string, number>();
    for (const [id, position] of anchors) {
      if (position >= end) continue;
      let offset = normalizeText(raw.slice(0, position)).length;
      while (offset < text.length && /\s/.test(text[offset])) offset += 1;
      inText.set(id, offset);
      anchors.delete(id);
    }
    for (const [id, location] of mapTextAnchors(text, inText, records, pages.length)) locations.set(id, location);
    pages.push(...records);
    if (text) readable = true;
    raw = "";
  };

  const start = pages.length;
  for (const event of contentEvents(contents.querySelector("body") ?? contents, fragments)) {
    if (event.kind === "text") raw += event.value;
    if (event.kind === "anchor" && !anchors.has(event.id) && !locations.has(event.id)) {
      anchors.set(event.id, raw.length);
    }
    if (event.kind !== "image") continue;
    flushText();
    for (const id of anchors.keys()) locations.set(id, { index: pages.length, offset: 0 });
    anchors.clear();
    const image = event.element;
    const alt = (image.getAttribute("alt") || image.getAttribute("aria-label") ||
      (image.localName === "svg" ? image.querySelector("title")?.textContent : ""))?.trim();
    const src = await readImage(image).catch(() => undefined);
    if (src) {
      pages.push({ kind: "image", src, alt });
      readable = true;
    } else {
      // A missing figure is visible where the author placed it in the chapter.
      pages.push({ kind: "text", text: alt ? `[插图未能载入：${alt}]` : "[插图未能载入]" });
    }
  }
  flushText();
  if (pages.length > start) {
    const index = pages.length - 1;
    const last = pages[index];
    const offset = last.kind === "text" ? last.text.length : 0;
    for (const id of anchors.keys()) locations.set(id, { index, offset });
  }
  return { locations, readable };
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

    let hasReadableContent = false;
    for (let index = 0; index < spine.length; index += 1) {
      chapterStarts[index] = pages.length;
      const section = spine.get(index);
      const contents = await section.load(book.load.bind(book));
      chapterTitles[index] = contents.querySelector("h1, h2, h3")?.textContent?.trim() || `第 ${index + 1} 节`;
      const fragments = new Set(navigationItems.filter((item) => item.spineIndex === index && item.fragment).map((item) => item.fragment));
      const result = await appendSection(contents, fragments, pages, (image) => illustrationUrl(book, image, section.url));
      chapterAnchors[index] = result.locations;
      hasReadableContent ||= result.readable;
      section.unload();
    }

    if (!hasReadableContent) throw new Error("This EPUB does not contain any readable pages.");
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
    const coverUrl = await book.coverUrl().catch(() => null);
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
