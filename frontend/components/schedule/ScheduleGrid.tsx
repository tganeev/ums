"use client";

import type { ScheduleEntry, TimeSlot } from "@/types/schedule";
import { formatDayShort, formatTimeRange, getWeekDates, WEEK_DAYS } from "@/lib/date";
import ScheduleCell from "./ScheduleCell";
import DragScrollContainer from "./DragScrollContainer";

interface Props {
  weekStart: string;
  timeSlots: TimeSlot[];
  entries: ScheduleEntry[];
  editable: boolean;
  conflictKey?: string | null;
  onAdd: (date: string, timeSlot: TimeSlot) => void;
  onEdit?: (entry: ScheduleEntry) => void;
  onDelete?: (entry: ScheduleEntry) => void;
}

export default function ScheduleGrid({
  weekStart,
  timeSlots,
  entries,
  editable,
  conflictKey,
  onAdd,
  onEdit,
  onDelete,
}: Props) {
  const dates = getWeekDates(weekStart);

  return (
    <DragScrollContainer className="rounded-lg border border-gray-300 bg-white shadow-sm">
      <div
        className="min-w-[980px]"
        style={{ display: "grid", gridTemplateColumns: "94px repeat(6, minmax(150px, 1fr))" }}
      >
        <div
          data-drag-scroll-handle
          className="cursor-grab border-b border-r border-gray-300 bg-gray-100 px-2 py-3 text-xs font-semibold text-gray-600 active:cursor-grabbing"
        >
          Пара / День
        </div>
        {WEEK_DAYS.map((day, index) => (
          <div
            key={day.label}
            data-drag-scroll-handle
            className="cursor-grab border-b border-r border-gray-300 bg-gray-100 px-2 py-2 text-center last:border-r-0 active:cursor-grabbing"
          >
            <div className="text-sm font-bold text-gray-800">{day.label}</div>
            <div className="text-[11px] text-gray-500">{formatDayShort(dates[index])}</div>
          </div>
        ))}

        {timeSlots.map((slot) => (
          <div key={slot.id} className="contents">
            <div className="flex flex-col items-center justify-center border-b border-r border-gray-300 bg-gray-50 px-2 py-2 text-center">
              <span className="text-sm font-bold text-gray-800">{slot.pairNumber}</span>
              <span className="mt-1 text-[10px] leading-tight text-gray-500">
                {formatTimeRange(slot.startTime, slot.endTime)}
              </span>
            </div>
            {dates.map((date) => {
              const cellEntries = entries.filter(
                (entry) => entry.date === date && entry.timeSlot?.id === slot.id
              );
              return (
                <ScheduleCell
                  key={`${date}-${slot.id}`}
                  date={date}
                  timeSlot={slot}
                  entries={cellEntries}
                  editable={editable}
                  conflictKey={conflictKey}
                  onAdd={onAdd}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              );
            })}
          </div>
        ))}
      </div>
    </DragScrollContainer>
  );
}
