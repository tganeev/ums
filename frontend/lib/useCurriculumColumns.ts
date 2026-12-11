"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

export const CURRICULUM_COLUMNS = [
  { key: "index", label: "Индекс" },
  { key: "subject", label: "Дисциплина" },
  { key: "department", label: "Кафедра" },
  { key: "module", label: "Модуль" },
  { key: "credits", label: "З.е." },
  { key: "totalHours", label: "Всего часов" },
  { key: "lectureHours", label: "Лекции" },
  { key: "practiceHours", label: "Практика" },
  { key: "selfStudyHours", label: "Самост." },
  { key: "controlHours", label: "Контроль" },
  { key: "assessmentForm", label: "Форма контроля" },
] as const;

export type CurriculumColumnKey = (typeof CURRICULUM_COLUMNS)[number]["key"];

export interface CurriculumColumnSettings {
  order: CurriculumColumnKey[];
  visible: CurriculumColumnKey[];
}

const STORAGE_KEY = "curriculum-column-settings";
const SETTINGS_EVENT = "curriculum-column-settings-change";
const ALL_KEYS = CURRICULUM_COLUMNS.map((column) => column.key);

function isColumnKey(value: string): value is CurriculumColumnKey {
  return ALL_KEYS.includes(value as CurriculumColumnKey);
}

function defaultSettings(): CurriculumColumnSettings {
  return { order: [...ALL_KEYS], visible: [...ALL_KEYS] };
}

function parseSettings(raw: string): CurriculumColumnSettings {
  if (!raw) return defaultSettings();
  try {
    const parsed = JSON.parse(raw) as {
      order?: unknown;
      visible?: unknown;
    };
    const order = Array.isArray(parsed.order)
      ? parsed.order.filter((value): value is CurriculumColumnKey => typeof value === "string" && isColumnKey(value))
      : [];
    for (const key of ALL_KEYS) {
      if (!order.includes(key)) order.push(key);
    }
    const visible = Array.isArray(parsed.visible)
      ? parsed.visible.filter((value): value is CurriculumColumnKey => typeof value === "string" && isColumnKey(value))
      : [];
    return {
      order,
      visible: visible.length > 0 ? visible : [...order],
    };
  } catch {
    return defaultSettings();
  }
}

function subscribe(callback: () => void): () => void {
  window.addEventListener(SETTINGS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SETTINGS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getServerSnapshot(): string {
  return "";
}

export function useCurriculumColumns() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const settings = useMemo(() => parseSettings(raw), [raw]);

  const setSettings = useCallback((next: CurriculumColumnSettings) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // localStorage may be unavailable
    }
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  }, []);

  return [settings, setSettings] as const;
}
