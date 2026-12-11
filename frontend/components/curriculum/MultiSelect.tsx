"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface MultiSelectProps {
  label: string;
  options: MultiSelectOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  align?: "left" | "right";
  emptyText?: string;
  className?: string;
}

export default function MultiSelect({
  label,
  options,
  selected,
  onChange,
  align = "left",
  emptyText = "не выбрано",
  className = "",
}: MultiSelectProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const selectedLabels = selected
    .map((value) => options.find((option) => option.value === value)?.label)
    .filter((value): value is string => Boolean(value));

  const buttonLabel =
    selectedLabels.length === 0
      ? `${label}: ${emptyText}`
      : selectedLabels.length === 1
        ? `${label}: ${selectedLabels[0]}`
        : `${label}: выбрано ${selectedLabels.length}`;

  const toggle = (value: string) => {
    onChange(
      selected.includes(value)
        ? selected.filter((current) => current !== value)
        : [...selected, value],
    );
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`flex w-full min-w-[140px] items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-sm transition-colors ${
          open ? "border-[#3b82f6]" : "border-[#e5e7eb] hover:border-[#3b82f6]"
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="truncate">{buttonLabel}</span>
        <ChevronDown
          size={14}
          className={`shrink-0 text-[#6b7280] transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div
          className={`absolute top-[calc(100%+6px)] z-30 max-h-[300px] min-w-[180px] overflow-y-auto rounded-lg border border-[#e5e7eb] bg-white p-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.12)] ${
            align === "right" ? "right-0" : "left-0"
          }`}
          role="listbox"
          aria-multiselectable="true"
        >
          {options.length === 0 ? (
            <div className="px-2.5 py-2 text-[13px] text-[#6b7280]">
              Нет доступных значений
            </div>
          ) : (
            options.map((option) => {
              const checked = selected.includes(option.value);
              return (
                <label
                  key={option.value}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-[7px] text-sm select-none hover:bg-[#f9fafb]"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? "border-[#3b82f6] bg-[#3b82f6] text-white"
                        : "border-[#d1d5db] bg-white"
                    }`}
                    aria-hidden
                  >
                    {checked ? <Check size={11} strokeWidth={3} /> : null}
                  </span>
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={() => toggle(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}
