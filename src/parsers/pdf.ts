import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { ParsedBook } from "../domain/book";
import { makeCover, titleFromFilename } from "./text";

GlobalWorkerOptions.workerSrc = pdfWorker;

export async function parsePdf(file: File): Promise<ParsedBook> {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await getDocument({ data }).promise;
  try {
    if (pdf.numPages < 1) {
      throw new Error("This PDF does not contain any pages.");
    }

    const metadata = await pdf.getMetadata().catch(() => null);
    const info = metadata?.info as { Title?: string } | undefined;
    const title = info?.Title?.trim() || titleFromFilename(file.name);
    const cover = await renderCover(pdf).catch(() => makeCover(title, "PDF"));

    return {
      title,
      cover,
      pages: [],
      toc: Array.from({ length: pdf.numPages }, (_, index) => ({
        label: `Page ${index + 1}`,
        pageIndex: Math.floor(index / 2),
      })),
      format: "pdf",
      pdfBlob: file,
      faceCount: pdf.numPages,
    };
  } finally {
    await pdf.cleanup();
  }
}

async function renderCover(pdf: Awaited<ReturnType<typeof getDocument>["promise"]>): Promise<string> {
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 0.6 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  await page.render({ canvas, viewport }).promise;
  const cover = canvas.toDataURL("image/jpeg", 0.84);
  page.cleanup();
  return cover;
}
