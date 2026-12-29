import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?worker&url";
import type { ParsedBook, TocEntry } from "../domain/book";
import { makeCover, titleFromFilename } from "./text";

// Let Vite serve/bundle the worker as a real module worker. Using a plain `?url`
// asset keeps the raw node_modules path, which fails when Vite's dev transform
// injects the HMR client into the worker and can break the fake-worker fallback.
GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type PdfOutlineNode = Awaited<ReturnType<PDFDocumentProxy["getOutline"]>>[number];

/** Resolve local PDF bookmarks, retaining the physical page and outline depth. */
export async function readPdfOutline(pdf: PDFDocumentProxy): Promise<TocEntry[]> {
  const outline = await pdf.getOutline().catch(() => null);
  const toc: TocEntry[] = [];
  const walk = async (items: PdfOutlineNode[], depth: number) => {
    for (const item of items) {
      try {
        const destination = typeof item.dest === "string" ? await pdf.getDestination(item.dest) : item.dest;
        const reference = destination?.[0];
        const index = typeof reference === "number"
          ? reference
          : reference && typeof reference === "object" && "num" in reference
            ? await pdf.getPageIndex(reference)
            : -1;
        if (Number.isInteger(index) && index >= 0 && index < pdf.numPages) {
          toc.push({
            label: item.title.trim() || `第 ${index + 1} 页`,
            pageIndex: Math.floor(index / 2),
            location: { index, offset: 0 },
            depth,
          });
        }
      } catch {
        // A broken or external bookmark should not prevent importing the document.
      }
      await walk(item.items ?? [], depth + 1);
    }
  };
  await walk(outline ?? [], 0);
  return toc;
}

export function pdfPageEntries(pageCount: number): TocEntry[] {
  return Array.from({ length: pageCount }, (_, index) => ({
    label: `第 ${index + 1} 页`,
    pageIndex: Math.floor(index / 2),
    location: { index, offset: 0 },
  }));
}

export async function parsePdf(file: File): Promise<ParsedBook> {
  const data = new Uint8Array(await file.arrayBuffer());
  const task = getDocument({ data });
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
  const data = new Uint8Array(await file.arrayBuffer());
  const task = getDocument({ data });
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
