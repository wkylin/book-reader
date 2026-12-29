import type { ReaderAnnotation } from "@/domain/book";

export function createAnnotation(
  draft: Omit<ReaderAnnotation, "id" | "createdAt" | "updatedAt">,
): ReaderAnnotation {
  const now = Date.now();
  return {
    ...draft,
    id: globalThis.crypto?.randomUUID?.() ?? `annotation-${now}-${Math.random().toString(36).slice(2)}`,
    createdAt: now,
    updatedAt: now,
  };
}
