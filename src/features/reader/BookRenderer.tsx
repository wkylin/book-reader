import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { InteractiveBook } from "@w.ui/wui-react/media";
import type { BookPage, InteractiveBookHandle } from "@w.ui/wui-react/media";
import "@/features/reader/reader.css";
import { clampLocation, imagePageUrls, isImageBook, type BookMeta, type ReaderAnnotation, type ReaderPage, type ReadingLocation } from "@/domain/book";
import { READER_THEMES, type ReaderSettings } from "@/domain/reader";
import { DEFAULT_BOOK_ASPECT, fitReadingPage, pageAspectFromImage } from "@/features/reader/bookPageLayout";
import { fromBookPosition, highlightedText, splitReaderParagraphs, textAnnotations, toBookPosition } from "@/features/reader/readerContent";
import { useReaderStore } from "@/store/readerStore";
import { renderPdfCover } from "@/parsers/pdf";

// The Vite reader adapter extends InteractiveBook with its exact source-face
// and pagination coordinates. The existing leaf-index API remains unchanged.
interface ReaderBookHandle extends InteractiveBookHandle {
  flipToSource: (position: ReadingLocation) => boolean;
}

type ReaderBookProps = Omit<React.ComponentProps<typeof InteractiveBook>, "ref"> & {
  ref: React.Ref<ReaderBookHandle>;
  qiyuePosition: ReadingLocation;
  qiyueOnPositionChange: (position: ReadingLocation, completed?: boolean) => void;
  qiyueReducedMotion: boolean;
  qiyueSourceCount: number;
};
const ReaderBook = InteractiveBook as React.ComponentType<ReaderBookProps>;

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
  onReady: () => void;
  jumpRequest?: { location: ReadingLocation; nonce: number } | null;
  keyboardEnabled: boolean;
  onTextSelection?: (selection: ReaderTextSelection) => void;
  onTiltChange?: (tilt: number) => void;
  onClose?: () => void;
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
    return <div className="book-image-page"><img src={page.src} alt={`第 ${index + 1} 页`} /></div>;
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
      <div data-reader-selectable="true" data-reader-source-index={index} className="book-text-body">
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
  const textBody = element?.closest<HTMLElement>("[data-reader-selectable]");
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
  book, location, settings, onLocationChange, onReady, jumpRequest = null,
  keyboardEnabled, onTextSelection, onTiltChange, onClose,
}) => {
  const { ref, size } = useElementSize<HTMLDivElement>();
  const bookRef = useRef<ReaderBookHandle>(null);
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
  const bookPages = useMemo(() => toBookPages(book.pages, {
    fontFamily, fontSize, lineHeight, paragraphSpacing, alignment,
  }, book.annotations ?? []), [book.pages, book.annotations, fontFamily, fontSize, lineHeight, paragraphSpacing, alignment]);
  const theme = READER_THEMES[settings.theme];
  const insideMargin = settings.pageMargin;
  const design = useMemo(() => ({
    frontCover: { image: readerCover, title: "" },
    spine: { title: book.title, jointArtwork: true },
    paper: {
      color: theme.paper,
      background: theme.paper,
      textColor: theme.paperText,
      mutedColor: theme.paperText,
      ruleColor: `${theme.paperText}35`,
      fontFamily: READER_FONT_FAMILIES[fontFamily],
      padding: fixedMedia ? 0 : insideMargin,
      curvature: settings.curvature,
      gutterDepth: settings.gutterDepth,
      mediaLayout: fixedMedia ? "full" as const : "inset" as const,
      mediaFit: "contain" as const,
    },
  }), [readerCover, book.title, theme, fontFamily, fixedMedia, insideMargin, settings.curvature, settings.gutterDepth]);
  const mode = settings.mode === "auto" ? size.width >= 760 ? "double" : "single" : settings.mode;
  const spread = mode === "double" ? 2 : 1;
  const zoom = fixedMedia ? settings.zoom : 1;
  const pageSize = pageAspect === null ? null : fitReadingPage(size.width, size.height, pageAspect, spread,
    fixedMedia ? settings.mediaFit : "page", zoom);
  const widePage = pageSize ? pageSize.width * spread + (spread === 2 ? 80 : 40) > size.width + 2 : false;
  const panning = fixedMedia && (zoom > 1 || widePage);
  const position = toBookPosition(book, location);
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
      clearTimeout(timeout);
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
    const timeout = setTimeout(finish, 5000);
    check();
    return () => {
      observer.disconnect();
      clearTimeout(timeout);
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
  }, [jumpRequest, interactiveReady, book, ref]);

  return (
    <div ref={ref} className="reader-book-viewport" data-reader-pan={panning ? "true" : undefined}>
      {book.pdfBlob && !pdfUrl ? (
        <span className="sr-only" role="status">正在载入书籍</span>
      ) : pageSize ? (
        <div className="reader-book-scroll-content" style={{
          minWidth: pageSize.width * spread + (spread === 2 ? 80 : 40),
          minHeight: Math.max(size.height, pageSize.height + (settings.focusMode ? 32 : 140)),
        }}>
          <ReaderBook
            ref={bookRef}
            className="reading-book"
            pages={bookPages}
            pdfUrl={pdfUrl}
            pageImages={pdfUrl ? undefined : pageImages}
            qiyuePosition={position}
            qiyueOnPositionChange={handlePosition}
            qiyueReducedMotion={settings.reducedMotion}
            qiyueSourceCount={Math.max(1, book.pages.length)}
            bookTitle={book.title}
            design={design}
            defaultOpen
            mode={mode}
            showNavigation={!settings.focusMode}
            openTilt={settings.tilt}
            onOpenTiltChange={onTiltChange}
            showOpenTiltControl={false}
            pageTurnStyle={settings.turnStyle}
            enableSound={settings.sound}
            enableKeyboard={keyboardEnabled}
            onClose={onClose}
            loadingContent={<span className="reader-book-loading" role="status">正在整理书页…</span>}
            width={pageSize.width}
            height={pageSize.height}
          />
        </div>
      ) : null}
    </div>
  );
};
