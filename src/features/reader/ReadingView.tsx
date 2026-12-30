import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Bookmark, Check, Highlighter, ListTree, Minimize2, NotebookPen, Quote, SlidersHorizontal, Undo2, X } from "lucide-react";
import type { InteractiveBookHandle } from "@w.ui/wui-react/media";
import {
  chapterForLocation, clampLocation, compareLocations, getBookAnnotations,
  initialReadingLocation, locationLabel, locationProgress,
  type BookMeta, type ReaderAnnotation, type ReadingLocation,
} from "@/domain/book";
import { getEffectiveSettings, READER_THEMES, type ReaderSettings } from "@/domain/reader";
import { useReaderStore } from "@/store/readerStore";
import { BookRenderer } from "@/features/reader/BookRenderer";
import { ReaderNavigation } from "@/features/reader/ReaderNavigation";
import { ReaderSettingsPanel } from "@/features/reader/ReaderSettingsPanel";
import { ReaderSettingsExtra, type SettingsScope } from "@/features/reader/ReaderSettingsExtra";
import { ReaderBookmarks, type ReaderTextSelection } from "@/features/reader/ReaderBookmarks";
import { createAnnotation } from "@/features/reader/readerAnnotations";
import { ReaderPanel, type ReaderPanelKind } from "@/features/reader/ReaderPanel";
import { ReaderRibbon } from "@/features/reader/ReaderRibbon";
import { containsLocation, useBookmarkPages, type BookmarkPage } from "./useBookmarkPages";
import "./ReadingView.css";

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    media.addEventListener("change", update);
    update();
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

interface ReaderNotice {
  message: string;
  undo?: () => void;
}

interface VisibleSelection extends ReaderTextSelection {
  x: number;
  y: number;
}

export function ReadingView({ book, onReady, onClose, active }: {
  book: BookMeta; onReady: () => void; onClose: () => void; active: boolean;
}) {
  const globalSettings = useReaderStore((state) => state.settings);
  const setSettings = useReaderStore((state) => state.setSettings);
  const setBookSettings = useReaderStore((state) => state.setBookSettings);
  const resetSettings = useReaderStore((state) => state.resetSettings);
  const resetBookSettings = useReaderStore((state) => state.resetBookSettings);
  const clearBookSettings = useReaderStore((state) => state.clearBookSettings);
  const setReadingLocation = useReaderStore((state) => state.setReadingLocation);
  const toggleBookmarkAtLocation = useReaderStore((state) => state.toggleBookmarkAtLocation);
  const addAnnotation = useReaderStore((state) => state.addAnnotation);
  const updateAnnotation = useReaderStore((state) => state.updateAnnotation);
  const removeAnnotation = useReaderStore((state) => state.removeAnnotation);

  const settings = getEffectiveSettings(book, globalSettings);
  const theme = READER_THEMES[settings.theme];
  const [location, setLocation] = useState(() => initialReadingLocation(book));
  const [returnLocation, setReturnLocation] = useState<ReadingLocation | null>(null);
  const [jumpRequest, setJumpRequest] = useState<{ location: ReadingLocation; nonce: number } | null>(null);
  const [panel, setPanel] = useState<ReaderPanelKind | null>(null);
  const [pinDirectory, setPinDirectory] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [stageFocused, setStageFocused] = useState(false);
  const [scope, setScope] = useState<SettingsScope>(() =>
    Object.keys(book.readingSettings ?? {}).length ? "book" : "global"
  );
  const [bookmarkTab, setBookmarkTab] = useState<ReaderAnnotation["kind"]>("bookmark");
  const [noteSelection, setNoteSelection] = useState<ReaderTextSelection | null>(null);
  const [selection, setSelection] = useState<VisibleSelection | null>(null);
  const [notice, setNotice] = useState<ReaderNotice | null>(null);
  const [fullscreen, setFullscreen] = useState(() => Boolean(document.fullscreenElement));
  const prefersReducedMotion = useReducedMotion();
  const mobile = useMediaQuery("(max-width: 700px)");
  const wide = useMediaQuery("(min-width: 1180px)");
  const reducedMotion = Boolean(prefersReducedMotion) || settings.reducedMotion;
  const pinned = panel === "toc" && pinDirectory && wide;
  const focusMode = settings.focusMode && !panel && !settingsOpen;
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<InteractiveBookHandle>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const jumpSeq = useRef(0);
  const saved = getBookAnnotations(book);
  const paperPages = useBookmarkPages(stageRef, book.pages);
  const currentPage = paperPages.find(page => containsLocation(page, location)) ?? paperPages[0];
  const bookmarks = saved.filter(item => item.kind === "bookmark");
  const bookmarkOn = (page: BookmarkPage) => bookmarks.find(item =>
    containsLocation(page, item.location) && compareLocations(item.location, location) === 0
  ) ?? bookmarks.find(item => containsLocation(page, item.location));
  const currentBookmark = currentPage && bookmarkOn(currentPage);
  const chapter = chapterForLocation(book, location)?.label;
  const chapterLabel = chapter && chapter !== book.title && !/^Page\s+\d+$/i.test(chapter) ? chapter : "";
  const locationText = locationLabel(book, location);
  const progress = Math.round((book.lastLocation && compareLocations(book.lastLocation, location) === 0
    ? book.progress : locationProgress(book, location)) * 100);

  const onLocationChange = useCallback((next: ReadingLocation, completed?: boolean) => {
    setLocation((current) => compareLocations(current, next) === 0 ? current : next);
    setReadingLocation(book.id, next, completed);
  }, [book.id, setReadingLocation]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    const onFullscreenChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    if (panel || !returnFocusRef.current) return;
    const target = returnFocusRef.current;
    (target.isConnected ? target : stageRef.current)?.focus({ preventScroll: true });
    returnFocusRef.current = null;
  }, [panel, jumpRequest]);

  const clearSelection = useCallback(() => {
    setSelection(null);
    window.getSelection()?.removeAllRanges();
  }, []);

  useEffect(() => {
    if (!selection) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Element && event.target.closest(".reader-selection-tools")) return;
      setSelection(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
      clearSelection();
    };
    document.addEventListener("pointerdown", dismiss, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [selection, clearSelection]);

  useEffect(() => {
    if (!active || panel || settingsOpen || selection) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || document.fullscreenElement) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", close, true);
    return () => window.removeEventListener("keydown", close, true);
  }, [active, panel, settingsOpen, selection, onClose]);

  const closePanel = useCallback(() => {
    setPanel(null);
    setNoteSelection(null);
  }, []);

  const openEndpaperNotes = useCallback((trigger: HTMLButtonElement) => {
    clearSelection();
    returnFocusRef.current = trigger;
    setNoteSelection(null);
    setBookmarkTab("note");
    setPanel("bookmarks");
  }, [clearSelection]);

  const openPanel = (next: ReaderPanelKind, trigger: HTMLButtonElement) => {
    clearSelection();
    if (panel === next) {
      closePanel();
      return;
    }
    returnFocusRef.current = trigger;
    setNoteSelection(null);
    if (next === "bookmarks") setBookmarkTab("bookmark");
    if (next === "settings") setScope(Object.keys(book.readingSettings ?? {}).length ? "book" : "global");
    bookRef.current?.closeReadingSettings();
    setPanel(next);
  };

  const handleSettingsOpenChange = useCallback((open: boolean) => {
    setSettingsOpen(open);
    if (open) {
      setPanel(null);
      setNoteSelection(null);
    }
  }, []);

  const jumpTo = (requested: ReadingLocation, remember = true) => {
    const next = clampLocation(book, requested);
    if (remember && compareLocations(location, next) !== 0) setReturnLocation(location);
    jumpSeq.current += 1;
    setJumpRequest({ location: next, nonce: jumpSeq.current });
    onLocationChange(next);
    clearSelection();
    if (!pinned) {
      returnFocusRef.current = stageRef.current;
      closePanel();
    }
  };

  const removeRecord = (id: string) => {
    const record = saved.find((annotation) => annotation.id === id);
    if (!record) return;
    removeAnnotation(book.id, id);
    setNotice({
      message: record.kind === "bookmark" ? "书签已取下" : "阅读记录已删除",
      undo: () => addAnnotation(book.id, record),
    });
  };

  const togglePageBookmark = (page: BookmarkPage) => {
    const target = containsLocation(page, location) ? location : page.start;
    if (compareLocations(target, location) !== 0) onLocationChange(target);
    const existing = bookmarkOn(page);
    if (existing) {
      removeRecord(existing.id);
      return;
    }
    toggleBookmarkAtLocation(book.id, target);
    setNotice({ message: `已夹上书签 · ${locationLabel(book, target)}` });
  };

  const saveRecord = (annotation: ReaderAnnotation) => {
    addAnnotation(book.id, annotation);
    setNotice({
      message: annotation.kind === "highlight" ? "已高亮文字" :
        annotation.kind === "excerpt" ? "已保存摘录" : "笔记已保存",
      undo: () => removeAnnotation(book.id, annotation.id),
    });
  };

  const onTextSelection = useCallback((text: ReaderTextSelection) => {
    if (panel && !pinned) return;
    if (!text.quote.trim() || text.endOffset <= text.location.offset) return;
    const native = window.getSelection();
    const rect = native?.rangeCount ? native.getRangeAt(0).getBoundingClientRect() : null;
    const half = Math.min(145, window.innerWidth / 2 - 8);
    const x = Math.max(half + 6, Math.min(window.innerWidth - half - 6, rect ? rect.left + rect.width / 2 : window.innerWidth / 2));
    const y = Math.max(57, Math.min(window.innerHeight - 92, rect ? rect.top - 52 : window.innerHeight - 130));
    setSelection({ ...text, x, y });
  }, [panel, pinned]);

  const saveSelection = (kind: "highlight" | "excerpt") => {
    if (!selection) return;
    saveRecord(createAnnotation({
      kind, location: selection.location, endOffset: selection.endOffset,
      quote: selection.quote, color: kind === "highlight" ? "gold" : "moss",
    }));
    clearSelection();
  };

  const noteFromSelection = () => {
    if (!selection) return;
    setNoteSelection({ location: selection.location, endOffset: selection.endOffset, quote: selection.quote });
    setBookmarkTab("note");
    setPanel("bookmarks");
    clearSelection();
  };

  const changeSettings = (changes: Partial<ReaderSettings>) => {
    if (scope === "book") {
      setBookSettings(book.id, changes);
      return;
    }
    setSettings(changes);
    clearBookSettings(book.id, Object.keys(changes) as Array<keyof ReaderSettings>);
  };

  const resetPreference = () => {
    if (scope === "book") {
      resetBookSettings(book.id);
    } else {
      resetSettings();
      resetBookSettings(book.id);
    }
    setNotice({ message: scope === "book" ? "已恢复全局阅读偏好" : "已恢复默认阅读设置" });
  };

  const leaveFocusMode = () => {
    if (book.readingSettings?.focusMode !== undefined) setBookSettings(book.id, { focusMode: false });
    else setSettings({ focusMode: false });
  };

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        changeSettings({ focusMode: true });
        setNotice({ message: "已开启专注阅读" });
      }
    } catch {
      changeSettings({ focusMode: true });
      setNotice({ message: "已开启专注阅读" });
    }
  };

  const themeStyle = {
    "--reader-bg": theme.bg,
    "--reader-text": theme.text,
    "--reader-panel": theme.panel,
    "--reader-border": theme.border,
    "--reader-muted": theme.muted,
    "--reader-accent": theme.accent,
    "--reader-paper": theme.paper,
    "--reader-paper-text": theme.paperText,
    colorScheme: settings.theme === "day" || settings.theme === "sepia" ? "light" : "dark",
  } as React.CSSProperties;

  const toolbarItems = [
    { kind: "toc", label: "目录", icon: ListTree },
    { kind: "bookmarks", label: "书签", icon: Bookmark },
    { kind: "settings", label: "设置", icon: SlidersHorizontal },
  ] as const;

  return (
      <div className={`reader-shell${focusMode ? " is-focus-mode" : ""}${reducedMotion ? " is-reduced-motion" : ""}`}
        style={themeStyle}>
        {!focusMode && (
          <header className="reader-toolbar">
            <button type="button" className="reader-shelf-back" onClick={onClose} title="返回书架">
              <ArrowLeft size={19} aria-hidden="true" /><span>书架</span>
            </button>
            <div className="reader-toolbar-book">
              <strong title={book.title}>{book.title}</strong>
              <span title={chapterLabel || locationText}>{chapterLabel || locationText}<i aria-hidden="true" />{progress}%</span>
            </div>
            <nav className="reader-toolbar-actions" aria-label="阅读工具">
              {toolbarItems.map(({ kind, label, icon: Icon }) => (
                <button type="button" key={kind} className={`reader-toolbar-button${panel === kind ? " is-active" : ""}`}
                  aria-label={kind === "bookmarks" && currentBookmark ? "书签，当前位置已夹签" : label}
                  aria-expanded={panel === kind} aria-controls={panel === kind ? "reader-panel" : undefined}
                  title={label} onClick={(event) => openPanel(kind, event.currentTarget)}>
                  <Icon size={20} fill={kind === "bookmarks" && currentBookmark ? "currentColor" : "none"} strokeWidth={1.75} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </header>
        )}
        {focusMode && (
          <button type="button" className="reader-exit-focus" onClick={leaveFocusMode} aria-label="退出专注阅读" title="退出专注阅读">
            <Minimize2 size={18} aria-hidden="true" /><span>退出专注</span>
          </button>
        )}

        <div className={`reader-body${pinned ? " is-directory-pinned" : ""}`}>
          <div className="reader-stage">
            <div ref={stageRef} className="reader-stage-inner" role="region" aria-label="书页" tabIndex={0}
              onFocusCapture={() => setStageFocused(true)}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setStageFocused(false);
              }}
              inert={!!panel && !pinned}>
              <BookRenderer book={book} location={location} settings={settings} onLocationChange={onLocationChange}
                onSettingsChange={changeSettings} onSettingsOpenChange={handleSettingsOpenChange}
                onReady={onReady} jumpRequest={jumpRequest}
                keyboardEnabled={active && stageFocused && !settingsOpen && (!panel || pinned) && !selection}
                onTextSelection={onTextSelection} onOpenNotes={openEndpaperNotes}
                bookRef={bookRef}
                settingsExtra={
                  <ReaderSettingsExtra book={book} settings={settings} scope={scope} fullscreen={fullscreen}
                    onScopeChange={setScope} onChange={changeSettings} onReset={resetPreference}
                    onFullscreen={() => void toggleFullscreen()} />
                } />
              {active && !focusMode && !settingsOpen && (!panel || pinned) && paperPages.map(page => (
                <ReaderRibbon key={`${page.side}-${page.start.index}-${page.start.offset}-${page.endOffset}`} page={page}
                  paired={paperPages.length > 1}
                  active={Boolean(bookmarkOn(page))} onToggle={() => togglePageBookmark(page)} />
              ))}
            </div>
          </div>
          {returnLocation && !panel && !focusMode && !settingsOpen && (
            <button type="button" className="reader-return-location" onClick={() => {
              const previous = returnLocation;
              setReturnLocation(null);
              jumpTo(previous, false);
            }} title={`返回 ${locationLabel(book, returnLocation)}`}>
              <Undo2 size={18} aria-hidden="true" /><span>返回刚才位置</span>
            </button>
          )}

          <AnimatePresence initial={false}>
            {panel && (
              <ReaderPanel kind={panel} bookTitle={book.title} mobile={mobile} wide={wide} pinned={pinned}
                reducedMotion={reducedMotion} onClose={closePanel} onTogglePin={() => setPinDirectory((current) => !current)}>
                {panel === "toc" && <ReaderNavigation book={book} location={location} onJump={jumpTo} />}
                {panel === "bookmarks" && <ReaderBookmarks book={book} location={currentPage && !containsLocation(currentPage, location) ? currentPage.start : location} initialTab={bookmarkTab}
                  initialSelection={noteSelection} onJump={jumpTo} bookmarked={Boolean(currentBookmark)}
                  onToggleBookmark={currentPage ? () => togglePageBookmark(currentPage) : undefined}
                  onAdd={saveRecord} onUpdate={(id, changes) => { updateAnnotation(book.id, id, changes); setNotice({ message: "已保存修改" }); }}
                  onRemove={removeRecord} />}
                {panel === "settings" && <>
                  <ReaderSettingsPanel book={book} mobile={mobile} settings={scope === "global" ? globalSettings : settings}
                    scope={scope} onScopeChange={setScope} onChange={changeSettings} onReset={resetPreference}
                    onFullscreen={() => void toggleFullscreen()} />
                  {fullscreen && <button type="button" className="reader-fullscreen-exit" onClick={() => void toggleFullscreen()}>
                    <Minimize2 size={16} aria-hidden="true" />退出全屏
                  </button>}
                </>}
              </ReaderPanel>
            )}
          </AnimatePresence>
        </div>

        {selection && !settingsOpen && (!panel || pinned) && (
          <div className="reader-selection-tools" role="group" aria-label="标记选中文字" style={{ left: selection.x, top: selection.y }}>
            <button type="button" onClick={() => saveSelection("highlight")}><Highlighter size={17} aria-hidden="true" />高亮</button>
            <button type="button" onClick={() => saveSelection("excerpt")}><Quote size={17} aria-hidden="true" />摘录</button>
            <button type="button" onClick={noteFromSelection}><NotebookPen size={17} aria-hidden="true" />笔记</button>
            <button type="button" aria-label="关闭文字工具" onClick={clearSelection}><X size={15} aria-hidden="true" /></button>
          </div>
        )}

        <AnimatePresence>
          {notice && (
            <motion.div className="reader-notice" role="status" initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: reducedMotion ? 0 : .18 }}>
              <Check size={17} aria-hidden="true" /><span>{notice.message}</span>
              {notice.undo && <button type="button" onClick={() => { notice.undo?.(); setNotice(null); }}>撤销</button>}
              <button type="button" aria-label="关闭提示" onClick={() => setNotice(null)}><X size={16} aria-hidden="true" /></button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
  );
}
