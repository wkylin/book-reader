import { createPortal } from "react-dom";
import { Bookmark } from "lucide-react";
import type { BookmarkPage } from "./useBookmarkPages";

export function ReaderRibbon({ page, paired, active, onToggle }: {
  page: BookmarkPage;
  paired: boolean;
  active: boolean;
  onToggle: () => void;
}) {
  const label = paired
    ? `${active ? "取下" : "夹上"}${page.side === "left" ? "左页" : "右页"}书签`
    : active ? "取下当前书签" : "在当前位置夹书签";
  return createPortal(
    <button type="button" className={`reader-page-ribbon${active ? " is-saved" : ""}`}
      data-side={page.side} data-book-ribbon="bookmark" title={label} aria-label={label} aria-pressed={active}
      onPointerMove={event => event.stopPropagation()} onClick={event => { event.stopPropagation(); onToggle(); }}>
      <Bookmark size={15} fill={active ? "currentColor" : "none"} aria-hidden="true" />
    </button>, page.host,
  );
}
