import type { BookMeta } from "./book.ts";

export interface ReaderSettings {
  theme: "day" | "warm" | "sepia" | "dark";
  fontFamily: "serif" | "sans" | "kai";
  fontSize: number;
  lineHeight: number;
  paragraphSpacing: number;
  pageMargin: number;
  alignment: "left" | "justify";
  mode: "auto" | "single" | "double";
  turnStyle: "rotate" | "fold" | "slide";
  sound: boolean;
  tilt: number;
  curvature: number;
  gutterDepth: number;
  mediaFit: "page" | "width";
  zoom: number;
  focusMode: boolean;
  reducedMotion: boolean;
}

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  theme: "warm",
  fontFamily: "serif",
  fontSize: 16,
  lineHeight: 1.65,
  paragraphSpacing: 12,
  pageMargin: 24,
  alignment: "left",
  mode: "auto",
  turnStyle: "rotate",
  sound: false,
  tilt: 0,
  curvature: 0.55,
  gutterDepth: 0.7,
  mediaFit: "page",
  zoom: 1,
  focusMode: false,
  reducedMotion: false,
};

export const READER_THEMES = {
  day: {
    label: "窗边日读", description: "柔白纸张，明亮自然",
    bg: "#c9cec3", text: "#25392f", panel: "#f2f0e8", border: "#b8c1b5",
    muted: "#52645b", accent: "#37664e", paper: "#fffdf7", paperText: "#302e28",
  },
  warm: {
    label: "暖灯书房", description: "暖纸墨色，静谧书房",
    bg: "#242b27", text: "#e8e5d5", panel: "#303b32", border: "#566351",
    muted: "#bbc2ad", accent: "#d8be7f", paper: "#f6eeda", paperText: "#352d23",
  },
  sepia: {
    label: "旧纸时光", description: "复古纸色，温柔的墨迹",
    bg: "#c7b692", text: "#43351f", panel: "#eee2c7", border: "#b0a07c",
    muted: "#65563d", accent: "#6c5933", paper: "#f0e0bf", paperText: "#3d3022",
  },
  dark: {
    label: "深夜墨页", description: "深色纸张，低亮柔和",
    bg: "#171e27", text: "#e0e6ea", panel: "#242e39", border: "#475664",
    muted: "#acb9c7", accent: "#cbd6b5", paper: "#252e36", paperText: "#e0e6e6",
  },
} satisfies Record<ReaderSettings["theme"], {
  label: string;
  description: string;
  bg: string;
  text: string;
  panel: string;
  border: string;
  muted: string;
  accent: string;
  paper: string;
  paperText: string;
}>;

const choices = {
  theme: ["day", "warm", "sepia", "dark"],
  fontFamily: ["serif", "sans", "kai"],
  alignment: ["left", "justify"],
  mode: ["auto", "single", "double"],
  turnStyle: ["rotate", "fold", "slide"],
  mediaFit: ["page", "width"],
} as const;

const ranges = {
  fontSize: [12, 32],
  lineHeight: [1.2, 2.5],
  paragraphSpacing: [0, 32],
  pageMargin: [8, 60],
  tilt: [0, 36],
  curvature: [0, 1],
  gutterDepth: [0, 1],
  zoom: [1, 3],
} as const;

const booleans = ["sound", "focusMode", "reducedMotion"] as const;

/** Pick supported values from older, partial persisted preferences. */
export function normalizeSettingsPatch(value: unknown): Partial<ReaderSettings> {
  if (!value || typeof value !== "object") return {};
  const raw = value as Record<string, unknown>;
  const result: Record<string, unknown> = {};
  for (const [key, values] of Object.entries(choices)) {
    if ((values as readonly unknown[]).includes(raw[key])) result[key] = raw[key];
  }
  for (const [key, [min, max]] of Object.entries(ranges)) {
    const number = raw[key];
    if (typeof number === "number" && Number.isFinite(number)) result[key] = Math.min(max, Math.max(min, number));
  }
  for (const key of booleans) {
    if (typeof raw[key] === "boolean") result[key] = raw[key];
  }
  return result as Partial<ReaderSettings>;
}

export function getEffectiveSettings(book: Pick<BookMeta, "readingSettings">, global: ReaderSettings): ReaderSettings {
  return {
    ...DEFAULT_READER_SETTINGS,
    ...normalizeSettingsPatch(global),
    ...normalizeSettingsPatch(book.readingSettings),
  };
}
