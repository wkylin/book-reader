import JSZip from "jszip";
import type { ParsedBook, ReaderPage } from "../domain/book";
import { blobToDataUrl, makeCover, titleFromFilename } from "./text";

const IMAGE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
};

function imageType(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return IMAGE_TYPES[ext] ?? "application/octet-stream";
}

const IMAGE_RE = /\.(jpe?g|png|gif|webp|bmp)$/i;

export async function parseCbz(file: File): Promise<ParsedBook> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const names = Object.keys(zip.files)
    .filter((name) => {
      const entry = zip.files[name];
      return Boolean(entry && !entry.dir && IMAGE_RE.test(name) && !name.split("/").pop()?.startsWith("."));
    })
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

  if (names.length === 0) {
    throw new Error("This CBZ file does not contain any images.");
  }

  const pages: ReaderPage[] = [];
  for (const name of names) {
    const bytes = await zip.files[name].async("uint8array");
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type: imageType(name) });
    pages.push({ kind: "image", src: await blobToDataUrl(blob) });
  }

  const title = titleFromFilename(file.name);
  const cover = pages[0]?.kind === "image" ? pages[0].src : makeCover(title, "CBZ");
  return {
    title,
    cover,
    pages,
    toc: pages.map((_, index) => ({ label: `Page ${index + 1}`, pageIndex: index })),
    format: "cbz",
    faceCount: pages.length,
  };
}
