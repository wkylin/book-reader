import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?worker&url";
import type { ParsedBook, TocEntry } from "../domain/book";
import { makeCover, titleFromFilename } from "./text";
import { readPdfOutline } from "./pdfOutline";

export { readPdfOutline };

// Let Vite serve/bundle the worker as a real module worker. Using a plain `?url`
// asset keeps the raw node_modules path, which fails when Vite's dev transform
// injects the HMR client into the worker and can break the fake-worker fallback.
GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export function pdfPageEntries(pageCount: number): TocEntry[] {
  return Array.from({ length: pageCount }, (_, index) => ({
    label: `第 ${index + 1} 页`,
    pageIndex: Math.floor(index / 2),
    location: { index, offset: 0 },
  }));
}

export function openPdf(buffer: ArrayBuffer) {
  return getDocument({ data: new Uint8Array(buffer) });
}

export async function parsePdf(file: File): Promise<ParsedBook> {
  const task = openPdf(await file.arrayBuffer());
  const pdf = await task.promise;
  try {
    if (pdf.numPages < 1) {
      throw new Error("This PDF does not contain any pages.");
    }

    const metadata = await pdf.getMetadata().catch(() => null);
    const info = metadata?.info as { Title?: string } | undefined;
    const title = info?.Title?.trim() || titleFromFilename(file.name);
    const cover = await renderCover(pdf).catch(() => makeCover(title, "PDF"));
    const outline = await readPdfOutline(pdf);

    return {
      title,
      cover,
      pages: [],
      toc: outline.length ? outline : pdfPageEntries(pdf.numPages),
      format: "pdf",
      pdfBlob: file,
      faceCount: pdf.numPages,
    };
  } finally {
    await pdf.cleanup().catch(() => {});
    await task.destroy().catch(() => {});
  }
}

export async function renderPdfCover(file: Blob): Promise<string> {
  const task = openPdf(await file.arrayBuffer());
  const pdf = await task.promise;
  try {
    return await renderCover(pdf);
  } finally {
    await pdf.cleanup().catch(() => {});
    await task.destroy().catch(() => {});
  }
}

async function renderCover(pdf: Awaited<ReturnType<typeof getDocument>["promise"]>): Promise<string> {
  const page = await pdf.getPage(1);
  // The cover is also used as the 3D hardcover texture by the reader, where it
  // is shown well over 400 CSS pixels wide (and larger on HiDPI screens).
  // Render it around 1024px wide instead of the old 0.6x (often ~250px) scale.
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = Math.min(2.5, Math.max(1, 1024 / Math.max(1, baseViewport.width)));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  await page.render({ canvas, viewport }).promise;
  const cover = canvas.toDataURL("image/jpeg", 0.9);
  page.cleanup();
  return cover;
}
