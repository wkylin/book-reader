import type { PDFDocumentProxy } from "pdfjs-dist";
import type { TocEntry } from "../domain/book";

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
