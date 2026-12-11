import { addDays, format, parseISO, startOfWeek } from "date-fns";

export const WEEK_DAYS = [
  { label: "Пн", short: "Пн" },
  { label: "Вт", short: "Вт" },
  { label: "Ср", short: "Ср" },
  { label: "Чт", short: "Чт" },
  { label: "Пт", short: "Пт" },
  { label: "Сб", short: "Сб" },
];

export function getWeekStart(date: Date = new Date()): string {
  return format(startOfWeek(date, { weekStartsOn: 1 }), "yyyy-MM-dd");
}

export function shiftWeek(weekStart: string, days: number): string {
  return format(addDays(parseISO(weekStart), days), "yyyy-MM-dd");
}

export function getWeekDates(weekStart: string): string[] {
  return WEEK_DAYS.map((_, index) =>
    format(addDays(parseISO(weekStart), index), "yyyy-MM-dd")
  );
}

export function formatWeekRange(weekStart: string): string {
  if (!weekStart) return "—";
  const start = parseISO(weekStart);
  const end = addDays(start, 5);
  return `${format(start, "dd.MM.yyyy")} — ${format(end, "dd.MM.yyyy")}`;
}

export function formatDayShort(date: string): string {
  return format(parseISO(date), "dd.MM");
}

export function formatTimeRange(startTime: string, endTime: string): string {
  return `${startTime.slice(0, 5)}–${endTime.slice(0, 5)}`;
}
