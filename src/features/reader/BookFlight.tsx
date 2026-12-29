import { useLayoutEffect, useRef, useState } from "react";
import type { BookMeta } from "@/domain/book";
import { shelfBookElement, shelfCoverElement, transformBetween, type BookTransitionOrigin } from "@/app/bookTransition";
import { captureReturnFrame, type ReturnFrame } from "./readerBookSurface";

type Jacket = Pick<BookMeta, "cover" | "title" | "id">;
const EASE = "cubic-bezier(.32,.02,.19,1)";

function Cover({ book }: { book: Jacket }) {
  const [failedCover, setFailedCover] = useState<string>();
  return book.cover && failedCover !== book.cover
    ? <img src={book.cover} alt="" draggable={false} onError={() => setFailedCover(book.cover)} />
    : <strong>{book.title}</strong>;
}

export function OpeningBook({ book, origin, still, ready, onUnfold }: {
  book: Jacket; origin: BookTransitionOrigin | null; still: boolean; ready: boolean; onUnfold: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || still || !origin || !origin.width || !origin.height) return;
    const to = node.getBoundingClientRect();
    const animation = node.animate([
      { transform: transformBetween(to, origin), opacity: .75 },
      { transform: "none", opacity: 1 },
    ], { duration: 420, easing: EASE });
    return () => animation.cancel();
  }, [origin, still]);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!ready || !node || still) return;
    const root = node.closest<HTMLElement>(".book-journey");
    const page = root && captureReturnFrame(root, true);
    const start = node.getBoundingClientRect();
    // The pages may be ready before the first shelf-to-desk movement has finished.
    // Start the reveal exactly where the moving cover currently is.
    node.getAnimations().forEach(animation => animation.cancel());
    const base = node.getBoundingClientRect();
    const motion = node.animate([
      { transform: transformBetween(base, start), opacity: 1 },
      { transform: page ? transformBetween(base, page.rect) : "none", opacity: 0 },
    ], { duration: 340, easing: "cubic-bezier(.28,.1,.28,1)", fill: "both" });
    void motion.finished.then(onUnfold, () => {});
    return () => motion.cancel();
  }, [onUnfold, ready, still]);

  return <div className="journey-volume" ref={ref} aria-hidden="true">
    <div className="journey-pages" />
    <i className="journey-marker" />
    {[0, 1, 2].map((i) => <i key={i} className={`journey-leaf leaf-${i}`} />)}
    <div className="journey-jacket"><Cover book={book} /></div>
  </div>;
}

// Some engine styles are inherited from the active reader. Carry its paper variables
// with the two snapshots, including the actual image URLs for PDF/comic pages.
function copyPaper(source: HTMLElement | undefined, host: HTMLElement | null) {
  if (!source || !host) return;
  const image = source.matches('[class*="pageImage--"]') && source.querySelector("img");
  if (image) {
    host.replaceChildren(image.cloneNode(false));
    return;
  }
  const style = getComputedStyle(source);
  const paperStyle = document.createElement("div").style;
  for (const name of style) {
    if (/^--(book|reader|reading|page)-/.test(name)) paperStyle.setProperty(name, style.getPropertyValue(name));
  }
  host.style.cssText = paperStyle.cssText;
  const copy = source.cloneNode(true) as HTMLElement;
  if (source.querySelector(":scope > [data-book-matter]")) {
    // The clone leaves the engine's left/right sheet wrapper.
    copy.style.padding = style.padding;
    copy.style.background = style.background;
  }
  for (const node of copy.querySelectorAll("[id]")) node.removeAttribute("id");
  host.replaceChildren(copy);
}

export function ReturningBook({ book, frame, origin, onLand }: {
  book: Jacket; frame: ReturnFrame; origin: BookTransitionOrigin | null; onLand: () => void;
}) {
  const body = useRef<HTMLDivElement>(null);
  const lid = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const node = body.current;
    const cover = lid.current;
    if (!node || !cover) return;
    const card = shelfBookElement(book.id);
    card?.setAttribute("data-book-returning", "");
    copyPaper(frame.leftPage, left.current);
    copyPaper(frame.rightPage, right.current);
    const slot = shelfCoverElement(card);
    const box = slot?.getBoundingClientRect();
    if (box && (box.bottom <= 0 || box.top >= innerHeight || box.right <= 0 || box.left >= innerWidth)) {
      slot?.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    }
    const flightPath = () => {
      const live = shelfCoverElement(shelfBookElement(book.id))?.getBoundingClientRect();
      const to = live?.width && live.height ? live : origin;
      return [
        { transform: "none", opacity: 1 },
        { transform: `translate(${frame.rect.width * .08}px, ${frame.rect.height * .08 - 12}px) scale(.84)`, offset: .26, opacity: 1 },
        { transform: to?.width && to.height ? transformBetween(frame.rect, to) : "scale(.88)", opacity: to ? 1 : 0 },
      ];
    };
    // The shelf reflows if the phone rotates while the book is already in the air.
    const retarget = () => {
      const flight = animation?.effect;
      if (node.dataset.flying && flight instanceof KeyframeEffect) flight.setKeyframes(flightPath());
    };
    let active = true;
    let animation: Animation | undefined;
    const finish = () => {
      if (!active) return;
      active = false;
      onLand();
    };
    // A hidden tab or a suspended compositor can defer Animation.finished indefinitely.
    // Navigation must finish even if the decorative flight cannot produce another frame.
    const deadline = window.setTimeout(finish, 1100);
    const run = async () => {
      if (!frame.alreadyClosed) {
        animation = cover.animate([
          { transform: `rotateY(${frame.leftPage ? -180 : -92}deg)` },
          { transform: "rotateY(0deg)" },
        ], { duration: 330, easing: "cubic-bezier(.55,.04,.33,1)", fill: "both" });
        await animation.finished;
      }
      if (!active) return;
      node.dataset.flying = "true";
      animation = node.animate(flightPath(), { duration: 440, easing: EASE, fill: "both" });
      window.addEventListener("resize", retarget);
      await animation.finished;
      finish();
    };
    void run().catch(finish);
    return () => {
      active = false;
      window.clearTimeout(deadline);
      window.removeEventListener("resize", retarget);
      animation?.cancel();
      card?.removeAttribute("data-book-returning");
    };
  }, [book.id, frame, origin, onLand]);

  return <div className="return-flight" aria-hidden="true" inert ref={body} style={{
    left: frame.rect.left, top: frame.rect.top, width: frame.rect.width, height: frame.rect.height,
  }}>
    <div className="return-paper reading-book" ref={right} />
    <div className="return-lid" ref={lid}>
      <div className="return-jacket"><Cover book={book} /></div>
      <div className="return-verso"><div className="return-paper reading-book" ref={left} /></div>
    </div>
  </div>;
}
