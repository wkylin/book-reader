import { useEffect, useState, type RefObject } from "react";
import { Bookmark } from "lucide-react";

export function ReaderRibbon({
  stageRef, active, onToggle,
}: {
  stageRef: RefObject<HTMLDivElement | null>;
  active: boolean;
  onToggle: () => void;
}) {
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let frame = 0;
    let viewport: HTMLElement | null = null;
    const measure = () => {
      frame = 0;
      const next = stage.querySelector<HTMLElement>('[data-interactive-book-viewport][data-book-open="true"]');
      if (next !== viewport) {
        if (viewport) resizeObserver.unobserve(viewport);
        viewport = next;
        if (viewport) resizeObserver.observe(viewport);
      }
      if (!viewport) {
        setPosition(null);
        return;
      }
      const bookRect = viewport.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      if (bookRect.width < 80 || bookRect.height < 80) {
        setPosition(null);
        return;
      }
      const left = Math.round(Math.min(stage.clientWidth - 42, bookRect.right - stageRect.left - 62));
      const top = Math.round(Math.max(0, bookRect.top - stageRect.top));
      setPosition((previous) => previous?.left === left && previous.top === top ? previous : { left, top });
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(stage);
    const observer = new MutationObserver(schedule);
    observer.observe(stage, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "class", "data-book-open"] });
    window.addEventListener("resize", schedule);
    stage.addEventListener("scroll", schedule, true);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("resize", schedule);
      stage.removeEventListener("scroll", schedule, true);
    };
  }, [stageRef]);

  if (!position) return null;
  return (
    <button type="button" className={`reader-page-ribbon${active ? " is-saved" : ""}`}
      style={{ left: position.left, top: position.top }}
      title={active ? "取下当前书签" : "在当前位置夹书签"} aria-label={active ? "取下当前书签" : "在当前位置夹书签"}
      aria-pressed={active} onClick={onToggle}>
      <Bookmark size={19} fill={active ? "currentColor" : "none"} aria-hidden="true" />
    </button>
  );
}
