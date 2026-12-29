import { useEffect, useState } from "react";
import { getDocument, type PDFDocumentProxy, type PDFDocumentLoadingTask, type RenderTask } from "pdfjs-dist";
import "@/parsers/pdf";

interface PdfSession {
  promise: Promise<PDFDocumentProxy>;
  dispose: () => Promise<void>;
  users: number;
  timer?: ReturnType<typeof setTimeout>;
}

const sessions = new WeakMap<Blob, PdfSession>();
const thumbnails = new WeakMap<Blob, Map<number, string>>();

function acquirePdf(blob: Blob) {
  let session = sessions.get(blob);
  if (!session) {
    let loading: PDFDocumentLoadingTask | undefined;
    const promise = blob.arrayBuffer().then((buffer) => {
      loading = getDocument({ data: new Uint8Array(buffer) });
      return loading.promise;
    }).catch(async (error: unknown) => {
      await loading?.destroy().catch(() => {});
      throw error;
    });
    session = {
      promise,
      users: 0,
      async dispose() {
        await promise.catch(() => {});
        await loading?.destroy().catch(() => {});
      },
    };
    sessions.set(blob, session);
  }
  if (session.timer) clearTimeout(session.timer);
  session.users += 1;
  const active = session;
  return {
    promise: active.promise,
    release() {
      active.users -= 1;
      if (active.users > 0) return;
      active.timer = setTimeout(() => {
        if (active.users > 0) return;
        if (sessions.get(blob) === active) sessions.delete(blob);
        void active.dispose();
      }, 500);
    },
  };
}

/** A local PDF document is shared by navigation, search and visible bookmark previews. */
export function usePdfDocument(blob?: Blob): { pdf?: PDFDocumentProxy; error?: string } {
  const [result, setResult] = useState<{ blob: Blob; pdf?: PDFDocumentProxy; error?: string }>();
  useEffect(() => {
    if (!blob) return;
    let active = true;
    const session = acquirePdf(blob);
    void session.promise.then((pdf) => {
      if (active) setResult({ blob, pdf });
    }).catch(() => {
      if (active) setResult({ blob, error: "无法预览此 PDF。" });
    });
    return () => {
      active = false;
      session.release();
    };
  }, [blob]);
  if (!blob || result?.blob !== blob) return {};
  return result;
}

export function usePdfThumbnail(blob: Blob | undefined, pdf: PDFDocumentProxy | undefined, index: number) {
  const [result, setResult] = useState<{ blob: Blob; index: number; url?: string; failed?: boolean }>();
  const cached = blob && thumbnails.get(blob)?.get(index);
  useEffect(() => {
    if (!blob || !pdf || cached) return;
    let active = true;
    let render: RenderTask | undefined;
    const timeout = window.setTimeout(() => {
      void (async () => {
        const page = await pdf.getPage(index + 1);
        if (!active) return;
        const original = page.getViewport({ scale: 1 });
        const scale = Math.min(1.5, 200 / Math.max(original.width, original.height, 1));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.ceil(viewport.width));
        canvas.height = Math.max(1, Math.ceil(viewport.height));
        render = page.render({ canvas, viewport });
        try {
          await render.promise;
          if (!active) return;
          const url = canvas.toDataURL("image/jpeg", 0.8);
          let images = thumbnails.get(blob);
          if (!images) {
            images = new Map();
            thumbnails.set(blob, images);
          }
          if (images.size >= 100) images.delete(images.keys().next().value!);
          images.set(index, url);
          setResult({ blob, index, url });
        } finally {
          page.cleanup();
        }
      })().catch(() => {
        if (active) setResult({ blob, index, failed: true });
      });
    }, 90);
    return () => {
      active = false;
      clearTimeout(timeout);
      render?.cancel();
    };
  }, [blob, pdf, index, cached]);
  if (cached) return { url: cached, failed: false };
  return result?.blob === blob && result?.index === index ? result : {};
}
