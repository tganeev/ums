"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

export interface ColumnDefinition<T extends string> {
  key: T;
  label: string;
}

export interface ColumnSettings<T extends string> {
  order: T[];
  visible: T[];
}

function defaultSettings<T extends string>(allKeys: T[]): ColumnSettings<T> {
  return { order: [...allKeys], visible: [...allKeys] };
}

function parseSettings<T extends string>(raw: string, allKeys: T[]): ColumnSettings<T> {
  if (!raw) return defaultSettings(allKeys);
  try {
    const parsed = JSON.parse(raw) as { order?: unknown; visible?: unknown };
    const order = Array.isArray(parsed.order)
      ? parsed.order.filter((value): value is T =>
          typeof value === "string" && allKeys.includes(value as T),
        )
      : [];
    for (const key of allKeys) {
      if (!order.includes(key)) order.push(key);
    }
    const visible = Array.isArray(parsed.visible)
      ? parsed.visible.filter((value): value is T =>
          typeof value === "string" && allKeys.includes(value as T),
        )
      : [];
    return {
      order,
      visible: visible.length > 0 ? visible : [...order],
    };
  } catch {
    return defaultSettings(allKeys);
  }
}

function getServerSnapshot(): string {
  return "";
}

export function useColumnSettings<T extends string>(
  storageKey: string,
  columns: readonly ColumnDefinition<T>[],
) {
  const allKeys = useMemo(() => columns.map((column) => column.key), [columns]);

  const subscribe = useCallback(
    (callback: () => void) => {
      const eventName = `${storageKey}-change`;
      const handleStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === storageKey) callback();
      };
      window.addEventListener(eventName, callback);
      window.addEventListener("storage", handleStorage);
      return () => {
        window.removeEventListener(eventName, callback);
        window.removeEventListener("storage", handleStorage);
      };
    },
    [storageKey],
  );

  const getSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(storageKey) ?? "";
    } catch {
      return "";
    }
  }, [storageKey]);

  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const settings = useMemo(() => parseSettings(raw, allKeys), [raw, allKeys]);

  const setSettings = useCallback(
    (next: ColumnSettings<T>) => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // localStorage may be unavailable
      }
      window.dispatchEvent(new Event(`${storageKey}-change`));
    },
    [storageKey],
  );

  return [settings, setSettings] as const;
}
