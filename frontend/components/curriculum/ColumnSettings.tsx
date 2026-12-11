"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Settings2 } from "lucide-react";
import {
  CURRICULUM_COLUMNS,
  type CurriculumColumnKey,
  type CurriculumColumnSettings,
} from "@/lib/useCurriculumColumns";

interface ColumnSettingsProps {
  settings: CurriculumColumnSettings;
  onChange: (next: CurriculumColumnSettings) => void;
}

const LABELS = Object.fromEntries(
  CURRICULUM_COLUMNS.map((column) => [column.key, column.label]),
) as Record<CurriculumColumnKey, string>;

export default function ColumnSettings({ settings, onChange }: ColumnSettingsProps) {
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

  const toggleVisible = (key: CurriculumColumnKey) => {
    const visible = settings.visible.includes(key)
      ? settings.visible.filter((current) => current !== key)
      : [...settings.visible, key];
    if (visible.length === 0) return;
    onChange({ ...settings, visible });
  };

  const move = (key: CurriculumColumnKey, direction: -1 | 1) => {
    const index = settings.order.indexOf(key);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= settings.order.length) return;
    const order = [...settings.order];
    [order[index], order[target]] = [order[target], order[index]];
    onChange({ ...settings, order });
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className={`flex items-center gap-2 rounded-lg border bg-white px-3 py-[7px] text-sm transition-colors ${
          open ? "border-[#3b82f6]" : "border-[#e5e7eb] hover:border-[#3b82f6]"
        }`}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Settings2 size={15} />
        <span>Настройки</span>
      </button>

      {open ? (
        <div className="absolute top-[calc(100%+6px)] right-0 z-30 min-w-[220px] rounded-lg border border-[#e5e7eb] bg-white p-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.12)]">
          {settings.order.map((key, index) => (
            <div
              key={key}
              className="flex items-center gap-1.5 rounded-md px-1.5 py-[5px] hover:bg-[#f9fafb]"
            >
              <label className="flex flex-1 cursor-pointer items-center gap-2 text-sm select-none">
                <input
                  type="checkbox"
                  className="h-4 w-4 cursor-pointer accent-[#3b82f6]"
                  checked={settings.visible.includes(key)}
                  onChange={() => toggleVisible(key)}
                />
                <span>{LABELS[key]}</span>
              </label>
              <button
                type="button"
                onClick={() => move(key, -1)}
                disabled={index === 0}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border border-[#e5e7eb] bg-white text-[#6b7280] hover:border-[#3b82f6] hover:text-[#3b82f6] disabled:cursor-default disabled:opacity-35"
                title="Выше"
              >
                <ChevronUp size={12} />
              </button>
              <button
                type="button"
                onClick={() => move(key, 1)}
                disabled={index === settings.order.length - 1}
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border border-[#e5e7eb] bg-white text-[#6b7280] hover:border-[#3b82f6] hover:text-[#3b82f6] disabled:cursor-default disabled:opacity-35"
                title="Ниже"
              >
                <ChevronDown size={12} />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
