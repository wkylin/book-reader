import { useState } from "react";
import { Bookmark, BookOpen, Highlighter, NotebookPen, Pencil, Plus, Quote, Search, Trash2 } from "lucide-react";
import {
  chapterForLocation,
  compareLocations,
  getBookAnnotations,
  locationLabel,
  type BookMeta,
  type ReaderAnnotation,
  type ReadingLocation,
} from "@/domain/book";
import { ReaderPagePreview } from "./ReaderNavigation";
import { createAnnotation } from "./readerAnnotations";
import "./ReaderBookmarks.css";

export interface ReaderTextSelection {
  location: ReadingLocation;
  endOffset: number;
  quote: string;
}

type AnnotationKind = ReaderAnnotation["kind"];
type AnnotationDraft = Omit<ReaderAnnotation, "id" | "createdAt" | "updatedAt"> & { id?: string };

const tabs = [
  { kind: "bookmark", label: "书签", icon: Bookmark },
  { kind: "excerpt", label: "摘录", icon: Quote },
  { kind: "highlight", label: "高亮", icon: Highlighter },
  { kind: "note", label: "笔记", icon: NotebookPen },
] as const;

const colorChoices = [
  { color: "gold", label: "古金" },
  { color: "moss", label: "苔绿" },
  { color: "rose", label: "晚霞" },
] as const;

function emptyDraft(location: ReadingLocation, selection?: ReaderTextSelection | null): AnnotationDraft {
  return {
    kind: "note",
    location: selection?.location ?? location,
    endOffset: selection?.endOffset,
    quote: selection?.quote,
    title: "",
    note: "",
    color: "gold",
  };
}

function dateLabel(value?: number) {
  if (!value) return "";
  return new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric" }).format(value);
}

function annotationLabel(annotation: ReaderAnnotation, book: BookMeta) {
  const chapter = chapterForLocation(book, annotation.location);
  const meaningfulChapter = chapter && !/^Page\s+\d+$/i.test(chapter.label) ? chapter.label : "";
  return annotation.title?.trim() || meaningfulChapter || locationLabel(book, annotation.location);
}

interface ReaderBookmarksProps {
  book: BookMeta;
  location: ReadingLocation;
  initialTab?: AnnotationKind;
  initialSelection?: ReaderTextSelection | null;
  onJump: (location: ReadingLocation) => void;
  onToggleBookmark: () => void;
  onAdd: (annotation: ReaderAnnotation) => void;
  onUpdate: (id: string, changes: Partial<ReaderAnnotation>) => void;
  onRemove: (id: string) => void;
}

export function ReaderBookmarks({
  book, location, initialTab = "bookmark", initialSelection = null,
  onJump, onToggleBookmark, onAdd, onUpdate, onRemove,
}: ReaderBookmarksProps) {
  const [tab, setTab] = useState<AnnotationKind>(initialTab);
  const [query, setQuery] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [sort, setSort] = useState<"position" | "recent">("position");
  const [draft, setDraft] = useState<AnnotationDraft | null>(() =>
    initialTab === "note" && initialSelection ? emptyDraft(location, initialSelection) : null
  );
  const annotations = getBookAnnotations(book);
  const hasSelectableText = book.pages.some((page) => page.kind === "text");
  const currentBookmark = annotations.find((annotation) =>
    annotation.kind === "bookmark" && compareLocations(annotation.location, location) === 0
  );
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const tags = [...new Set(annotations.filter((annotation) => annotation.kind === tab)
    .flatMap((annotation) => annotation.tag?.trim() ? [annotation.tag.trim()] : []))].sort();
  const selectedTag = tags.includes(tagFilter) ? tagFilter : "";
  const visibleAnnotations = annotations.filter((annotation) =>
    annotation.kind === tab && (!selectedTag || annotation.tag === selectedTag) && [
      annotationLabel(annotation, book), annotation.note, annotation.quote, annotation.tag, locationLabel(book, annotation.location),
    ].some((value) => value?.toLocaleLowerCase().includes(normalizedQuery)),
  ).sort((a, b) => sort === "recent"
    ? (b.createdAt ?? 0) - (a.createdAt ?? 0) || compareLocations(a.location, b.location)
    : compareLocations(a.location, b.location));

  const selectTab = (kind: AnnotationKind) => {
    setTab(kind);
    setQuery("");
    setTagFilter("");
    setDraft(null);
  };

  const saveDraft = () => {
    if (!draft) return;
    const { id, ...fields } = draft;
    const changes = { ...fields, title: fields.title?.trim(), note: fields.note?.trim(), tag: fields.tag?.trim() };
    if (id) onUpdate(id, changes);
    else onAdd(createAnnotation(changes));
    setDraft(null);
  };

  return (
    <div className="reader-bookmarks">
      <div className="reader-annotation-current">
        <div className="reader-annotation-current-icon"><BookOpen size={20} aria-hidden="true" /></div>
        <div className="reader-annotation-current-info">
          <span>当前阅读位置</span>
          <strong>{locationLabel(book, location)}</strong>
        </div>
        <button type="button" className={`reader-ribbon-action${currentBookmark ? " is-saved" : ""}`}
          onClick={onToggleBookmark} aria-pressed={Boolean(currentBookmark)}>
          <Bookmark size={17} fill={currentBookmark ? "currentColor" : "none"} aria-hidden="true" />
          {currentBookmark ? "已夹签" : "夹书签"}
        </button>
      </div>

      <div className="reader-annotation-tabs" role="tablist" aria-label="阅读记录类型">
        {tabs.map(({ kind, label, icon: Icon }) => (
          <button type="button" key={kind} role="tab" aria-selected={tab === kind} onClick={() => selectTab(kind)}>
            <Icon size={15} aria-hidden="true" /><span>{label}</span>
            <small>{annotations.filter((annotation) => annotation.kind === kind).length}</small>
          </button>
        ))}
      </div>

      <div className="reader-annotation-tools">
        <label className="reader-annotation-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" value={query} placeholder="搜索阅读记录" aria-label="搜索阅读记录"
            onChange={(event) => setQuery(event.target.value)} />
        </label>
        <select value={sort} aria-label="阅读记录排序"
          onChange={(event) => setSort(event.target.value as typeof sort)}>
          <option value="position">按位置</option>
          <option value="recent">按时间</option>
        </select>
      </div>
      {tags.length > 0 && (
        <div className="reader-annotation-filters" aria-label="分类筛选">
          <button type="button" aria-pressed={!selectedTag} onClick={() => setTagFilter("")}>全部</button>
          {tags.map((tag) => <button type="button" key={tag} aria-pressed={selectedTag === tag} onClick={() => setTagFilter(tag)}>{tag}</button>)}
        </div>
      )}

      {tab === "note" && !draft && (
        <button type="button" className="reader-new-note" onClick={() => setDraft(emptyDraft(location))}>
          <Plus size={17} aria-hidden="true" /> 在当前位置写笔记
        </button>
      )}

      {draft && (
        <form className="reader-annotation-editor" onSubmit={(event) => { event.preventDefault(); saveDraft(); }}>
          <div className="reader-annotation-editor-heading">
            <strong>{draft.id ? "编辑记录" : "新建笔记"}</strong>
            <span>{locationLabel(book, draft.location)}</span>
          </div>
          {draft.quote && <blockquote>{draft.quote}</blockquote>}
          <label>标题
            <input type="text" value={draft.title ?? ""} placeholder="给这段阅读留个名字"
              onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          </label>
          <label>笔记
            <textarea rows={3} value={draft.note ?? ""} placeholder="写下此刻的想法…"
              onChange={(event) => setDraft({ ...draft, note: event.target.value })} />
          </label>
          <label>分类标签
            <input type="text" value={draft.tag ?? ""} placeholder="重点、待回顾、引用…" list="reader-annotation-tags"
              onChange={(event) => setDraft({ ...draft, tag: event.target.value })} />
            <datalist id="reader-annotation-tags">
              {[...new Set(["重点", "待回顾", "引用", ...tags])].map((tag) => <option key={tag} value={tag} />)}
            </datalist>
          </label>
          <div className="reader-annotation-colors" role="group" aria-label="标记颜色">
            {colorChoices.map(({ color, label }) => (
              <button type="button" key={color} data-color={color}
                aria-pressed={draft.color === color} onClick={() => setDraft({ ...draft, color })}>
                <span aria-hidden="true" />{label}
              </button>
            ))}
          </div>
          <div className="reader-annotation-editor-actions">
            <button type="button" onClick={() => setDraft(null)}>取消</button>
            <button type="submit" disabled={draft.kind === "note" && !draft.title?.trim() && !draft.note?.trim() && !draft.quote}>
              保存
            </button>
          </div>
        </form>
      )}

      <div className="reader-annotation-list" role="tabpanel" aria-label={tabs.find((item) => item.kind === tab)?.label}>
        {visibleAnnotations.length === 0 && !draft && (
          <div className="reader-annotation-empty">
            {tab === "bookmark" ? <Bookmark size={30} strokeWidth={1.25} aria-hidden="true" /> :
              tab === "excerpt" ? <Quote size={30} strokeWidth={1.25} aria-hidden="true" /> :
              tab === "highlight" ? <Highlighter size={30} strokeWidth={1.25} aria-hidden="true" /> :
              <NotebookPen size={30} strokeWidth={1.25} aria-hidden="true" />}
            <strong>{normalizedQuery || selectedTag ? "没有匹配的记录" : `还没有${tabs.find((item) => item.kind === tab)?.label}`}</strong>
            <p>{normalizedQuery || selectedTag ? "试试其他关键词或分类" : tab === "bookmark" ? "在书页上夹一枚丝带，下次从这里继续。" :
              tab === "note" ? "记下读书时的想法，随时回来查看。" :
              hasSelectableText ? "选中正文中的文字，保存值得回看的片段。" :
              "本书按原始页面展示，可在书签和笔记中保存页面位置。"}</p>
          </div>
        )}
        {visibleAnnotations.map((annotation) => {
          const isCurrent = compareLocations(annotation.location, location) === 0;
          const sourcePage = book.pages[annotation.location.index];
          const snippet = tab === "bookmark" && sourcePage?.kind === "text"
            ? sourcePage.text.slice(annotation.location.offset, annotation.location.offset + 100).trim()
            : "";
          return (
            <article className={`reader-annotation-card${isCurrent ? " is-current" : ""}`}
              key={annotation.id} data-color={annotation.color}>
              <button type="button" className="reader-annotation-jump" onClick={() => onJump(annotation.location)}
                aria-label={`跳转到${annotationLabel(annotation, book)}`}>
                {tab === "bookmark" && !annotation.quote && sourcePage?.kind !== "text" && (
                  <ReaderPagePreview book={book} location={annotation.location} className="reader-annotation-preview" />
                )}
                <span className="reader-annotation-card-content">
                  <span className="reader-annotation-card-title">{annotationLabel(annotation, book)}</span>
                  <span className="reader-annotation-card-meta">
                    {locationLabel(book, annotation.location)}
                    {annotation.createdAt ? ` · ${dateLabel(annotation.createdAt)}` : ""}
                    {isCurrent ? " · 当前" : ""}
                  </span>
                  {annotation.quote && <span className="reader-annotation-quote">“{annotation.quote}”</span>}
                  {!annotation.quote && snippet && <span className="reader-annotation-quote">{snippet}</span>}
                  {annotation.note && <span className="reader-annotation-note">{annotation.note}</span>}
                  {annotation.tag && <span className="reader-annotation-tag">{annotation.tag}</span>}
                </span>
              </button>
              <div className="reader-annotation-card-actions">
                <button type="button" title="编辑记录" aria-label="编辑记录" onClick={() => setDraft({ ...annotation })}>
                  <Pencil size={15} aria-hidden="true" />
                </button>
                <button type="button" title="删除记录" aria-label="删除记录" onClick={() => {
                  if (draft?.id === annotation.id) setDraft(null);
                  onRemove(annotation.id);
                }}>
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
