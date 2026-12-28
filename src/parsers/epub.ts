import Epub from "epubjs";
import type { Book, NavItem } from "epubjs";
import type { ParsedBook, ReaderPage } from "../domain/book";
import { makeCover, paginateText, titleFromFilename, urlToDataUrl } from "./text";

function textFromElement(root: Element): string {
  const blocks = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "li", "section", "article", "title", "blockquote"]);
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? "";
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const el = node as Element;
    const name = el.localName?.toLowerCase() ?? "";
    if (name === "script" || name === "style") return "";
    if (name === "br") return "\n";
    const inner = [...el.childNodes].map(walk).join("");
    return blocks.has(name) ? `\n${inner.trim()}\n` : inner;
  };
  return walk(root).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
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
      items: { href?: string }[];
      get: (index: number) => {
        load: (request: typeof book.load) => Promise<Element>;
        unload: () => void;
        url?: string;
      };
    };
    const pages: ReaderPage[] = [];
    const toc: { label: string; pageIndex: number }[] = [];
    const chapterStarts: number[] = [];

    for (let index = 0; index < spine.length; index += 1) {
      chapterStarts[index] = pages.length;
      const section = spine.get(index);
      const contents = await section.load(book.load.bind(book));
      const text = textFromElement(contents);
      if (text) {
        pages.push(...paginateText(text));
      } else {
        const images = [...contents.querySelectorAll("img")];
        for (const image of images) {
          const src = image.getAttribute("src");
          if (!src) continue;
          try {
            pages.push({ kind: "image", src: await urlToDataUrl(new URL(src, section.url || window.location.href).href) });
          } catch {
            // Skip images that cannot be inlined for offline reading.
          }
        }
      }
      section.unload();
    }

    const walkToc = (items: NavItem[]) => {
      for (const item of items) {
        const href = item.href?.split("#")[0] ?? "";
        const spineIndex = spine.items.findIndex((spineItem) => spineItem.href?.includes(href) || href.includes(spineItem.href ?? ""));
        toc.push({
          label: item.label?.trim() || "Chapter",
          pageIndex: spineIndex >= 0 ? chapterStarts[spineIndex] ?? 0 : 0,
        });
        if (item.subitems?.length) walkToc(item.subitems);
      }
    };
    walkToc(navigation.toc ?? []);

    if (pages.length === 0) {
      pages.push({ kind: "text", title: metadata.title || titleFromFilename(file.name), text: "" });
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
