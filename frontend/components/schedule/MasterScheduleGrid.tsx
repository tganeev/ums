"use client";

import { useDroppable } from "@dnd-kit/core";
import type { Group, ScheduleEntry, TimeSlot } from "@/types/schedule";
import { getWeekDates, formatTimeRange, WEEK_DAYS } from "@/lib/date";
import ScheduleCard from "./ScheduleCard";
import DragScrollContainer from "./DragScrollContainer";

interface Props {
  weekStart: string;
  timeSlots: TimeSlot[];
  groups: Group[];
  entries: ScheduleEntry[];
  editable?: boolean;
  conflictKey?: string | null;
  onAdd?: (date: string, timeSlot: TimeSlot, group: Group) => void;
  onEdit?: (entry: ScheduleEntry) => void;
  onDelete?: (entry: ScheduleEntry) => void;
}

function MasterCell({
  date,
  timeSlot,
  group,
  entries,
  editable,
  conflictKey,
  onAdd,
  onEdit,
  onDelete,
}: {
  date: string;
  timeSlot: TimeSlot;
  group: Group;
  entries: ScheduleEntry[];
  editable: boolean;
  conflictKey?: string | null;
  onAdd?: (date: string, timeSlot: TimeSlot, group: Group) => void;
  onEdit?: (entry: ScheduleEntry) => void;
  onDelete?: (entry: ScheduleEntry) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `cell-${date}-${timeSlot.id}-${group.id}`,
    data: {
      type: "cell",
      date,
      timeSlotId: timeSlot.id,
      pairNumber: timeSlot.pairNumber,
      groupId: group.id,
    },
    disabled: !editable,
  });

  const isConflict = conflictKey === `${date}-${timeSlot.id}-${group.id}`;

  return (
    <td
      ref={setNodeRef}
      onClick={() => {
        if (editable && entries.length === 0) onAdd?.(date, timeSlot, group);
      }}
      className={`border-b border-r border-gray-200 px-2 py-2 align-top transition last:border-r-0 ${
        editable && entries.length === 0 ? "cursor-pointer hover:bg-blue-50/60" : ""
      } ${isOver ? "bg-blue-100 ring-2 ring-inset ring-blue-400" : ""} ${
        isConflict ? "bg-red-100 ring-2 ring-inset ring-red-400" : ""
      }`}
    >
      {entries.length > 0 ? (
        <div className="flex flex-col gap-2">
          {entries.map((entry) => (
            <ScheduleCard
              key={entry.id}
              entry={entry}
              editable={editable}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      ) : editable ? (
        <div className="flex h-16 items-center justify-center text-2xl font-light text-gray-300">
          +
        </div>
      ) : (
        <div className="h-16" />
      )}
    </td>
  );
}

export default function MasterScheduleGrid({
  weekStart,
  timeSlots,
  groups,
  entries,
  editable = false,
  conflictKey,
  onAdd,
  onEdit,
  onDelete,
}: Props) {
  const dates = getWeekDates(weekStart);
  const minTableWidth = Math.max(1100, 190 + groups.length * 170);

  const entriesByKey = new Map<string, ScheduleEntry[]>();
  for (const entry of entries) {
    const key = `${entry.date}|${entry.timeSlot.id}|${entry.group.id}`;
    const bucket = entriesByKey.get(key) ?? [];
    bucket.push(entry);
    entriesByKey.set(key, bucket);
  }

  return (
    <DragScrollContainer className="rounded-lg border border-gray-300 bg-white shadow-sm">
      <table
        className="w-full table-fixed border-collapse text-sm"
        style={{ minWidth: minTableWidth }}
      >
        <thead data-drag-scroll-handle className="cursor-grab active:cursor-grabbing">
          <tr>
            <th className="sticky left-0 top-0 z-30 w-[100px] min-w-[100px] whitespace-nowrap border-b border-r border-gray-300 bg-gray-100 px-2 py-3 text-left text-xs font-semibold text-gray-700">
              День / Дата
            </th>
            <th className="sticky left-[100px] top-0 z-30 w-[90px] min-w-[90px] whitespace-nowrap border-b border-r border-gray-300 bg-gray-100 px-2 py-3 text-left text-xs font-semibold text-gray-700">
              Пара
            </th>
            {groups.map((group) => (
              <th
                key={group.id}
                className="sticky top-0 z-20 min-w-[170px] border-b border-r border-gray-300 bg-gray-100 px-2 py-3 text-left text-xs font-semibold text-gray-700 last:border-r-0"
              >
                <div>{group.name}</div>
                <div className="mt-0.5 font-normal text-gray-500">{group.faculty}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dates.map((date, dayIndex) =>
            timeSlots.map((slot, slotIndex) => {
              const dayLabel = WEEK_DAYS[dayIndex]?.label ?? "";
              const dateLabel = new Date(`${date}T00:00:00`).toLocaleDateString("ru-RU", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              });
              return (
                <tr key={`${date}-${slot.id}`}>
                  {slotIndex === 0 ? (
                    <td
                      rowSpan={timeSlots.length || 1}
                      className="sticky left-0 z-10 w-[100px] min-w-[100px] border-b border-r border-gray-300 bg-gray-50 px-2 py-3 align-top text-xs font-semibold text-gray-700"
                    >
                      <div className="uppercase">{dayLabel}</div>
                      <div className="mt-1 text-gray-500">{dateLabel}</div>
                    </td>
                  ) : null}
                  <td className="sticky left-[100px] z-10 w-[90px] min-w-[90px] border-b border-r border-gray-300 bg-white px-2 py-3 align-top text-xs text-gray-700">
                    <div className="font-semibold">{slot.pairNumber}.</div>
                    <div className="text-gray-500">
                      {formatTimeRange(slot.startTime, slot.endTime)}
                    </div>
                  </td>
                  {groups.map((group) => (
                    <MasterCell
                      key={group.id}
                      date={date}
                      timeSlot={slot}
                      group={group}
                      entries={entriesByKey.get(`${date}|${slot.id}|${group.id}`) ?? []}
                      editable={editable}
                      conflictKey={conflictKey}
                      onAdd={onAdd}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </DragScrollContainer>
  );
}
