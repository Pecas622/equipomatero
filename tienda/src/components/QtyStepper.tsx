"use client";

import { MinusIcon, PlusIcon } from "./icons";

export function QtyStepper({ value, max, onChange, small }: { value: number; max: number; onChange: (n: number) => void; small?: boolean }) {
  const h = small ? "h-9" : "h-12";
  return (
    <div className={`inline-flex ${h} items-center rounded-full border border-cafe/20 text-cafe`}>
      <button type="button" className={`grid ${h} w-10 place-items-center disabled:opacity-30`} onClick={() => onChange(value - 1)} disabled={value <= 1 && !small} aria-label="Restar uno">
        <MinusIcon />
      </button>
      <span className="w-6 text-center text-[15px] font-medium tabular-nums" aria-live="polite">{value}</span>
      <button type="button" className={`grid ${h} w-10 place-items-center disabled:opacity-30`} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Sumar uno">
        <PlusIcon />
      </button>
    </div>
  );
}
