import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { InteractiveBook } from "@w.ui/wui-react/media";
import type { BookPage, BookReadingSettings, InteractiveBookHandle } from "@w.ui/wui-react/media";
import { NotebookPen } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import "@w.ui/wui-react/style.css";
import "@/features/reader/reader.css";
import "./bookMatter.css";
import "./bookEndpapers.css";
import { clampLocation, imagePageUrls, isImageBook, type BookMeta, type ReaderAnnotation, type ReaderPage, type ReadingLocation } from "@/domain/book";
import { READER_THEMES, type ReaderSettings } from "@/domain/reader";
import { DEFAULT_BOOK_ASPECT, fitReadingPage, pageAspectFromImage } from "@/features/reader/bookPageLayout";
import { fromBookPosition, highlightedText, splitReaderParagraphs, textAnnotations, toBookPosition } from "@/features/reader/readerContent";
import { useReaderStore } from "@/store/readerStore";

const READER_FONT_FAMILIES = {
  serif: '"Songti SC", "STSong", "Noto Serif CJK SC", SimSun, Georgia, serif',
  sans: '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif',
  kai: '"Kaiti SC", STKaiti, KaiTi, "Noto Serif CJK SC", Georgia, serif',
} as const;

export interface ReaderTextSelection {
  location: ReadingLocation;
  endOffset: number;
  quote: string;
}

type TextLayoutSettings = Pick<ReaderSettings, "fontFamily" | "fontSize" | "lineHeight" | "paragraphSpacing" | "alignment">;

interface BookRendererProps {
  book: BookMeta;
  location: ReadingLocation;
  settings: ReaderSettings;
  onLocationChange: (location: ReadingLocation, completed?: boolean) => void;
  onSettingsChange: (partial: Partial<ReaderSettings>) => void;
  onSettingsOpenChange?: (open: boolean) => void;
  onReady: () => void;
  jumpRequest?: { location: ReadingLocation; nonce: number } | null;
  keyboardEnabled: boolean;
  onTextSelection?: (selection: ReaderTextSelection) => void;
  onOpenNotes: (trigger: HTMLButtonElement) => void;
  bookRef?: React.RefObject<InteractiveBookHandle | null>;
  settingsExtra?: React.ReactNode;
}

function toBookReadingSettings(settings: ReaderSettings, hideToolbar: boolean): BookReadingSettings {
  return {
    font: settings.fontFamily === "serif" ? "song" : settings.fontFamily === "sans" ? "hei" : "kai",
    fontSize: settings.fontSize,
    lineHeight: settings.lineHeight,
    paragraphSpacing: settings.paragraphSpacing,
    padding: settings.pageMargin,
    align: settings.alignment,
    curvature: settings.curvature,
    gutterDepth: settings.gutterDepth,
    hideToolbar,
  };
}

function toReaderSettingsPatch(patch: BookReadingSettings): Partial<ReaderSettings> {
  const result: Partial<ReaderSettings> = {};
  if (patch.font !== undefined) result.fontFamily = patch.font === "song" ? "serif" : patch.font === "hei" ? "sans" : "kai";
  if (patch.fontSize !== undefined) result.fontSize = patch.fontSize;
  if (patch.lineHeight !== undefined) result.lineHeight = patch.lineHeight;
  if (patch.paragraphSpacing !== undefined) result.paragraphSpacing = patch.paragraphSpacing;
  if (patch.padding !== undefined) result.pageMargin = patch.padding;
  if (patch.align !== undefined) result.alignment = patch.align;
  if (patch.curvature !== undefined) result.curvature = patch.curvature;
  if (patch.gutterDepth !== undefined) result.gutterDepth = patch.gutterDepth;
  if (patch.hideToolbar !== undefined) result.focusMode = patch.hideToolbar;
  return result;
}

function useObjectUrl(blob?: Blob) {
  const [resource, setResource] = useState<{ blob: Blob; url: string }>();
  useEffect(() => {
    if (!blob) return;
    const next = URL.createObjectURL(blob);
    // The URL is an external browser resource and must be created and revoked by the effect.
    // oxlint-disable-next-line react/set-state-in-effect
    setResource({ blob, url: next });
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return resource && resource.blob === blob ? resource.url : undefined;
}

function toPageContent(page: ReaderPage, index: number, settings: TextLayoutSettings, annotations: readonly ReaderAnnotation[]) {
  if (page.kind === "image") {
    return <div className="book-image-page"><img src={page.src} alt={page.alt ?? `第 ${index + 1} 页`} /></div>;
  }
  const marks = textAnnotations(page, index, annotations);
  const typography = {
    fontFamily: READER_FONT_FAMILIES[settings.fontFamily],
    fontSize: settings.fontSize,
    lineHeight: settings.lineHeight,
    textAlign: settings.alignment,
    "--reader-paragraph-spacing": `${settings.paragraphSpacing}px`,
  } as React.CSSProperties;
  // Keep the native DOM tree and its text intact. InteractiveBook measures and
  // slices these elements across physical pages, retaining source offsets.
  return (
    <div className="book-text-page" style={typography}>
      {page.title && <h3>{page.title}</h3>}
      <div data-book-selectable="true" data-reader-source-index={index} className="book-text-body">
        {splitReaderParagraphs(page.text).map((paragraph) => (
          <p key={paragraph.start}>
            {highlightedText(paragraph.text, paragraph.start, marks).map((run) => run.annotation || run.note ? (
              <mark key={run.start} data-reader-highlight={run.annotation?.color} data-reader-note={run.note?.color}>{run.text}</mark>
            ) : <React.Fragment key={run.start}>{run.text}</React.Fragment>)}
            {paragraph.separator && <span className="book-paragraph-break">{paragraph.separator}</span>}
          </p>
        ))}
      </div>
    </div>
  );
}

function toBookPages(pages: ReaderPage[], settings: TextLayoutSettings, annotations: readonly ReaderAnnotation[]): BookPage[] {
  if (pages.length === 0) return [{ pageNumber: 1, content: null }];
  const faces = pages.map((page, index) => toPageContent(page, index, settings, annotations));
  const result: BookPage[] = [];
  for (let index = 0; index < faces.length; index += 2) {
    result.push({ pageNumber: result.length + 1, content: faces[index], backContent: faces[index + 1] });
  }
  return result;
}

function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      setSize((previous) => previous.width === el.clientWidth && previous.height === el.clientHeight
        ? previous : { width: el.clientWidth, height: el.clientHeight });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, size };
}

function usePageAspect(cover: string | null) {
  const [loaded, setLoaded] = useState<{ cover: string; aspect: number } | null>(null);
  useEffect(() => {
    if (!cover) return;
    const image = new Image();
    image.onload = () => setLoaded({ cover, aspect: pageAspectFromImage(image.naturalWidth, image.naturalHeight) });
    image.onerror = () => setLoaded({ cover, aspect: DEFAULT_BOOK_ASPECT });
    image.src = cover;
    return () => { image.onload = null; image.onerror = null; };
  }, [cover]);
  if (!cover) return DEFAULT_BOOK_ASPECT;
  if (loaded?.cover === cover) return loaded.aspect;
  // Keep the book mounted while the upgraded PDF cover decodes.
  return loaded?.aspect ?? null;
}

/** Older PDF imports get a sharper 3D cover when the reader opens them. */
function useReaderCover(book: BookMeta) {
  const [upgraded, setUpgraded] = useState<{ source: string; value: string } | null>(null);
  const updateBookCover = useReaderStore((state) => state.updateBookCover);
  useEffect(() => {
    if (book.format !== "pdf" || !book.pdfBlob) return;
    const pdfBlob = book.pdfBlob;
    let cancelled = false;
    const image = new Image();
    image.onload = async () => {
      if (cancelled || image.naturalWidth >= 800) return;
      try {
        const { renderPdfCover } = await import("@/parsers/pdf");
        if (cancelled) return;
        const next = await renderPdfCover(pdfBlob);
        if (!cancelled) {
          setUpgraded({ source: book.cover, value: next });
          updateBookCover(book.id, next);
        }
      } catch (error) {
        console.warn("Failed to prepare a sharper PDF cover", error);
      }
    };
    image.src = book.cover;
    return () => {
      cancelled = true;
      image.onload = null;
    };
  }, [book.cover, book.format, book.id, book.pdfBlob, updateBookCover]);
  return upgraded?.source === book.cover ? upgraded.value : book.cover;
}

function locationForSelectionEnd(book: BookMeta, node: Node, offset: number, container: HTMLElement): ReadingLocation | null {
  const element = node instanceof Element ? node : node.parentElement;
  const textBody = element?.closest<HTMLElement>("[data-book-selectable]");
  if (!textBody || !container.contains(textBody)) return null;
  const face = textBody.closest<HTMLElement>("[data-book-source-face]");
  const index = Number(textBody.dataset.readerSourceIndex);
  if (!face || !Number.isInteger(index) || book.pages[index]?.kind !== "text") return null;
  const start = fromBookPosition(book, { index, offset: Number(face.dataset.bookSourceOffset ?? 0) });
  const range = document.createRange();
  range.selectNodeContents(textBody);
  range.setEnd(node, offset);
  return clampLocation(book, { index, offset: start.offset + range.toString().length });
}

function useTextSelection(book: BookMeta, ref: React.RefObject<HTMLDivElement | null>, onTextSelection?: (selection: ReaderTextSelection) => void) {
  const lastSelection = useRef("");
  useEffect(() => {
    if (!onTextSelection) return;
    const container = ref.current;
    if (!container) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const readSelection = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        lastSelection.current = "";
        return;
      }
      const range = selection.getRangeAt(0);
      const start = locationForSelectionEnd(book, range.startContainer, range.startOffset, container);
      const end = locationForSelectionEnd(book, range.endContainer, range.endOffset, container);
      if (!start || !end || start.index !== end.index || end.offset <= start.offset) return;
      const page = book.pages[start.index];
      if (page?.kind !== "text") return;
      const quote = page.text.slice(start.offset, end.offset);
      if (!quote.trim()) return;
      const key = `${start.index}:${start.offset}:${end.offset}`;
      if (lastSelection.current === key) return;
      lastSelection.current = key;
      onTextSelection({ location: start, endOffset: end.offset, quote });
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(readSelection, 160);
    };
    document.addEventListener("selectionchange", schedule);
    container.addEventListener("pointerup", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("selectionchange", schedule);
      container.removeEventListener("pointerup", schedule);
    };
  }, [book, ref, onTextSelection]);
}

export const BookRenderer: React.FC<BookRendererProps> = ({
  book, location, settings, onLocationChange, onSettingsChange, onSettingsOpenChange, onReady, jumpRequest = null,
  keyboardEnabled, onTextSelection, onOpenNotes, bookRef: interactiveBookRef, settingsExtra,
}) => {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const disabledTurnButton = useRef<HTMLButtonElement | null>(null);
  const localBookRef = useRef<InteractiveBookHandle>(null);
  const bookRef = interactiveBookRef ?? localBookRef;
  const appliedJump = useRef(0);
  const [interactiveReady, setInteractiveReady] = useState(false);
  const pdfUrl = useObjectUrl(book.pdfBlob);
  const imageBook = isImageBook(book);
  const fixedMedia = book.format === "pdf" || imageBook;
  const firstImage = book.pages[0]?.kind === "image" ? book.pages[0].src : null;
  const pageAspect = usePageAspect(book.format === "pdf" ? book.cover : imageBook ? firstImage : null);
  const readerCover = useReaderCover(book);
  const pageImages = useMemo(() => imageBook ? imagePageUrls(book.pages) : undefined, [imageBook, book.pages]);
  const { fontFamily, fontSize, lineHeight, paragraphSpacing, alignment } = settings;
  // Only annotations printed on the paper can change pagination. Clipping a
  // bookmark should preserve the mounted sheets and the focused ribbon button.
  const selectPrinted = useShallow((annotations: BookMeta["annotations"]) =>
    annotations?.filter(item => item.kind === "highlight" || item.kind === "note") ?? []);
  const printed = selectPrinted(book.annotations);
  const bookPages = useMemo(() => toBookPages(book.pages, {
    fontFamily, fontSize, lineHeight, paragraphSpacing, alignment,
  }, printed), [book.pages, printed, fontFamily, fontSize, lineHeight, paragraphSpacing, alignment]);
  const theme = READER_THEMES[settings.theme];
  const insideMargin = settings.pageMargin;
  const publication = useMemo(() => ({
    details: [{ label: "文件格式", value: book.format.toUpperCase() }],
  }), [book.format]);
  const endnote = useMemo(() => {
    const notes = printed.filter(({ kind }) => kind === "note");
    const latest = notes.reduce<ReaderAnnotation | undefined>((last, note) =>
      !last || (note.updatedAt ?? note.createdAt ?? 0) >= (last.updatedAt ?? last.createdAt ?? 0) ? note : last, undefined);
    const excerpt = latest?.note || latest?.title || latest?.quote;
    return <div className="reader-endnote">
      {excerpt && <blockquote className="reader-endnote-excerpt">{excerpt}</blockquote>}
      <button type="button" className="reader-endnote-open" onClick={(event) => onOpenNotes(event.currentTarget)}>
        <NotebookPen size={15} aria-hidden="true" />
        {notes.length ? `查看笔记（${notes.length}）` : "写下第一则笔记"}
      </button>
    </div>;
  }, [printed, onOpenNotes]);
  const mode = settings.mode === "auto" ? size.width >= 760 ? "double" : "single" : settings.mode;
  const spread = mode === "double" ? 2 : 1;
  const zoom = fixedMedia ? settings.zoom : 1;
  const pageSize = pageAspect === null ? null : fitReadingPage(size.width, size.height, pageAspect, spread,
    fixedMedia ? settings.mediaFit : "page", zoom);
  const narrowPage = fixedMedia && pageSize && pageSize.width < 350 ? pageSize.width : 0;
  const design = useMemo(() => ({
    frontCover: { image: readerCover, title: "" },
    spine: { title: book.title, jointArtwork: "cover" as const },
    backMatter: {
      content: <><p>感谢读到这里。</p><p>在卷末的「读书札记」写下你的感想。</p></>,
    },
    bindingPages: {
      backEndpaper: { pattern: "plain" as const, content: endnote },
      backInsideCover: { pattern: "plain" as const, footer: null },
    },
    paper: {
      color: theme.paper,
      background: theme.paper,
      textColor: theme.paperText,
      mutedColor: theme.paperText,
      ruleColor: `${theme.paperText}35`,
      fontFamily: READER_FONT_FAMILIES[fontFamily],
      // Full-bleed artwork uses its own page surface. The surrounding printed
      // matter still needs the engine's mirrored margins, including in its layout probe.
      padding: fixedMedia ? undefined : insideMargin,
      sidePadding: narrowPage ? { outer: Math.round(narrowPage * .08), gutter: Math.round(narrowPage * .1) } : undefined,
      curvature: settings.curvature,
      gutterDepth: settings.gutterDepth,
      mediaLayout: fixedMedia ? "full" as const : "inset" as const,
      mediaFit: "contain" as const,
    },
  }), [readerCover, book.title, theme, fontFamily, fixedMedia, insideMargin, narrowPage, settings.curvature, settings.gutterDepth, endnote]);
  const widePage = pageSize ? pageSize.width * spread + (spread === 2 ? 80 : 40) > size.width + 2 : false;
  const panning = fixedMedia && (zoom > 1 || widePage);
  const position = toBookPosition(book, location);
  const readingSettings = toBookReadingSettings(settings, settings.focusMode && !panning);
  const handlePosition = useCallback((next: ReadingLocation, completed?: boolean) => {
    onLocationChange(clampLocation(book, fromBookPosition(book, next)), completed);
  }, [book, onLocationChange]);

  useTextSelection(book, ref, onTextSelection);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      observer.disconnect();
      container.removeEventListener("load", check, true);
      setInteractiveReady(true);
      onReady();
    };
    const check = () => {
      const reader = container.querySelector<HTMLElement>(".reading-book");
      if (!reader) return;
      if (reader.querySelector('[class*="emptyState--"] strong')) return finish();
      if (reader.dataset.bookPaginationReady !== "true" || reader.dataset.bookView !== "pages" ||
          reader.hasAttribute("data-book-loading") || !reader.querySelector('[data-interactive-book-viewport][data-book-open="true"]')) return;
      if (fixedMedia) {
        const images = reader.querySelectorAll<HTMLImageElement>('[class*="pageImage--"] img');
        if (![...images].some((image) => image.complete && image.naturalWidth > 0)) return;
      }
      finish();
    };
    const observer = new MutationObserver(check);
    observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-book-pagination-ready", "data-book-view", "data-book-loading", "data-book-open", "src"] });
    container.addEventListener("load", check, true);
    check();
    return () => {
      observer.disconnect();
      container.removeEventListener("load", check, true);
    };
  }, [fixedMedia, onReady, ref]);

  useEffect(() => {
    if (!jumpRequest || !interactiveReady || appliedJump.current === jumpRequest.nonce) return;
    const container = ref.current;
    if (!container) return;
    let frame = 0;
    const applyJump = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (appliedJump.current === jumpRequest.nonce) return;
        const reader = container.querySelector<HTMLElement>(".reading-book");
        if (reader?.dataset.bookPaginationReady !== "true" || reader.hasAttribute("data-book-loading")) return;
        const handled = bookRef.current?.flipToSource(toBookPosition(book, jumpRequest.location));
        if (handled) {
          appliedJump.current = jumpRequest.nonce;
          observer.disconnect();
        }
      });
    };
    const observer = new MutationObserver(applyJump);
    observer.observe(container, { childList: true, subtree: true, attributes: true,
      attributeFilter: ["data-book-pagination-ready", "data-book-loading", "aria-busy", "data-book-view"] });
    applyJump();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [jumpRequest, interactiveReady, book, bookRef, ref]);

  return (
    <div ref={ref} className="reader-book-viewport" data-book-pan={panning ? "true" : undefined}
      onBlurCapture={(event) => {
        // The native page buttons temporarily disable themselves during a turn.
        if (!event.relatedTarget && event.target instanceof HTMLButtonElement && event.target.disabled) {
          disabledTurnButton.current = event.target;
        }
      }}>
      {book.pdfBlob && !pdfUrl ? (
        <span className="sr-only" role="status">正在载入书籍</span>
      ) : pageSize ? (
        <div className="reader-book-scroll-content" style={{
          "--reader-page-height": `${pageSize.height}px`,
          "--reader-text-margin": `${insideMargin}px`,
          minWidth: pageSize.width * spread + (spread === 2 ? 80 : 40),
        } as React.CSSProperties}>
          <InteractiveBook
            ref={bookRef}
            className="reading-book"
            pages={bookPages}
            pdfUrl={pdfUrl}
            pageImages={pdfUrl ? undefined : pageImages}
            readingLocation={position}
            onReadingLocationChange={handlePosition}
            onFlipEnd={() => {
              const button = disabledTurnButton.current;
              disabledTurnButton.current = null;
              if (!button) return;
              requestAnimationFrame(() => {
                if (!ref.current || ref.current.closest("[inert]") || !document.hasFocus() ||
                    document.activeElement !== document.body) return;
                const target = button.isConnected && !button.disabled ? button
                  : ref.current.querySelector<HTMLElement>("[data-interactive-book]");
                target?.focus({ preventScroll: true });
              });
            }}
            reducedMotion={settings.reducedMotion}
            bookTitle={book.title}
            publication={publication}
            design={design}
            defaultOpen
            mode={mode}
            readingSettings={readingSettings}
            onReadingSettingsChange={(patch) => onSettingsChange(toReaderSettingsPatch(patch))}
            onPageTurnStyleChange={(turnStyle) => onSettingsChange({ turnStyle })}
            onSoundChange={(sound) => onSettingsChange({ sound })}
            onReadingSettingsOpenChange={onSettingsOpenChange}
            readingSettingsExtra={settingsExtra}
            openTilt={settings.tilt}
            onOpenTiltChange={(tilt) => onSettingsChange({ tilt })}
            pageTurnStyle={settings.turnStyle}
            enableSound={settings.sound}
            enableKeyboard={keyboardEnabled}
            loadingContent={<span className="reader-book-loading" role="status">正在整理书页…</span>}
            width={pageSize.width}
            height={pageSize.height}
          />
        </div>
      ) : null}
    </div>
  );
};
