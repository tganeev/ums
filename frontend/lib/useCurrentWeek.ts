"use client";

import { useSyncExternalStore } from "react";
import { getWeekStart } from "@/lib/date";

function subscribe(callback: () => void) {
  const interval = setInterval(callback, 60_000);
  return () => clearInterval(interval);
}

function getSnapshot() {
  return getWeekStart();
}

function getServerSnapshot() {
  return "";
}

export function useCurrentWeek(): string {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
