import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowLeft } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { getEffectiveSettings, READER_THEMES } from "@/domain/reader";
import { useReaderStore } from "@/store/readerStore";
import { shelfBookElement, type BookTransitionOrigin } from "@/app/bookTransition";
import { captureReturnFrame } from "./readerBookSurface";
import { OpeningBook, ReturningBook } from "./BookFlight";
import type { ReadingView } from "./ReadingView";
import "./bookJourney.css";

const prepareText = { pdf: "正在准备 PDF 书页", cbz: "正在展开漫画画页", epub: "正在编排章节", fb2: "正在编排章节", txt: "正在为正文分页" };

export function BookJourney({ id, origin }: { id: string; origin: BookTransitionOrigin | null }) {
  const book = useReaderStore((s) => s.library.find((b) => b.id === id) ?? s.sampleLibrary.find((b) => b.id === id));
  const settings = useReaderStore((s) => s.settings);
  const loadError = useReaderStore((s) => s.bookLoadError);
  const closeBook = useReaderStore((s) => s.closeBook);
  const root = useRef<HTMLDivElement>(null);
  const [Reader, setReader] = useState<typeof ReadingView>();
  const [attempt, setAttempt] = useState(0);
  const [moduleError, setModuleError] = useState(false);
  const [slow, setSlow] = useState(false);
  const [ready, setReady] = useState(false);
  const [returnFrame, setReturnFrame] = useState<ReturnType<typeof captureReturnFrame>>(null);
  const [entered, setEntered] = useState(false);
  const backButton = useRef<HTMLButtonElement>(null);
  const systemReduced = useReducedMotion();
  const effective = book ? getEffectiveSettings(book, settings) : settings;
  const reduced = !!systemReduced || effective.reducedMotion;
  const theme = READER_THEMES[effective.theme];
  const releaseFocus = useCallback((selector: string) => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active.closest(selector)) active.blur();
  }, []);
  const onReady = useCallback(() => {
    // The opening overlay becomes aria-hidden/inert as soon as `ready` flips;
    // move focus out first so it is not hidden from assistive technology while
    // the back button still owns it. The effect below then focuses the reader.
    releaseFocus(".journey-opening");
    if (performance.getEntriesByName("qiyue:open-book", "mark").length) {
      performance.clearMeasures("qiyue:pages-ready");
      performance.measure("qiyue:pages-ready", "qiyue:open-book");
    }
    setReady(true);
  }, [releaseFocus]);
  const onUnfold = useCallback(() => setEntered(true), []);

  useEffect(() => {
    let live = true;
    void import("./ReadingView").then((module) => {
      if (live) setReader(() => module.ReadingView);
    }).catch(() => { if (live) setModuleError(true); });
    return () => { live = false; };
  }, [attempt]);

  useEffect(() => {
    if (ready || returnFrame) return;
    const timeout = window.setTimeout(() => setSlow(true), 12000);
    return () => window.clearTimeout(timeout);
  }, [ready, returnFrame, attempt]);

  // Hold the shelf's scroll position while its original slot is under the reader.
  useLayoutEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    backButton.current?.focus({ preventScroll: true });
    return () => { document.body.style.overflow = previous; };
  }, []);

  const land = useCallback(() => {
    closeBook();
    requestAnimationFrame(() => {
      if (useReaderStore.getState().view !== "shelf") return;
      const card = shelfBookElement(id);
      const target = card?.querySelector<HTMLElement>(card.classList.contains("is-preview") ? ".shelf-preview-read" : ".shelf-book-trigger");
      (target ?? document.querySelector<HTMLElement>(".library-import"))?.focus({ preventScroll: true });
    });
  }, [closeBook, id]);

  const goBack = useCallback(() => {
    if (returnFrame) return;
    // The reader is hidden with aria-hidden during the return flight, so hand
    // focus back to the page before hiding the control that requested it.
    releaseFocus(".journey-reader");
    const frame = !reduced && root.current && captureReturnFrame(root.current, ready);
    if (frame) setReturnFrame(frame);
    else land();
  }, [land, ready, reduced, releaseFocus, returnFrame]);

  useEffect(() => {
    if (!book) land();
    if (reduced && returnFrame) land();
  }, [book, land, returnFrame, reduced]);

  useEffect(() => {
    if (ready || returnFrame) return;
    const cancel = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); goBack(); }
    };
    window.addEventListener("keydown", cancel);
    return () => window.removeEventListener("keydown", cancel);
  }, [goBack, ready, returnFrame]);

  const retry = () => {
    setSlow(false);
    setModuleError(false);
    setAttempt((previous) => previous + 1);
    if (loadError) useReaderStore.getState().openBook(id, origin);
  };

  useEffect(() => {
    if (ready && !returnFrame) {
      const el = root.current?.querySelector<HTMLElement>(".reader-shelf-back, .reader-exit-focus");
      if (!document.activeElement || !root.current?.contains(document.activeElement) || document.activeElement === backButton.current) {
        el?.focus({ preventScroll: true });
      }
    }
  }, [ready, returnFrame]);

  if (!book) return null;
  const error = loadError || (moduleError ? "阅读组件未能载入。" : null);
  const status = error || (slow ? "仍在准备书页，请稍候" : prepareText[book.format]);
  const reading = Reader && !("contentInfo" in book);
  return <div ref={root} className="book-journey" data-phase={returnFrame ? "closing" : ready ? "reading" : "opening"}
    data-still={reduced || undefined} style={{
      "--journey-bg": theme.bg, "--journey-ink": theme.text, "--journey-muted": theme.muted,
      "--journey-accent": theme.accent, "--journey-paper": theme.paper,
    } as CSSProperties}>
    <div className="journey-reader" inert={!ready || !!returnFrame} aria-hidden={!ready || !!returnFrame}>
      {reading && <Reader key={attempt} book={book} onReady={onReady} onClose={goBack} active={ready && !returnFrame} />}
    </div>
    {!returnFrame && (!ready || (!entered && !reduced)) && <div className="journey-opening" data-ready={ready || undefined}
      aria-hidden={ready || undefined} inert={ready}>
      <button ref={backButton} className="journey-back" onClick={goBack} aria-label="返回书架"><ArrowLeft size={18} />书架</button>
      <div className="journey-desk">
        <OpeningBook book={book} origin={origin} still={reduced} ready={ready} onUnfold={onUnfold} />
        <div className="journey-caption">
          <strong>{book.title}</strong>
          <span role={error ? "alert" : "status"}>{status}</span>
          {(error || slow) && <button onClick={retry}>重新载入</button>}
        </div>
      </div>
    </div>}
    {returnFrame && <ReturningBook book={book} frame={returnFrame} origin={origin} onLand={land} />}
  </div>;
}
