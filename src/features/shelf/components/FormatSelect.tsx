import { Select } from "@/components/Select";

interface FormatSelectProps {
  value: string;
  formats: string[];
  onChange: (value: string) => void;
}

export function FormatSelect({ value, formats, onChange }: FormatSelectProps) {
  const options = [
    { value: "all", label: "全部格式" },
    ...formats.filter(format => format !== "all").map(format => ({ value: format, label: format.toUpperCase() })),
  ];
  return <Select className="format-select" label="筛选格式" listLabel="书籍格式" value={value} options={options} onChange={onChange} />;
}
