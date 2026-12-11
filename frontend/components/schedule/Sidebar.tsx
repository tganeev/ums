"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useDraggable } from "@dnd-kit/core";
import type { Room, Subject, Teacher } from "@/types/schedule";

interface Props {
  subjects: Subject[];
  teachers: Teacher[];
  rooms: Room[];
  selectedSubjects: string[];
  selectedTeachers: string[];
  selectedRooms: string[];
  onToggleSubject: (id: string) => void;
  onToggleTeacher: (id: string) => void;
  onToggleRoom: (id: string) => void;
  onResetFilters: () => void;
}

function PaletteItem({
  id,
  data,
  title,
  subtitle,
  selected,
  onToggle,
}: {
  id: string;
  data: Record<string, string>;
  title: string;
  subtitle?: string;
  selected: boolean;
  onToggle: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id, data });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`flex cursor-grab items-start gap-2 rounded-md border px-2 py-2 text-left shadow-sm transition active:cursor-grabbing ${
        selected
          ? "border-blue-400 bg-blue-50"
          : "border-gray-200 bg-white hover:border-blue-300 hover:shadow"
      } ${isDragging ? "opacity-40" : ""}`}
    >
      <input
        type="checkbox"
        checked={selected}
        onChange={onToggle}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
        aria-label={`Фильтр: ${title}`}
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 text-blue-600 accent-blue-600"
      />
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-gray-800">{title}</div>
        {subtitle ? (
          <div className="mt-0.5 truncate text-[11px] text-gray-500">{subtitle}</div>
        ) : null}
      </div>
    </div>
  );
}

function FilterSection({
  title,
  placeholder,
  query,
  onQueryChange,
  selectedCount,
  children,
}: {
  title: string;
  placeholder: string;
  query: string;
  onQueryChange: (value: string) => void;
  selectedCount: number;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wide text-gray-500">{title}</h2>
        {selectedCount > 0 ? (
          <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
            выбрано: {selectedCount}
          </span>
        ) : null}
      </div>

      <div className="relative">
        <svg
          viewBox="0 0 20 20"
          className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-gray-400"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M9 3.5a5.5 5.5 0 1 0 3.4 9.84l3.63 3.63a.75.75 0 1 0 1.06-1.06l-3.63-3.63A5.5 5.5 0 0 0 9 3.5ZM5.5 9a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0Z"
            clipRule="evenodd"
          />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={placeholder}
          className="w-full rounded-md border border-gray-300 bg-white py-1.5 pl-8 pr-2 text-xs text-gray-700 outline-none focus:border-blue-500"
        />
      </div>

      <div className="flex h-[250px] flex-col gap-2 overflow-y-auto rounded-md border border-gray-200 bg-gray-50 p-2">
        {children}
      </div>
    </section>
  );
}

export default function Sidebar({
  subjects,
  teachers,
  rooms,
  selectedSubjects,
  selectedTeachers,
  selectedRooms,
  onToggleSubject,
  onToggleTeacher,
  onToggleRoom,
  onResetFilters,
}: Props) {
  const [subjectQuery, setSubjectQuery] = useState("");
  const [teacherQuery, setTeacherQuery] = useState("");
  const [roomQuery, setRoomQuery] = useState("");

  const subjectSet = useMemo(() => new Set(selectedSubjects), [selectedSubjects]);
  const teacherSet = useMemo(() => new Set(selectedTeachers), [selectedTeachers]);
  const roomSet = useMemo(() => new Set(selectedRooms), [selectedRooms]);

  const filteredSubjects = useMemo(() => {
    const query = subjectQuery.trim().toLowerCase();
    return subjects.filter((subject) => !query || subject.name.toLowerCase().includes(query));
  }, [subjects, subjectQuery]);

  const filteredTeachers = useMemo(() => {
    const query = teacherQuery.trim().toLowerCase();
    return teachers.filter((teacher) => {
      if (!query) return true;
      const fullName = `${teacher.lastName} ${teacher.firstName} ${teacher.middleName ?? ""}`;
      return (
        fullName.toLowerCase().includes(query) ||
        (teacher.department ?? "").toLowerCase().includes(query)
      );
    });
  }, [teachers, teacherQuery]);

  const filteredRooms = useMemo(() => {
    const query = roomQuery.trim().toLowerCase();
    return rooms.filter((room) => {
      if (!query) return true;
      return (
        room.number.toLowerCase().includes(query) ||
        (room.building ?? "").toLowerCase().includes(query)
      );
    });
  }, [rooms, roomQuery]);

  const hasFilters =
    selectedSubjects.length + selectedTeachers.length + selectedRooms.length > 0;

  return (
    <aside className="flex w-full min-w-0 flex-col gap-4 rounded-lg border border-gray-300 bg-gray-50 p-3 lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)] lg:overflow-y-auto">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-gray-800">Фильтры и элементы</h2>
        <button
          type="button"
          onClick={onResetFilters}
          disabled={!hasFilters}
          className="rounded-md border border-gray-300 bg-white px-2 py-1 text-[11px] font-medium text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Сбросить фильтры
        </button>
      </div>

      <FilterSection
        title="Дисциплины"
        placeholder="Поиск дисциплины"
        query={subjectQuery}
        onQueryChange={setSubjectQuery}
        selectedCount={selectedSubjects.length}
      >
        {filteredSubjects.map((subject) => (
          <PaletteItem
            key={subject.id}
            id={`subject-${subject.id}`}
            data={{ type: "subject", subjectId: subject.id }}
            title={subject.name}
            selected={subjectSet.has(subject.id)}
            onToggle={() => onToggleSubject(subject.id)}
          />
        ))}
        {filteredSubjects.length === 0 ? (
          <p className="px-1 text-xs text-gray-400">Ничего не найдено</p>
        ) : null}
      </FilterSection>

      <FilterSection
        title="Преподаватели"
        placeholder="Поиск преподавателя"
        query={teacherQuery}
        onQueryChange={setTeacherQuery}
        selectedCount={selectedTeachers.length}
      >
        {filteredTeachers.map((teacher) => (
          <PaletteItem
            key={teacher.id}
            id={`teacher-${teacher.id}`}
            data={{ type: "teacher", teacherId: teacher.id }}
            title={`${teacher.lastName} ${teacher.firstName} ${teacher.middleName ?? ""}`.trim()}
            subtitle={teacher.department}
            selected={teacherSet.has(teacher.id)}
            onToggle={() => onToggleTeacher(teacher.id)}
          />
        ))}
        {filteredTeachers.length === 0 ? (
          <p className="px-1 text-xs text-gray-400">Ничего не найдено</p>
        ) : null}
      </FilterSection>

      <FilterSection
        title="Аудитории"
        placeholder="Поиск аудитории"
        query={roomQuery}
        onQueryChange={setRoomQuery}
        selectedCount={selectedRooms.length}
      >
        {filteredRooms.map((room) => (
          <PaletteItem
            key={room.id}
            id={`room-${room.id}`}
            data={{ type: "room", roomId: room.id }}
            title={room.number}
            subtitle={room.building ?? undefined}
            selected={roomSet.has(room.id)}
            onToggle={() => onToggleRoom(room.id)}
          />
        ))}
        {filteredRooms.length === 0 ? (
          <p className="px-1 text-xs text-gray-400">Ничего не найдено</p>
        ) : null}
      </FilterSection>

      <p className="text-[11px] leading-snug text-gray-400">
        Перетащите элемент в ячейку, чтобы создать пару. Чекбоксы фильтруют карточки в сетке.
      </p>
    </aside>
  );
}
