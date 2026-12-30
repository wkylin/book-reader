import type { CSSProperties } from "react";
import { Check, Maximize, RotateCcw } from "lucide-react";
import { isImageBook, type BookMeta } from "@/domain/book";
import { READER_THEMES, type ReaderSettings } from "@/domain/reader";
import "@/features/reader/ReaderSettingsPanel.css";

type SettingsScope = "global" | "book";

interface ReaderSettingsPanelProps {
  book: BookMeta;
  mobile: boolean;
  settings: ReaderSettings;
  scope: SettingsScope;
  onScopeChange: (scope: SettingsScope) => void;
  onChange: (partial: Partial<ReaderSettings>) => void;
  onReset: () => void;
  onFullscreen: () => void;
}

function Segmented<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="reader-setting-field">
      <legend>{label}</legend>
      <div className="reader-setting-segments">
        {options.map((option) => (
          <button type="button" key={option.value} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function RangeSetting({ label, value, min, max, step = 1, display, onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="reader-setting-range">
      <span className="reader-setting-range-heading"><span>{label}</span><output>{display}</output></span>
      <input type="range" aria-label={label} aria-valuetext={display} min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.currentTarget.value))} />
    </label>
  );
}

function ToggleSetting({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button className="reader-setting-toggle" type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}>
      <span>{label}</span><span className="reader-setting-toggle-track" aria-hidden="true"><span /></span>
    </button>
  );
}

const themeNames = ["day", "warm", "sepia", "dark"] as const;
const modes = [{ value: "auto", label: "自动" }, { value: "single", label: "单页" }, { value: "double", label: "双页" }] as const;
const fonts = [{ value: "serif", label: "宋体" }, { value: "sans", label: "黑体" }, { value: "kai", label: "楷体" }] as const;
const alignments = [{ value: "left", label: "左对齐" }, { value: "justify", label: "两端对齐" }] as const;
const mediaFits = [{ value: "page", label: "适应页面" }, { value: "width", label: "适应宽度" }] as const;
const turns = [{ value: "rotate", label: "立体" }, { value: "fold", label: "柔性" }, { value: "slide", label: "滑动" }] as const;
const scopes = [{ value: "global", label: "全局默认" }, { value: "book", label: "仅此书" }] as const;

export function ReaderSettingsPanel({ book, mobile, settings, scope, onScopeChange, onChange, onReset, onFullscreen }: ReaderSettingsPanelProps) {
  const fixedMedia = book.format === "pdf" || isImageBook(book);
  const hasText = book.pages.some((page) => page.kind === "text");
  const change = <Key extends keyof ReaderSettings>(key: Key, value: ReaderSettings[Key]) => {
    onChange({ [key]: value } as Pick<ReaderSettings, Key>);
  };
  const themes = (
    <section className="reader-setting-section">
      <h3>阅读氛围</h3>
      <div className="reader-theme-options">
        {themeNames.map((name) => {
          const theme = READER_THEMES[name];
          return (
            <button type="button" className="reader-theme-option" key={name} aria-pressed={settings.theme === name} onClick={() => change("theme", name)}>
              <span className="reader-theme-preview" style={{
                "--preview-desk": theme.bg, "--preview-paper": theme.paper, "--preview-ink": theme.paperText,
              } as CSSProperties} aria-hidden="true">
                <span className="reader-theme-mini-book">
                  <span>书</span><span><i /><i /><i /></span>
                </span>
              </span>
              <span className="reader-theme-caption"><span>{theme.label}</span>{settings.theme === name && <Check size={14} aria-hidden="true" />}</span>
              <small>{theme.description}</small>
            </button>
          );
        })}
      </div>
      {fixedMedia && <p className="reader-setting-hint">保留原始页面色彩，主题应用于纸面与阅读环境。</p>}
    </section>
  );
  const displayMode = (
    <Segmented label="显示方式" options={modes} value={settings.mode} onChange={(value) => change("mode", value)} />
  );
  const fontChoice = (
    <Segmented label="正文字体" options={fonts} value={settings.fontFamily} onChange={(value) => change("fontFamily", value)} />
  );
  const bindingControls = (
    <>
      <Segmented label="翻页样式" options={turns} value={settings.turnStyle} onChange={(value) => change("turnStyle", value)} />
      <RangeSetting label="书本倾角" value={settings.tilt} min={0} max={36} display={`${Math.round(settings.tilt)}°`} onChange={(value) => change("tilt", value)} />
      <RangeSetting label="纸张曲面" value={settings.curvature} min={0} max={1} step={0.05} display={`${Math.round(settings.curvature * 100)}%`} onChange={(value) => change("curvature", value)} />
      <RangeSetting label="中缝阴影" value={settings.gutterDepth} min={0} max={1} step={0.05} display={`${Math.round(settings.gutterDepth * 100)}%`} onChange={(value) => change("gutterDepth", value)} />
      <ToggleSetting label="翻页音效" checked={settings.sound} onChange={(value) => change("sound", value)} />
      <ToggleSetting label="减少动画" checked={settings.reducedMotion} onChange={(value) => change("reducedMotion", value)} />
    </>
  );
  return (
    <div className="reader-settings-panel-content">
      <Segmented label="设置范围" options={scopes} value={scope} onChange={onScopeChange} />
      {scope === "global" && book.readingSettings && Object.keys(book.readingSettings).length > 0 &&
        <p className="reader-setting-hint">本书使用独立偏好。切换到「仅此书」可直接预览与调整。</p>}
      {!mobile && themes}
      <section className="reader-setting-section">
        <h3>书页布局</h3>
        {!mobile && displayMode}
        {fixedMedia && <>
          <Segmented label="页面缩放" options={mediaFits} value={settings.mediaFit} onChange={(value) => change("mediaFit", value)} />
          <RangeSetting label="缩放比例" min={1} max={3} step={0.25} value={settings.zoom} display={`${Math.round(settings.zoom * 100)}%`} onChange={(value) => change("zoom", value)} />
          {settings.zoom > 1 && <p className="reader-setting-hint">拖动滚动区域浏览放大的页面，使用页码导航翻页。</p>}
        </>}
        {hasText && <>
          {!mobile && fontChoice}
          <div className="reader-type-ranges">
            <RangeSetting label="字号" value={settings.fontSize} min={12} max={32} display={`${settings.fontSize}px`} onChange={(value) => change("fontSize", value)} />
            <RangeSetting label="行间距" value={settings.lineHeight} min={1.2} max={2.5} step={0.05} display={settings.lineHeight.toFixed(2)} onChange={(value) => change("lineHeight", value)} />
          </div>
          {mobile && fontChoice}
          <RangeSetting label="段间距" value={settings.paragraphSpacing} min={0} max={32} step={2} display={`${settings.paragraphSpacing}px`} onChange={(value) => change("paragraphSpacing", value)} />
          <RangeSetting label="纸张留白" value={settings.pageMargin} min={8} max={60} step={2} display={`${settings.pageMargin}px`} onChange={(value) => change("pageMargin", value)} />
          <Segmented label="排版" options={alignments} value={settings.alignment} onChange={(value) => change("alignment", value)} />
        </>}
        {mobile && displayMode}
      </section>
      {mobile && themes}
      {mobile ? (
        <details className="reader-setting-disclosure">
          <summary>装帧与翻页</summary>
          <div>{bindingControls}</div>
        </details>
      ) : (
        <section className="reader-setting-section">
          <h3>装帧与翻页</h3>
          {bindingControls}
        </section>
      )}
      <section className="reader-setting-section">
        <h3>专注阅读</h3>
        <ToggleSetting label="隐藏阅读工具栏" checked={settings.focusMode} onChange={(value) => change("focusMode", value)} />
        <button className="reader-setting-action" type="button" onClick={onFullscreen}><Maximize size={16} aria-hidden="true" /> 切换全屏</button>
      </section>
      <button className="reader-setting-reset" type="button" onClick={onReset}><RotateCcw size={15} aria-hidden="true" /> 恢复{scope === "book" ? "全局默认" : "初始设置"}</button>
    </div>
  );
}
