import { useRef, useState } from "react";
import { FileUp } from "lucide-react";
import "@/features/shelf/components/BookFilePicker.css";

interface BookFilePickerProps {
  accept: string;
  disabled: boolean;
  onFile: (file: File) => void;
}

export function BookFilePicker({ accept, disabled, onFile }: BookFilePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState("");

  const chooseFile = (file?: File) => {
    if (!file || disabled) return;
    setFileName(file.name);
    onFile(file);
  };

  return (
    <div
      className={`book-file-picker${dragging && !disabled ? " book-file-picker--dragging" : ""}${disabled ? " book-file-picker--disabled" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        chooseFile(event.dataTransfer.files[0]);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled}
        tabIndex={-1}
        className="book-file-picker__input"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          // Reset immediately so selecting the same file again emits a change event.
          event.currentTarget.value = "";
          chooseFile(file);
        }}
      />
      <div className="book-file-picker__icon" aria-hidden="true"><FileUp size={20} /></div>
      <div className="book-file-picker__title">{dragging ? "松手，把它放进书房" : "将书放进书架"}</div>
      <p className="book-file-picker__hint">{dragging ? "文件只保存在这台设备" : "拖入文件，或从设备中选择"}</p>
      <button type="button" className="book-file-picker__button" disabled={disabled} onClick={() => inputRef.current?.click()}>
        选择文件
      </button>
      {fileName && <p className="book-file-picker__filename" title={fileName}>{fileName}</p>}
    </div>
  );
}
