import type { CSSProperties } from "react";
import { Check, Maximize, Minimize2, RotateCcw } from "lucide-react";
import { isImageBook, type BookMeta } from "@/domain/book";
import { READER_THEMES, type ReaderSettings } from "@/domain/reader";
import "@/features/reader/ReaderSettingsExtra.css";

export type SettingsScope = "global" | "book";

interface ReaderSettingsExtraProps {
  book: BookMeta;
  settings: ReaderSettings;
  scope: SettingsScope;
  fullscreen: boolean;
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

const themeNames = ["day", "warm", "sepia", "dark"] as const;
const modes = [{ value: "auto", label: "自动" }, { value: "single", label: "单页" }, { value: "double", label: "双页" }] as const;
const mediaFits = [{ value: "page", label: "适应页面" }, { value: "width", label: "适应宽度" }] as const;
const scopes = [{ value: "global", label: "全局默认" }, { value: "book", label: "仅此书" }] as const;

export function ReaderSettingsExtra({ book, settings, scope, fullscreen, onScopeChange, onChange, onReset, onFullscreen }: ReaderSettingsExtraProps) {
  const fixedMedia = book.format === "pdf" || isImageBook(book);
  const hasBookOverrides = Boolean(book.readingSettings && Object.keys(book.readingSettings).length > 0);
  const change = <Key extends keyof ReaderSettings>(key: Key, value: ReaderSettings[Key]) => {
    onChange({ [key]: value } as Pick<ReaderSettings, Key>);
  };
  return (
    <div className="reader-settings-panel-content">
      <Segmented label="设置范围" options={scopes} value={scope} onChange={onScopeChange} />
      {scope === "global" && hasBookOverrides &&
        <p className="reader-setting-hint">本书有独立偏好；在全局范围修改时会同时清除对应书级覆盖，让本书跟随新的全局值。</p>}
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
      <section className="reader-setting-section">
        <h3>书页布局</h3>
        <Segmented label="显示方式" options={modes} value={settings.mode} onChange={(value) => change("mode", value)} />
        {fixedMedia && <>
          <Segmented label="页面缩放" options={mediaFits} value={settings.mediaFit} onChange={(value) => change("mediaFit", value)} />
          <RangeSetting label="缩放比例" min={1} max={3} step={0.25} value={settings.zoom} display={`${Math.round(settings.zoom * 100)}%`} onChange={(value) => change("zoom", value)} />
          {settings.zoom > 1 && <p className="reader-setting-hint">拖动滚动区域浏览放大的页面，使用页码导航翻页。</p>}
        </>}
      </section>
      <section className="reader-setting-section">
        <h3>显示与全屏</h3>
        <button className="reader-setting-action" type="button" onClick={onFullscreen}>
          {fullscreen ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize size={16} aria-hidden="true" />}
          {fullscreen ? "退出全屏" : "切换全屏"}
        </button>
      </section>
      <button className="reader-setting-reset" type="button" onClick={onReset}><RotateCcw size={15} aria-hidden="true" /> 恢复{scope === "book" ? "全局默认" : "初始设置"}</button>
    </div>
  );
}
