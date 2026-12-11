"use client";

import { useDraggable } from "@dnd-kit/core";
import type { ScheduleEntry } from "@/types/schedule";
import { LESSON_TYPE_LABEL } from "@/types/schedule";

const TYPE_STYLES: Record<ScheduleEntry["lessonType"], string> = {
  LECTURE: "border-l-blue-500 bg-blue-50",
  PRACTICE: "border-l-green-500 bg-green-50",
  LAB: "border-l-purple-500 bg-purple-50",
};

function shortTeacher(entry: ScheduleEntry): string {
  const teacher = entry.teacher;
  const initials = [teacher.firstName, teacher.middleName]
    .filter(Boolean)
    .map((part) => `${part![0]}.`)
    .join(" ");
  return `${teacher.lastName}${initials ? ` ${initials}` : ""}`;
}

interface Props {
  entry: ScheduleEntry;
  editable: boolean;
  onEdit?: (entry: ScheduleEntry) => void;
  onDelete?: (entry: ScheduleEntry) => void;
}

export default function ScheduleCard({ entry, editable, onEdit, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, isDragging, transform } = useDraggable({
    id: `entry-${entry.id}`,
    data: { type: "entry", entryId: entry.id },
    disabled: !editable,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onDoubleClick={() => editable && onEdit?.(entry)}
      className={`group relative flex h-full min-h-[78px] select-none flex-col overflow-hidden rounded-md border border-gray-200 border-l-4 p-2 text-left shadow-sm transition ${
        TYPE_STYLES[entry.lessonType]
      } ${editable ? "cursor-grab active:cursor-grabbing" : ""} ${
        isDragging ? "opacity-40" : "opacity-100"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className="line-clamp-2 min-w-0 flex-1 break-words text-sm font-semibold leading-tight text-gray-900"
          title={entry.subject.name}
        >
          {entry.subject.name}
        </div>
        {entry.status === "DRAFT" && (
          <span className="shrink-0 rounded bg-yellow-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-yellow-800">
            черновик
          </span>
        )}
      </div>

      <div className="mt-1 line-clamp-2 min-w-0 break-words text-xs text-gray-600" title={shortTeacher(entry)}>
        {shortTeacher(entry)}
      </div>

      <div className="mt-auto flex items-end justify-between gap-2 pt-2">
        <span className="shrink-0 rounded bg-white/70 px-1.5 py-0.5 text-[11px] font-medium text-gray-700 ring-1 ring-gray-200">
          {LESSON_TYPE_LABEL[entry.lessonType]}
        </span>
        <span className="min-w-0 truncate text-right text-xs font-bold text-gray-800" title={`ауд. ${entry.room.number}`}>
          ауд. {entry.room.number}
        </span>
      </div>

      {editable && (
        <div className="absolute right-1 top-1 hidden gap-1 group-hover:flex">
          <button
            type="button"
            aria-label="Редактировать"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onEdit?.(entry);
            }}
            className="rounded bg-white/90 p-1 text-gray-500 shadow ring-1 ring-gray-200 hover:text-blue-600"
          >
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
              <path d="M13.586 3.586a2 2 0 1 1 2.828 2.828l-8.12 8.12a1 1 0 0 1-.47.263l-3 .75a.5.5 0 0 1-.606-.607l.75-3a1 1 0 0 1 .263-.47l8.355-8.884Z" />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Удалить"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              onDelete?.(entry);
            }}
            className="rounded bg-white/90 p-1 text-gray-500 shadow ring-1 ring-gray-200 hover:text-red-600"
          >
            <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor">
              <path d="M7 2a1 1 0 0 0-1 1v1H3.5a.5.5 0 0 0 0 1H4v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V5h.5a.5.5 0 0 0 0-1H14V3a1 1 0 0 0-1-1H7Zm1 2V3h4v1H8ZM5 5h10v10a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5Zm3 2a.5.5 0 0 0-.5.5v6a.5.5 0 0 0 1 0v-6A.5.5 0 0 0 8 7Zm4 0a.5.5 0 0 0-.5.5v6a.5.5 0 0 0 1 0v-6A.5.5 0 0 0 12 7Z" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
