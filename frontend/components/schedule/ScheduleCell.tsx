"use client";

import { useDroppable } from "@dnd-kit/core";
import type { ScheduleEntry, TimeSlot } from "@/types/schedule";
import ScheduleCard from "./ScheduleCard";

interface Props {
  date: string;
  timeSlot: TimeSlot;
  entries: ScheduleEntry[];
  editable: boolean;
  conflictKey?: string | null;
  onAdd: (date: string, timeSlot: TimeSlot) => void;
  onEdit?: (entry: ScheduleEntry) => void;
  onDelete?: (entry: ScheduleEntry) => void;
}

export default function ScheduleCell({
  date,
  timeSlot,
  entries,
  editable,
  conflictKey,
  onAdd,
  onEdit,
  onDelete,
}: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: `cell-${date}-${timeSlot.id}`,
    data: { type: "cell", date, timeSlotId: timeSlot.id, pairNumber: timeSlot.pairNumber },
    disabled: !editable,
  });

  const isConflict = conflictKey === `${date}-${timeSlot.id}`;

  return (
    <div
      ref={setNodeRef}
      onClick={() => {
        if (editable && entries.length === 0) onAdd(date, timeSlot);
      }}
      className={`min-h-[96px] border-b border-r border-gray-200 p-1.5 transition ${
        editable && entries.length === 0 ? "cursor-pointer hover:bg-blue-50/60" : ""
      } ${isOver ? "bg-blue-100 ring-2 ring-inset ring-blue-400" : ""} ${
        isConflict ? "bg-red-100 ring-2 ring-inset ring-red-400" : ""
      }`}
    >
      {entries.length > 0 ? (
        <div className="flex h-full flex-col gap-1">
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
        <div className="flex h-full min-h-[80px] items-center justify-center text-2xl font-light text-gray-300">
          +
        </div>
      ) : null}
    </div>
  );
}
