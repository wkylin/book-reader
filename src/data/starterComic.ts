import type { BookMeta } from "../domain/book.ts";

// Original six-page comic, illustrated as one continuous contact sheet and
// split into individual WebP pages for offline reading.
const comicPages = [
  "./sample-books/cloud-post-01.webp",
  "./sample-books/cloud-post-02.webp",
  "./sample-books/cloud-post-03.webp",
  "./sample-books/cloud-post-04.webp",
  "./sample-books/cloud-post-05.webp",
  "./sample-books/cloud-post-06.webp",
];

export const STARTER_COMIC: BookMeta = {
  id: "starter-17",
  title: "云端邮局",
  format: "cbz",
  cover: comicPages[0],
  pages: comicPages.map((src) => ({ kind: "image", src })),
  faceCount: comicPages.length,
  toc: [
    { label: "封面", pageIndex: 0, location: { index: 0, offset: 0 }, depth: 0 },
    { label: "第一章 · 神秘的信", pageIndex: 0, location: { index: 1, offset: 0 }, depth: 0 },
    { label: "第二章 · 云间旅程", pageIndex: 1, location: { index: 2, offset: 0 }, depth: 0 },
    { label: "第三章 · 云端邮局", pageIndex: 2, location: { index: 4, offset: 0 }, depth: 0 },
    { label: "尾声 · 寄往山谷", pageIndex: 2, location: { index: 5, offset: 0 }, depth: 0 },
  ],
  progress: 0,
  bookmarks: [],
  sourceFile: "云端邮局.cbz",
};
