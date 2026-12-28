import type { ReaderPage } from "../domain/book";

const PAGE_CHARS = 900;

export function paginateText(text: string, title?: string): ReaderPage[] {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ").trim();
  if (!normalized) {
    return [{ kind: "text", title, text: "" }];
  }

  const pages: ReaderPage[] = [];
  let rest = normalized;
  while (rest.length > 0) {
    if (rest.length <= PAGE_CHARS) {
      pages.push({
        kind: "text",
        title: pages.length === 0 ? title : undefined,
        text: rest,
      });
      break;
    }

    let cut = rest.lastIndexOf("\n", PAGE_CHARS);
    if (cut < PAGE_CHARS * 0.45) cut = rest.lastIndexOf(" ", PAGE_CHARS);
    if (cut < PAGE_CHARS * 0.45) cut = PAGE_CHARS;
    pages.push({
      kind: "text",
      title: pages.length === 0 ? title : undefined,
      text: rest.slice(0, cut).trim(),
    });
    rest = rest.slice(cut).trim();
  }
  return pages;
}

export function makeCover(title: string, subtitle?: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 400;
  canvas.height = 550;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#3c3020";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#c4a574";
  ctx.fillRect(24, 24, 8, canvas.height - 48);
  ctx.fillStyle = "#f3e6c8";
  ctx.font = "28px Georgia, serif";
  wrapText(ctx, title || "Untitled Book", 56, 180, 300, 36);
  if (subtitle) {
    ctx.fillStyle = "#d6c4a1";
    ctx.font = "18px Georgia, serif";
    ctx.fillText(subtitle, 56, 420);
  }
  return canvas.toDataURL("image/jpeg", 0.86);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(/\s+/);
  let line = "";
  let top = y;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line, x, top);
      line = word;
      top += lineHeight;
    } else {
      line = next;
    }
  }
  if (line) ctx.fillText(line, x, top);
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file data"));
    reader.readAsDataURL(blob);
  });
}

export async function urlToDataUrl(url: string): Promise<string> {
  if (url.startsWith("data:")) return url;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to load book image");
  return blobToDataUrl(await response.blob());
}

export function titleFromFilename(name: string): string {
  return name.replace(/\.[^.]+$/, "") || "Untitled Book";
}
