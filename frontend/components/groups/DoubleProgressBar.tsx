"use client";

import type { GroupProgressPeriod } from "@/types/groups";

interface DoubleProgressBarProps {
  period: GroupProgressPeriod | null;
  showPercent?: boolean;
  size?: "sm" | "lg";
  emptyLabel?: string;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export default function DoubleProgressBar({
  period,
  showPercent = true,
  size = "sm",
  emptyLabel = "—",
}: DoubleProgressBarProps) {
  if (!period) {
    return <span className="text-xs text-[#9ca3af]">{emptyLabel}</span>;
  }

  const title = `План: ${period.plannedHours} ч. · Факт: ${period.actualHours} ч. · Всего по плану: ${period.totalPlanHours} ч.`;

  return (
    <div className="flex min-w-[120px] items-center gap-2">
      <div
        className={`relative flex-1 overflow-hidden rounded-full border border-[#e5e7eb] bg-[#f3f4f6] ${
          size === "lg" ? "h-2.5" : "h-2"
        }`}
        title={title}
      >
        <span
          className="absolute inset-y-0 left-0 bg-[#3b82f6]"
          style={{ width: `${clamp(period.plannedPercent)}%` }}
        />
        <span
          className="absolute inset-y-0 left-0 bg-[#10b981]"
          style={{ width: `${clamp(period.actualPercent)}%` }}
        />
      </div>
      {showPercent ? (
        <span className="min-w-[38px] text-right text-xs tabular-nums text-[#1f2937]">
          {period.executionPercent}%
        </span>
      ) : null}
    </div>
  );
}
