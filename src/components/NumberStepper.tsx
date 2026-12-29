import { Minus, Plus } from "lucide-react";
import "./NumberStepper.css";

interface NumberStepperProps {
  id: string;
  min: number;
  max: number;
  value: string;
  /** Shown when the field is empty and used as the starting point for a step. */
  placeholder: number;
  onChange: (value: string) => void;
}

export function NumberStepper({ id, min, max, value, placeholder, onChange }: NumberStepperProps) {
  const number = value === "" ? placeholder : Number(value);
  const changeByOne = (direction: -1 | 1) => {
    const next = direction === 1 ? Math.floor(number) + 1 : Math.ceil(number) - 1;
    onChange(String(Math.min(max, Math.max(min, next))));
  };

  return (
    <div className="number-stepper">
      <button type="button" aria-label="减一" disabled={number <= min} onClick={() => changeByOne(-1)}>
        <Minus size={16} aria-hidden="true" />
      </button>
      <input id={id} type="number" inputMode="numeric" min={min} max={max} step={1}
        value={value} placeholder={String(placeholder)}
        onChange={(event) => onChange(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            if (event.key === "ArrowUp" && number < max) changeByOne(1);
            if (event.key === "ArrowDown" && number > min) changeByOne(-1);
          }
        }} />
      <button type="button" aria-label="加一" disabled={number >= max} onClick={() => changeByOne(1)}>
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
