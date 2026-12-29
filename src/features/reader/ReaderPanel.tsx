import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Pin, PinOff, X } from "lucide-react";

export type ReaderPanelKind = "toc" | "bookmarks" | "settings";

const titles: Record<ReaderPanelKind, string> = {
  toc: "目录与导航",
  bookmarks: "书签与笔记",
  settings: "阅读设置",
};

interface ReaderPanelProps {
  kind: ReaderPanelKind;
  bookTitle: string;
  mobile: boolean;
  wide: boolean;
  pinned: boolean;
  reducedMotion: boolean;
  onClose: () => void;
  onTogglePin: () => void;
  children: ReactNode;
}

export function ReaderPanel({
  kind, bookTitle, mobile, wide, pinned, reducedMotion, onClose, onTogglePin, children,
}: ReaderPanelProps) {
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{ pointerId: number; startY: number } | null>(null);
  const direction = mobile ? { y: "100%" } : { x: kind === "toc" ? "-100%" : "100%" };

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // An expanded combobox handles the first Escape inside the panel.
        if (event.target instanceof Element && event.target.closest('[role="combobox"][aria-expanded="true"]')) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab" || pinned) return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = [...panel.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [kind, pinned, onClose]);

  const beginDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!mobile || !event.isPrimary || event.button !== 0) return;
    dragRef.current = { pointerId: event.pointerId, startY: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    panelRef.current?.classList.add("is-sheet-dragging");
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    panelRef.current?.style.setProperty("--reader-panel-drag", `${Math.max(0, event.clientY - drag.startY)}px`);
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    panelRef.current?.classList.remove("is-sheet-dragging");
    panelRef.current?.style.removeProperty("--reader-panel-drag");
    if (event.type === "pointerup" && event.clientY - drag.startY > 65) onClose();
  };

  return (
    <div className={`reader-panel-layer reader-panel-layer--${kind}${pinned ? " is-pinned" : ""}`}>
      {!pinned && (
        <motion.div className="reader-panel-backdrop" aria-hidden="true"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : .18 }} onClick={onClose} />
      )}
      <motion.aside ref={panelRef} id="reader-panel" className={`reader-panel reader-panel--${kind}`}
        role={pinned ? "complementary" : "dialog"} aria-modal={pinned ? undefined : true}
        aria-labelledby="reader-panel-title"
        initial={reducedMotion ? false : direction} animate={{ x: 0, y: 0 }} exit={direction}
        transition={{ duration: reducedMotion ? 0 : .25, ease: [0.22, 1, 0.36, 1] }}>
        {mobile && <div className="reader-panel-handle" aria-hidden="true"
          onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={finishDrag}
          onPointerCancel={finishDrag} onLostPointerCapture={finishDrag}><span /></div>}
        <header className="reader-panel-header">
          <div className="reader-panel-heading">
            <h2 id="reader-panel-title">{titles[kind]}</h2>
            <p>{bookTitle}</p>
          </div>
          <div className="reader-panel-header-actions">
            {kind === "toc" && wide && (
              <button type="button" className="reader-icon-button" aria-label={pinned ? "取消固定目录" : "固定目录"}
                aria-pressed={pinned} title={pinned ? "取消固定目录" : "固定目录"} onClick={onTogglePin}>
                {pinned ? <Pin size={18} /> : <PinOff size={18} />}
              </button>
            )}
            <button ref={closeRef} type="button" className="reader-icon-button" aria-label="关闭面板" title="关闭面板" onClick={onClose}>
              <X size={21} aria-hidden="true" />
            </button>
          </div>
        </header>
        <div key={kind} className="reader-panel-content">{children}</div>
      </motion.aside>
    </div>
  );
}
