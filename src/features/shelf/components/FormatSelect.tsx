import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";
import "@/features/shelf/components/FormatSelect.css";

interface FormatSelectProps {
  value: string;
  formats: string[];
  onChange: (value: string) => void;
}

/** A select-only combobox for the library's available file formats. */
export function FormatSelect({ value, formats, onChange }: FormatSelectProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const options = ["all", ...formats.filter((format) => format !== "all")];
  const selectedIndex = Math.max(0, options.indexOf(value));
  const label = (option: string) => option === "all" ? "全部格式" : option.toUpperCase();

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    document.getElementById(`${listId}-${Math.min(activeIndex, options.length - 1)}`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, listId, open, options.length]);

  const show = () => {
    setActiveIndex(selectedIndex);
    setOpen(true);
  };

  const choose = (index: number) => {
    const next = options[index];
    if (next !== undefined) onChange(next);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Tab") {
      setOpen(false);
      return;
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        show();
      } else {
        const delta = event.key === "ArrowDown" ? 1 : -1;
        setActiveIndex((index) => (index + delta + options.length) % options.length);
      }
      return;
    }
    if (open && (event.key === "Home" || event.key === "End")) {
      event.preventDefault();
      setActiveIndex(event.key === "Home" ? 0 : options.length - 1);
      return;
    }
    if (open && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      choose(Math.min(activeIndex, options.length - 1));
    }
  };

  return (
    <div className="format-select" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="format-select-trigger"
        role="combobox"
        aria-label="筛选格式"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${Math.min(activeIndex, options.length - 1)}` : undefined}
        aria-haspopup="listbox"
        onClick={() => open ? setOpen(false) : show()}
        onKeyDown={handleKeyDown}
      >
        <span>{label(options[selectedIndex])}</span>
        <ChevronDown size={16} className="format-select-chevron" aria-hidden="true" />
      </button>
      {open && (
        <div id={listId} role="listbox" aria-label="书籍格式" className="format-select-menu">
          {options.map((option, index) => (
            <div
              key={option}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={option === value}
              className={`format-select-option${index === activeIndex ? " is-active" : ""}`}
              onMouseEnter={() => setActiveIndex(index)}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              <span>{label(option)}</span>
              {option === value && <Check size={15} aria-hidden="true" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
