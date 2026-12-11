"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import { ApiError } from "@/lib/api";
import type {
  Group,
  LessonType,
  Room,
  ScheduleEntry,
  ScheduleEntryPayload,
  Subject,
  Teacher,
  TimeSlot,
} from "@/types/schedule";
import { formatTimeRange } from "@/lib/date";

export interface EntryModalState {
  date: string;
  timeSlotId: string;
  groupId?: string;
  subjectId?: string;
  teacherId?: string;
  roomId?: string;
  entry?: ScheduleEntry;
}

interface Props {
  state: EntryModalState | null;
  group?: Group;
  subjects: Subject[];
  teachers: Teacher[];
  rooms: Room[];
  timeSlots: TimeSlot[];
  onClose: () => void;
  onSave: (payload: ScheduleEntryPayload) => Promise<void>;
}

const LESSON_TYPES: { value: LessonType; label: string }[] = [
  { value: "LECTURE", label: "ЛК" },
  { value: "PRACTICE", label: "ПЗ" },
  { value: "LAB", label: "ЛБ" },
];

export default function EntryModal({
  state,
  group,
  subjects,
  teachers,
  rooms,
  timeSlots,
  onClose,
  onSave,
}: Props) {
  const [subjectId, setSubjectId] = useState(
    state?.entry?.subject.id ?? state?.subjectId ?? ""
  );
  const [teacherId, setTeacherId] = useState(
    state?.entry?.teacher.id ?? state?.teacherId ?? ""
  );
  const [roomId, setRoomId] = useState(state?.entry?.room.id ?? state?.roomId ?? "");
  const [lessonType, setLessonType] = useState<LessonType>(
    state?.entry?.lessonType ?? "PRACTICE"
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!state) return null;

  const isEdit = Boolean(state.entry);
  const slot = timeSlots.find((item) => item.id === state.timeSlotId);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!group) return;

    if (!subjectId || !teacherId || !roomId) {
      setError("Выберите дисциплину, преподавателя и аудиторию");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await onSave({
        date: state.date,
        timeSlotId: state.timeSlotId,
        groupId: group.id,
        subjectId,
        teacherId,
        roomId,
        lessonType,
        status: state.entry?.status ?? "DRAFT",
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.conflicts.length > 0 ? err.conflicts.join("; ") : err.message);
      } else {
        setError("Не удалось сохранить пару");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {isEdit ? "Редактировать пару" : "Добавить пару"}
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              {group?.name} · {format(parseISO(state.date), "dd.MM.yyyy")}
              {slot &&
                ` · ${slot.pairNumber}-я пара (${formatTimeRange(slot.startTime, slot.endTime)})`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-2xl leading-none text-gray-400 hover:text-gray-700"
            aria-label="Закрыть"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Дисциплина
            </label>
            <select
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="">— выберите —</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Преподаватель
            </label>
            <select
              value={teacherId}
              onChange={(event) => setTeacherId(event.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="">— выберите —</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.lastName} {teacher.firstName} {teacher.middleName ?? ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Аудитория
            </label>
            <select
              value={roomId}
              onChange={(event) => setRoomId(event.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="">— выберите —</option>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.number}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="mb-1 block text-sm font-medium text-gray-700">
              Тип занятия
            </span>
            <div className="flex gap-4">
              {LESSON_TYPES.map((type) => (
                <label
                  key={type.value}
                  className="flex items-center gap-2 text-sm text-gray-700"
                >
                  <input
                    type="radio"
                    name="lessonType"
                    value={type.value}
                    checked={lessonType === type.value}
                    onChange={() => setLessonType(type.value)}
                  />
                  {type.label}
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? "Сохранение…" : "Сохранить"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
