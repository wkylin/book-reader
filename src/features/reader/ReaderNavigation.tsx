import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, FileText, ListTree, Search, X } from "lucide-react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { NumberStepper } from "@/components/NumberStepper";
import {
  clampLocation,
  compareLocations,
  getBookAnnotations,
  getTocLocation,
  isImageBook,
  locationCount,
  locationLabel,
  locationProgress,
  type BookMeta,
  type ReadingLocation,
  type TocEntry,
} from "@/domain/book";
import { readPdfOutline } from "@/parsers/pdfOutline";
import { ReaderPagePreview } from "@/features/reader/ReaderPagePreview";
import { usePdfDocument } from "@/features/reader/readerPdfResource";
import "@/features/reader/readerNavigation.css";

export { ReaderPagePreview } from "@/features/reader/ReaderPagePreview";

const PAGE_GROUP_SIZE = 24;
const MAX_SEARCH_HITS = 200;
const pdfTextCache = new WeakMap<Blob, Map<number, string>>();

interface SearchHit {
  location: ReadingLocation;
  before: string;
  match: string;
  after: string;
}

interface SearchResult {
  query: string;
  source: BookMeta["pages"] | Blob;
  hits: SearchHit[];
  processed: number;
  hasText: boolean;
  done: boolean;
  error?: string;
}

function syntheticPageList(book: BookMeta) {
  return book.toc.length === locationCount(book) && book.toc.every((entry) => /^(?:Page\s+\d+|第\s*\d+\s*页)$/i.test(entry.label.trim()));
}

function searchHits(text: string, query: string, index: number, fixedPage: boolean, limit: number): SearchHit[] {
  const hits: SearchHit[] = [];
  const haystack = text.toLocaleLowerCase();
  const needle = query.toLocaleLowerCase();
  if (!needle) return hits;
  let found = haystack.indexOf(needle);
  while (found >= 0 && hits.length < limit) {
    const end = found + needle.length;
    const left = Math.max(0, found - 32);
    const right = Math.min(text.length, end + 48);
    hits.push({
      location: { index, offset: fixedPage ? 0 : found },
      before: (left > 0 ? "…" : "") + text.slice(left, found),
      match: text.slice(found, end),
      after: text.slice(end, right) + (right < text.length ? "…" : ""),
    });
    found = haystack.indexOf(needle, end);
  }
  return hits;
}

async function pdfPageText(pdf: PDFDocumentProxy, blob: Blob, index: number): Promise<string> {
  let cache = pdfTextCache.get(blob);
  if (!cache) {
    cache = new Map();
    pdfTextCache.set(blob, cache);
  }
  const cached = cache.get(index);
  if (cached !== undefined) return cached;
  const page = await pdf.getPage(index + 1);
  try {
    const content = await page.getTextContent();
    const parts = content.items.filter((item) => "str" in item);
    let text = "";
    for (let index = 0; index < parts.length; index += 1) {
      const item = parts[index];
      const previous = parts[index - 1];
      if (previous && !previous.hasEOL && /[A-Za-z0-9]$/.test(previous.str) && /^[A-Za-z0-9]/.test(item.str)) {
        // Preserve contiguous CJK text or glyphs split by kerning. A visible
        // horizontal gap between Latin items indicates a word separator.
        const gap = item.transform[4] - previous.transform[4] - previous.width;
        const sameLine = Math.abs(item.transform[5] - previous.transform[5]) < Math.max(item.height, previous.height, 1) * 0.4;
        if (sameLine && gap > Math.max(0.5, previous.height * 0.12)) text += " ";
      }
      text += item.str + (item.hasEOL ? "\n" : "");
    }
    cache.set(index, text);
    return text;
  } finally {
    page.cleanup();
  }
}

function useContentSearch(book: BookMeta, pdf: PDFDocumentProxy | undefined, query: string) {
  const [result, setResult] = useState<SearchResult>();
  const pages = book.pages;
  const blob = book.pdfBlob;
  const count = book.format === "pdf" ? book.faceCount : pages.length;
  const source = blob ?? pages;
  useEffect(() => {
    if (!query || (blob && !pdf)) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void (async () => {
        let hasText = false;
        let processed = 0;
        let failed = false;
        const hits: SearchHit[] = [];
        const report = (done: boolean) => {
          if (!cancelled) setResult({
            query, source, hits: [...hits], processed, hasText, done,
            error: failed ? "部分页面无法提取文字，已显示可检索的内容。" : undefined,
          });
        };
        for (let index = 0; index < count && !cancelled; index += 1) {
          let text = "";
          try {
            const page = pages[index];
            text = blob && pdf ? await pdfPageText(pdf, blob, index) : page?.kind === "text" ? page.text : "";
          } catch {
            failed = true;
          }
          if (cancelled) return;
          hasText ||= Boolean(text.trim());
          hits.push(...searchHits(text, query, index, Boolean(blob), MAX_SEARCH_HITS - hits.length));
          processed = index + 1;
          if (hits.length >= MAX_SEARCH_HITS) break;
          // Yield while searching large text books and progressively report PDF results.
          if (index % (blob ? 4 : 48) === 0) {
            report(false);
            await new Promise((resolve) => setTimeout(resolve, 0));
          }
        }
        report(true);
      })();
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, blob, pdf, pages, count, source]);
  return result?.query === query && result.source === source ? result : undefined;
}

function entryDepth(entry: TocEntry) {
  return Math.max(0, entry.depth ?? 0);
}

function currentEntryIndex(book: BookMeta, entries: TocEntry[], location: ReadingLocation) {
  let active = -1;
  for (let index = 0; index < entries.length; index += 1) {
    const start = getTocLocation(book, entries[index]);
    if (compareLocations(start, location) <= 0 && (active < 0 || compareLocations(start, getTocLocation(book, entries[active])) >= 0)) {
      active = index;
    }
  }
  return active;
}

function locationPosition(book: BookMeta, location: ReadingLocation) {
  const { index, offset } = clampLocation(book, location);
  const page = book.pages[index];
  return index + (page?.kind === "text" && page.text.length ? offset / page.text.length : 0);
}

function ChapterList({ book, entries, active, onJump }: {
  book: BookMeta;
  entries: TocEntry[];
  active: number;
  onJump: (location: ReadingLocation) => void;
}) {
  const activeRef = useRef<HTMLButtonElement>(null);
  const [collapseState, setCollapseState] = useState<{ active: number; indexes: Set<number> }>({ active, indexes: new Set() });
  const collapsed = collapseState.active === active ? collapseState.indexes : new Set<number>();
  const rows: { entry: TocEntry; index: number }[] = [];
  let hiddenDepth = -1;
  entries.forEach((entry, index) => {
    const depth = entryDepth(entry);
    if (hiddenDepth !== -1 && depth > hiddenDepth) return;
    hiddenDepth = -1;
    rows.push({ entry, index });
    if (collapsed.has(index)) hiddenDepth = depth;
  });
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const toggle = (index: number) => {
    const indexes = new Set(collapsed);
    if (indexes.has(index)) indexes.delete(index);
    else indexes.add(index);
    setCollapseState({ active, indexes });
  };
  return (
    <div className="reader-chapters">
      {rows.map(({ entry, index }) => {
        const depth = entryDepth(entry);
        const hasChildren = index + 1 < entries.length && entryDepth(entries[index + 1]) > depth;
        return (
          <div className={`reader-chapter-row${active === index ? " is-current" : ""}`} key={index} style={{ paddingInlineStart: `${Math.min(4, depth) * 13}px` }}>
            {hasChildren ? (
              <button className="reader-chapter-expand" type="button" onClick={() => toggle(index)} aria-expanded={!collapsed.has(index)} aria-label={`${collapsed.has(index) ? "展开" : "收起"}${entry.label}`}>
                <ChevronDown size={15} className={collapsed.has(index) ? "is-collapsed" : ""} />
              </button>
            ) : <span className="reader-chapter-dot" aria-hidden="true" />}
            <button ref={active === index ? activeRef : undefined} className="reader-chapter-target" type="button"
              aria-current={active === index ? "location" : undefined} onClick={() => onJump(getTocLocation(book, entry))}>
              <span>{entry.label}</span>
              <small>{locationLabel(book, getTocLocation(book, entry))}</small>
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ReaderNavigation({ book, location, onJump }: {
  book: BookMeta;
  location: ReadingLocation;
  onJump: (location: ReadingLocation) => void;
}) {
  const count = locationCount(book);
  const target = clampLocation(book, location);
  const currentPercent = Math.round((book.lastLocation && compareLocations(book.lastLocation, target) === 0
    ? book.progress : locationProgress(book, target)) * 100);
  const fixed = book.format === "pdf" || isImageBook(book);
  const synthetic = syntheticPageList(book);
  const { pdf, error: pdfError } = usePdfDocument(book.pdfBlob);
  const [loadedOutline, setLoadedOutline] = useState<{ blob: Blob; entries: TocEntry[] }>();
  useEffect(() => {
    if (!pdf || !book.pdfBlob || (!synthetic && book.toc.length)) return;
    let active = true;
    void readPdfOutline(pdf).then((entries) => {
      if (active && book.pdfBlob) setLoadedOutline({ blob: book.pdfBlob, entries });
    });
    return () => { active = false; };
  }, [pdf, book.pdfBlob, synthetic, book.toc.length]);
  const entries = loadedOutline?.blob === book.pdfBlob && loadedOutline?.entries.length
    ? loadedOutline.entries : synthetic ? [] : book.toc;
  const active = currentEntryIndex(book, entries, target);
  const currentChapter = entries[active];
  const positions = entries.map((entry) => ({ entry, location: getTocLocation(book, entry) }))
    .sort((a, b) => compareLocations(a.location, b.location));
  const neighboringChapters = {
    previous: active >= 0
      ? positions.findLast((entry) => compareLocations(entry.location, getTocLocation(book, entries[active])) < 0)
      : undefined,
    next: positions.find((entry) => compareLocations(entry.location, target) > 0),
  };
  const chapterStart = currentChapter ? locationPosition(book, getTocLocation(book, currentChapter)) : 0;
  const chapterEnd = neighboringChapters.next ? locationPosition(book, neighboringChapters.next.location) : count;
  const chapterProgress = currentPercent === 100 && !neighboringChapters.next ? 100 : Math.round(Math.max(0, Math.min(1,
    (locationPosition(book, target) - chapterStart) / Math.max(0.001, chapterEnd - chapterStart),
  )) * 100);
  const [tab, setTab] = useState<"chapters" | "pages" | "search">(entries.length ? "chapters" : "pages");
  const [search, setSearch] = useState("");
  const query = search.trim();
  const contentSearch = useContentSearch(book, pdf, tab === "search" ? query : "");
  const chapterMatches = query ? entries.filter((entry) => entry.label.toLocaleLowerCase().includes(query.toLocaleLowerCase())) : [];
  const [candidate, setCandidate] = useState<number | null>(null);
  const rangeRef = useRef<HTMLInputElement>(null);
  const rangeHintId = useId();
  const rangeIndex = candidate ?? target.index;
  const previewLocation = candidate === null ? target : { index: rangeIndex, offset: 0 };
  const previewChapter = entries[currentEntryIndex(book, entries, previewLocation)];
  const [pageInput, setPageInput] = useState("");
  const pageNumber = Number(pageInput);
  const canJump = Number.isInteger(pageNumber) && pageNumber >= 1 && pageNumber <= count;
  const [group, setGroup] = useState<{ active: number; index: number }>({ active: target.index, index: Math.floor(target.index / PAGE_GROUP_SIZE) });
  const groupIndex = group.active === target.index ? group.index : Math.floor(target.index / PAGE_GROUP_SIZE);
  const groupCount = Math.ceil(count / PAGE_GROUP_SIZE);
  const groupStart = groupIndex * PAGE_GROUP_SIZE;
  const groupEnd = Math.min(count, groupStart + PAGE_GROUP_SIZE);
  const chapterMarks = [...new Set(entries.map((entry) => getTocLocation(book, entry).index))];
  const bookmarkMarks = [...new Set(getBookAnnotations(book).filter((item) => item.kind === "bookmark").map((item) => item.location.index))];
  const percent = candidate === null ? currentPercent : Math.round(locationProgress(book, previewLocation) * 100);
  const go = (requested: ReadingLocation) => {
    setCandidate(null);
    onJump(clampLocation(book, requested));
  };
  const commitRange = (index: number) => {
    setCandidate(null);
    if (index !== target.index) go({ index, offset: 0 });
  };
  const changeTab = (next: typeof tab) => {
    setTab(next);
    setCandidate(null);
  };
  return (
    <div className="reader-navigation">
      <div className="reader-nav-current">
        <small>当前阅读位置</small>
        <div><strong>{currentChapter?.label || locationLabel(book, target)}</strong><span>{currentPercent}%</span></div>
        {currentChapter && <small>{locationLabel(book, target)}</small>}
        {currentChapter && (
          <div className="reader-nav-chapter-progress" role="progressbar" aria-label="本章阅读进度" aria-valuenow={chapterProgress} aria-valuemin={0} aria-valuemax={100}>
            <span><i style={{ width: `${chapterProgress}%` }} /></span>
            <small>本章 {chapterProgress}%</small>
          </div>
        )}
      </div>
      <div className="reader-nav-ruler" onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setCandidate(null);
      }}>
        <div className="reader-nav-ruler-preview">
          {candidate !== null && <ReaderPagePreview book={book} location={previewLocation} className="reader-ruler-thumb" />}
          <div>
            <small>{candidate === null ? "进度刻度" : "跳转预览"}</small>
            <strong>{previewChapter?.label ?? locationLabel(book, previewLocation)}</strong>
            <span>{locationLabel(book, previewLocation)} · {percent}%</span>
          </div>
        </div>
        <div className="reader-ruler-track">
          <span className="reader-ruler-fill" style={{ width: `${count > 1 ? rangeIndex / (count - 1) * 100 : 100}%` }} />
          {count > 1 && chapterMarks.filter((_, index) => index % Math.max(1, Math.ceil(chapterMarks.length / 80)) === 0)
            .map((index) => <span key={index} className="reader-ruler-chapter" style={{ left: `${index / (count - 1) * 100}%` }} />)}
          {count > 1 && bookmarkMarks.map((index) => <span key={index} className="reader-ruler-bookmark" style={{ left: `${index / (count - 1) * 100}%` }} />)}
          <input ref={rangeRef} type="range" min={0} max={Math.max(0, count - 1)} value={rangeIndex} disabled={count < 2}
            aria-label="阅读进度刻度" aria-valuetext={locationLabel(book, previewLocation)} aria-describedby={rangeHintId}
            onChange={(event) => {
              const index = event.currentTarget.valueAsNumber;
              setCandidate(index === target.index ? null : index);
            }}
            onPointerUp={(event) => commitRange(Number(event.currentTarget.value))}
            onPointerCancel={() => setCandidate(null)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitRange(Number(event.currentTarget.value));
              }
            }} />
        </div>
        <span className="sr-only" id={rangeHintId}>方向键预览，按 Enter 跳至所选位置。</span>
        <div className="reader-ruler-labels">
          <span>1</span>
          {candidate !== null && (
            <button type="button" className="reader-ruler-commit" onClick={() => {
              rangeRef.current?.focus({ preventScroll: true });
              commitRange(candidate);
            }}>
              跳至此处 <kbd>Enter</kbd>
            </button>
          )}
          <span>{count} {fixed ? "页" : "片段"}</span>
        </div>
        {(neighboringChapters.previous || neighboringChapters.next) && <div className="reader-nav-chapter-actions">
          <button type="button" disabled={!neighboringChapters.previous} onClick={() => neighboringChapters.previous && go(neighboringChapters.previous.location)}>
            <ChevronLeft size={16} /> 上一章
          </button>
          <button type="button" disabled={!neighboringChapters.next} onClick={() => neighboringChapters.next && go(neighboringChapters.next.location)}>
            下一章 <ChevronRight size={16} />
          </button>
        </div>}
      </div>

      <label className="reader-nav-search">
        <Search size={17} aria-hidden="true" />
        <input type="search" value={search} placeholder="搜索目录或正文" aria-label="搜索目录或正文" onChange={(event) => { setSearch(event.target.value); if (event.target.value.trim()) setTab("search"); }} />
        {search && <button type="button" aria-label="清除搜索" onClick={() => setSearch("")}><X size={15} /></button>}
      </label>
      <div className="reader-nav-tabs" aria-label="导航方式">
        <button type="button" aria-pressed={tab === "chapters"} onClick={() => changeTab("chapters")}>目录 <small>{entries.length || ""}</small></button>
        <button type="button" aria-pressed={tab === "pages"} onClick={() => changeTab("pages")}>{fixed ? "页码" : "片段"}</button>
        <button type="button" aria-pressed={tab === "search"} onClick={() => changeTab("search")}>检索</button>
      </div>

      {tab === "chapters" && (
        entries.length ? <ChapterList book={book} entries={entries} active={active} onJump={go} /> : (
          <div className="reader-nav-empty">
            <ListTree size={25} aria-hidden="true" />
            <p>这本书没有内嵌章节目录。</p>
            <button type="button" onClick={() => changeTab("pages")}>按{fixed ? "页码" : "片段"}浏览</button>
          </div>
        )
      )}
      {tab === "pages" && (
        <>
          <form className="reader-page-jump" onSubmit={(event) => {
            event.preventDefault();
            if (canJump) go({ index: pageNumber - 1, offset: 0 });
          }}>
            <label htmlFor="reader-source-page">跳至{fixed ? "页" : "片段"}</label>
            <NumberStepper id="reader-source-page" min={1} max={count} placeholder={target.index + 1}
              value={pageInput} onChange={setPageInput} />
            <span>/ {count}</span>
            <button type="submit" disabled={!canJump}>跳转</button>
          </form>
          <div className="reader-thumbnail-pagination">
            <button type="button" aria-label="上一组" disabled={groupIndex <= 0} onClick={() => setGroup({ active: target.index, index: groupIndex - 1 })}><ChevronLeft size={20} /></button>
            <small>{groupStart + 1} – {groupEnd} / {count}</small>
            <button type="button" aria-label="下一组" disabled={groupIndex >= groupCount - 1} onClick={() => setGroup({ active: target.index, index: groupIndex + 1 })}><ChevronRight size={20} /></button>
          </div>
          <div className="reader-thumbnail-grid">
            {Array.from({ length: groupEnd - groupStart }, (_, index) => groupStart + index).map((index) => (
              <button key={index} type="button" aria-current={index === target.index ? "location" : undefined}
                aria-label={locationLabel(book, { index, offset: 0 })}
                onClick={() => go({ index, offset: 0 })} className={`reader-thumbnail-card${index === target.index ? " is-current" : ""}`}>
                <ReaderPagePreview book={book} location={{ index, offset: 0 }} />
                <span>{index + 1}{bookmarkMarks.includes(index) && <i aria-label="已加书签" />}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {tab === "search" && (
        !query ? <div className="reader-nav-empty"><Search size={25} aria-hidden="true" /><p>输入词句，查找本书中的章节和文字。</p></div> : (
          <div className="reader-search-results" aria-live="polite">
            {chapterMatches.length > 0 && (
              <section>
                <h4>章节匹配 <span>{chapterMatches.length}</span></h4>
                {chapterMatches.slice(0, MAX_SEARCH_HITS).map((entry, index) => (
                  <button type="button" className="reader-search-result" key={index} onClick={() => go(getTocLocation(book, entry))}>
                    <strong>{entry.label}</strong>
                    <small>{locationLabel(book, getTocLocation(book, entry))}</small>
                  </button>
                ))}
              </section>
            )}
            <section>
              <h4>正文匹配 <span>{contentSearch ? contentSearch.hits.length : 0}</span></h4>
              {pdfError && <p className="reader-nav-status">{pdfError}</p>}
              {!pdfError && (!contentSearch || !contentSearch.done) && (
                <p className="reader-nav-status" role="status">正在检索{contentSearch ? ` · ${contentSearch.processed}/${count}` : "…"}</p>
              )}
              {contentSearch?.hits.map((hit, index) => (
                <button type="button" className="reader-search-result" key={index} onClick={() => go(hit.location)}>
                  <span>{hit.before}<mark>{hit.match}</mark>{hit.after}</span>
                  <small><FileText size={13} /> {locationLabel(book, hit.location)}</small>
                </button>
              ))}
              {contentSearch?.done && contentSearch.hits.length >= MAX_SEARCH_HITS && <p className="reader-nav-status">已显示前 {MAX_SEARCH_HITS} 项，请缩小检索范围。</p>}
              {contentSearch?.done && !contentSearch.hits.length && (
                <div className="reader-nav-empty">
                  <p>{contentSearch.hasText ? "正文中没有找到匹配项。" : "图片页或扫描文档没有可检索的文本，可使用页码和缩略图定位。"}</p>
                </div>
              )}
              {contentSearch?.error && <p className="reader-nav-status">{contentSearch.error}</p>}
            </section>
          </div>
        )
      )}
    </div>
  );
}
