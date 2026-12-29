import { useEffect, useMemo, useState } from "react";
import type { BookMeta } from "../../domain/book.ts";
import { clamp, hashString } from "./shelfGeometry.ts";

export type Rgb = readonly [number, number, number];

export interface CoverPalette {
  base: string;
  highlight: string;
  shadow: string;
  accent: string;
  ink: string;
}

export const LIGHT_INK: Rgb = [247, 241, 227];
export const DARK_INK: Rgb = [17, 15, 11];

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return [0, 0, lightness];

  const delta = max - min;
  const saturation = lightness > 0.5
    ? delta / (2 - max - min)
    : delta / (max + min);
  let hue: number;
  if (max === red) hue = (green - blue) / delta + (green < blue ? 6 : 0);
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;
  return [hue * 60, saturation, lightness];
}

export function hslToRgb(h: number, s: number, l: number): Rgb {
  const hue = ((h % 360) + 360) % 360 / 60;
  const saturation = clamp(s, 0, 1);
  const lightness = clamp(l, 0, 1);
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const secondary = chroma * (1 - Math.abs((hue % 2) - 1));
  const offset = lightness - chroma / 2;
  let red = 0;
  let green = 0;
  let blue = 0;
  if (hue < 1) [red, green, blue] = [chroma, secondary, 0];
  else if (hue < 2) [red, green, blue] = [secondary, chroma, 0];
  else if (hue < 3) [red, green, blue] = [0, chroma, secondary];
  else if (hue < 4) [red, green, blue] = [0, secondary, chroma];
  else if (hue < 5) [red, green, blue] = [secondary, 0, chroma];
  else [red, green, blue] = [chroma, 0, secondary];
  return [
    Math.round((red + offset) * 255),
    Math.round((green + offset) * 255),
    Math.round((blue + offset) * 255),
  ];
}

export function toHex(color: Rgb): string {
  return `#${color.map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, "0")).join("")}`;
}

export function relativeLuminance(color: Rgb): number {
  const [red, green, blue] = color.map((channel) => {
    const value = clamp(channel, 0, 255) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(first: Rgb, second: Rgb): number {
  const lighter = Math.max(relativeLuminance(first), relativeLuminance(second));
  const darker = Math.min(relativeLuminance(first), relativeLuminance(second));
  return (lighter + 0.05) / (darker + 0.05);
}

export function readableInk(background: Rgb): Rgb {
  return contrastRatio(background, LIGHT_INK) >= contrastRatio(background, DARK_INK) ? LIGHT_INK : DARK_INK;
}

/** Build a shelf-friendly palette around one dominant cover color. */
export function buildCoverPalette(sample: Rgb): CoverPalette {
  const [rawHue, rawSaturation, rawLightness] = rgbToHsl(sample[0], sample[1], sample[2]);
  const hue = rawHue;
  const saturation = Math.min(rawSaturation, 0.8);
  let base = hslToRgb(hue, saturation, clamp(rawLightness, 0.14, 0.85));
  let ink = readableInk(base);
  // Mid-tone hues can sit below AA contrast with both light and dark text.
  // Nudge those few covers slightly lighter or darker until the spine reads cleanly.
  if (contrastRatio(base, ink) < 4.5) {
    let best = { color: base, ink, ratio: contrastRatio(base, ink) };
    for (const delta of [-0.08, 0.08, -0.16, 0.16]) {
      const candidate = hslToRgb(hue, saturation, clamp(rawLightness + delta, 0.06, 0.94));
      const candidateInk = readableInk(candidate);
      const ratio = contrastRatio(candidate, candidateInk);
      if (ratio > best.ratio) best = { color: candidate, ink: candidateInk, ratio };
    }
    base = best.color;
    ink = best.ink;
  }
  const lightness = rgbToHsl(base[0], base[1], base[2])[2];
  const inkIsLight = ink === LIGHT_INK;
  // Let the binding gradient move away from the ink color, never toward it.
  const highlightSaturation = Math.min(saturation, 0.82);
  let highlightStep = inkIsLight ? 0.035 : 0.08;
  let shadowStep = inkIsLight ? 0.16 : 0.035;
  while (
    highlightStep > 0 &&
    contrastRatio(hslToRgb(hue, highlightSaturation, clamp(lightness + highlightStep, 0, 0.93)), ink) < 4.5
  ) {
    highlightStep -= 0.005;
  }
  while (
    shadowStep > 0 &&
    contrastRatio(hslToRgb(hue, saturation, clamp(lightness - shadowStep, 0.05, 0.9)), ink) < 4.5
  ) {
    shadowStep -= 0.005;
  }
  const highlight = hslToRgb(hue, highlightSaturation, clamp(lightness + highlightStep, 0, 0.93));
  const shadow = hslToRgb(hue, saturation, clamp(lightness - shadowStep, 0.05, 0.9));
  const neutral = rawSaturation < 0.12;
  const accent = neutral
    ? hslToRgb(40, 0.34, lightness > 0.55 ? 0.4 : 0.72)
    : hslToRgb(hue + 38, clamp(saturation * 0.9, 0.25, 0.6), lightness > 0.5 ? 0.32 : 0.78);
  return {
    base: toHex(base),
    highlight: toHex(highlight),
    shadow: toHex(shadow),
    accent: toHex(accent),
    ink: toHex(ink),
  };
}

export function paletteFromSeed(seed: string): CoverPalette {
  const hash = hashString(seed);
  const hue = hash % 360;
  const saturation = 0.28 + ((hash >>> 8) % 22) / 100;
  const lightness = 0.3 + ((hash >>> 16) % 2) / 100 + ((hash >>> 18) % 14) / 100;
  return buildCoverPalette(hslToRgb(hue, saturation, lightness));
}

/** Pick the most common quantized color from an RGBA bitmap. */
export function dominantCoverColor(pixels: Uint8ClampedArray): Rgb | null {
  const buckets = new Map<number, { weight: number; red: number; green: number; blue: number }>();
  for (let index = 0; index + 3 < pixels.length; index += 4) {
    if (pixels[index + 3] < 128) continue;
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const key = ((red >> 4) << 8) | ((green >> 4) << 4) | (blue >> 4);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.weight += 1;
      bucket.red += red;
      bucket.green += green;
      bucket.blue += blue;
    } else {
      buckets.set(key, { weight: 1, red, green, blue });
    }
  }
  let best: { weight: number; red: number; green: number; blue: number } | null = null;
  for (const bucket of buckets.values()) {
    if (!best || bucket.weight > best.weight) best = bucket;
  }
  if (!best) return null;
  return [best.red / best.weight, best.green / best.weight, best.blue / best.weight];
}

const paletteCache = new Map<string, CoverPalette>();
const paletteRequests = new Map<string, Promise<CoverPalette | null>>();

function paletteKey(book: Pick<BookMeta, "id" | "title" | "cover">): string {
  return `${book.id}:${book.title}:${book.cover.length}:${hashString(book.cover)}`;
}

function readCoverColor(source: string): Promise<CoverPalette | null> {
  if (!source || typeof document === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 32;
        canvas.height = 32;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) {
          resolve(null);
          return;
        }
        context.drawImage(image, 0, 0, 32, 32);
        const pixels = context.getImageData(0, 0, 32, 32).data;
        const dominant = dominantCoverColor(pixels);
        resolve(dominant ? buildCoverPalette(dominant) : null);
      } catch {
        resolve(null);
      }
    };
    image.onerror = () => resolve(null);
    image.src = source;
  });
}

function requestPalette(key: string, source: string): Promise<CoverPalette | null> {
  const cached = paletteRequests.get(key);
  if (cached) return cached;
  const request = readCoverColor(source).then((palette) => {
    if (palette) paletteCache.set(key, palette);
    paletteRequests.delete(key);
    return palette;
  });
  paletteRequests.set(key, request);
  return request;
}

export function useCoverPalette(book: Pick<BookMeta, "id" | "title" | "cover">): CoverPalette {
  const { id, title, cover } = book;
  const key = useMemo(() => paletteKey({ id, title, cover }), [id, title, cover]);
  const seedPalette = useMemo(() => paletteFromSeed(`${id}:${title}`), [id, title]);
  const [resolved, setResolved] = useState<{ key: string; palette: CoverPalette } | null>(null);

  useEffect(() => {
    if (paletteCache.has(key)) return;
    let cancelled = false;
    void requestPalette(key, cover).then((palette) => {
      if (!cancelled && palette) setResolved({ key, palette });
    });
    return () => { cancelled = true; };
  }, [cover, key]);

  const cached = paletteCache.get(key);
  if (cached) return cached;
  if (resolved?.key === key) return resolved.palette;
  return seedPalette;
}
