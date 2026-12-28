import type { ParsedBook, ReaderPage } from "../domain/book";
import { blobToDataUrl, makeCover, paginateText, titleFromFilename } from "./text";

function decodeFb2(buffer: ArrayBuffer): string {
  const preview = new TextDecoder("utf-8").decode(buffer.slice(0, 240));
  const encoding = preview.match(/encoding\s*=\s*["']([^"']+)["']/i)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(encoding).decode(buffer);
  } catch {
    return new TextDecoder("utf-8").decode(buffer);
  }
}

function localName(node: Element): string {
  return node.localName || node.nodeName.replace(/^.*:/, "");
}

function childElements(node: Element, name: string): Element[] {
  return [...node.children].filter((child) => localName(child) === name);
}

function firstText(node: Element | undefined, name: string): string {
  if (!node) return "";
  const match = [...node.getElementsByTagName("*")].find((el) => localName(el) === name);
  return match?.textContent?.trim() ?? "";
}

export async function parseFb2(file: File): Promise<ParsedBook> {
  const xml = decodeFb2(await file.arrayBuffer());
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) {
    throw new Error("This file is not a valid FB2 book.");
  }

  const root = doc.documentElement;
  const description = childElements(root, "description")[0];
  const titleInfo = description ? childElements(description, "title-info")[0] : undefined;
  const title = firstText(titleInfo, "book-title") || titleFromFilename(file.name);

  const binaries = new Map<string, { type: string; data: string }>();
  for (const binary of childElements(root, "binary")) {
    const id = binary.getAttribute("id");
    const data = binary.textContent?.replace(/\s+/g, "") ?? "";
    if (id && data) {
      binaries.set(id, {
        type: binary.getAttribute("content-type") || "image/jpeg",
        data,
      });
    }
  }

  const coverImage = [...(titleInfo?.getElementsByTagName("*") ?? [])].find(
    (el) => localName(el) === "image",
  );
  const coverHref = coverImage?.getAttribute("l:href") || coverImage?.getAttribute("href");
  const coverId = coverHref?.replace(/^#/, "");
  const coverBinary = coverId ? binaries.get(coverId) : undefined;
  const cover = coverBinary
    ? await blobToDataUrl(base64ToBlob(coverBinary.data, coverBinary.type))
    : makeCover(title, "FB2");

  const pages: ReaderPage[] = [];
  const toc: { label: string; pageIndex: number }[] = [];
  const bodies = childElements(root, "body");

  for (const body of bodies) {
    collectFb2Content(body, pages, toc, binaries);
  }

  if (pages.length === 0) {
    pages.push({ kind: "text", title, text: "" });
  }

  return { title, cover, pages, toc: toc.length ? toc : [{ label: title, pageIndex: 0 }], format: "fb2" };
}

function appendImage(node: Element, pages: ReaderPage[], binaries: Map<string, { type: string; data: string }>) {
  const href = node.getAttribute("l:href") || node.getAttribute("href") || "";
  const binary = binaries.get(href.replace(/^#/, ""));
  if (binary) {
    pages.push({ kind: "image", src: `data:${binary.type};base64,${binary.data}` });
  }
}

function collectFb2Content(
  node: Element,
  pages: ReaderPage[],
  toc: { label: string; pageIndex: number }[],
  binaries: Map<string, { type: string; data: string }>,
) {
  const sections = childElements(node, "section");
  if (sections.length > 0) {
    for (const section of sections) {
      const heading = childElements(section, "title")
        .map((title) => title.textContent?.replace(/\s+/g, " ").trim() ?? "")
        .find(Boolean);
      if (heading) toc.push({ label: heading, pageIndex: pages.length });

      const paragraphs: string[] = [];
      for (const child of [...section.children]) {
        const name = localName(child);
        if (name === "title" || name === "section") continue;
        if (name === "image") {
          if (paragraphs.length > 0) {
            pages.push(...paginateText(paragraphs.join("\n\n"), heading));
            paragraphs.length = 0;
          }
          appendImage(child, pages, binaries);
          continue;
        }
        const text = child.textContent?.trim();
        if (text) paragraphs.push(text);
      }
      if (paragraphs.length > 0 || heading) {
        pages.push(...paginateText(paragraphs.join("\n\n"), heading));
      }
      if (childElements(section, "section").length > 0) {
        collectFb2Content(section, pages, toc, binaries);
      }
    }
    return;
  }

  for (const child of [...node.children]) {
    const name = localName(child);
    if (name === "image") appendImage(child, pages, binaries);
    else if (name === "p" || name === "v" || name === "title" || name === "subtitle") {
      const text = child.textContent?.trim();
      if (text) pages.push(...paginateText(text));
    } else {
      collectFb2Content(child, pages, toc, binaries);
    }
  }
}

function base64ToBlob(data: string, type: string): Blob {
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type });
}
