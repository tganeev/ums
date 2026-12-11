"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Group } from "@/types/schedule";
import { clearAuthSession } from "@/lib/authStorage";
import { formatWeekRange, shiftWeek } from "@/lib/date";

export type ScheduleViewMode = "group" | "faculty" | "flow";

interface Props {
  groups: Group[];
  groupId: string;
  onGroupChange: (groupId: string) => void;
  viewMode: ScheduleViewMode;
  onViewModeChange: (mode: ScheduleViewMode) => void;
  level: string;
  onLevelChange: (level: string) => void;
  studyForm: string;
  onStudyFormChange: (form: string) => void;
  faculty: string;
  faculties: string[];
  onFacultyChange: (faculty: string) => void;
  courses: number[];
  course: number;
  onCourseChange: (course: number) => void;
  weekStart: string;
  onWeekChange: (weekStart: string) => void;
  onAdd: () => void;
  onPublish: () => void;
  onClear: () => void;
  publishing: boolean;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

const MODES: { value: ScheduleViewMode; label: string }[] = [
  { value: "group", label: "Вид группы" },
  { value: "faculty", label: "Вид факультета" },
  { value: "flow", label: "Вид потока" },
];

export default function Toolbar({
  groups,
  groupId,
  onGroupChange,
  viewMode,
  onViewModeChange,
  level,
  onLevelChange,
  studyForm,
  onStudyFormChange,
  faculty,
  faculties,
  onFacultyChange,
  courses,
  course,
  onCourseChange,
  weekStart,
  onWeekChange,
  onAdd,
  onPublish,
  onClear,
  publishing,
  sidebarOpen,
  onToggleSidebar,
}: Props) {
  const router = useRouter();

  const handleLogout = () => {
    clearAuthSession();
    router.push("/login");
  };

  const publishDisabled =
    publishing ||
    (viewMode === "group" ? !groupId : viewMode === "faculty" ? !faculty : !course);
  const noGroups = groups.length === 0;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-gray-300 bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex overflow-hidden rounded-md border border-gray-300">
          {MODES.map((mode, index) => (
            <button
              key={mode.value}
              type="button"
              onClick={() => onViewModeChange(mode.value)}
              className={`px-3 py-1.5 text-sm font-medium transition ${
                index > 0 ? "border-l border-gray-300" : ""
              } ${
                viewMode === mode.value
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-600">
          Уровень
          <select
            value={level}
            onChange={(event) => onLevelChange(event.target.value)}
            className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 outline-none focus:border-blue-500"
          >
            <option value="">Все</option>
            <option value="BACHELOR">Бакалавриат</option>
            <option value="MASTER">Магистратура</option>
          </select>
        </label>

        <label className="flex items-center gap-2 text-sm text-gray-600">
          Форма
          <select
            value={studyForm}
            onChange={(event) => onStudyFormChange(event.target.value)}
            className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 outline-none focus:border-blue-500"
          >
            <option value="">Все</option>
            <option value="Очная">Очная</option>
            <option value="Заочная">Заочная</option>
            <option value="Очно-заочная">Очно-заочная</option>
          </select>
        </label>

        {viewMode === "group" ? (
          <label className="flex items-center gap-2 text-sm text-gray-600">
            Группа
            <select
              value={groupId}
              onChange={(event) => onGroupChange(event.target.value)}
              disabled={noGroups}
              className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 outline-none focus:border-blue-500 disabled:bg-gray-100"
            >
              {noGroups ? <option value="">Нет групп</option> : null}
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </label>
        ) : viewMode === "faculty" ? (
          <label className="flex items-center gap-2 text-sm text-gray-600">
            Факультет
            <select
              value={faculty}
              onChange={(event) => onFacultyChange(event.target.value)}
              disabled={faculties.length === 0}
              className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 outline-none focus:border-blue-500 disabled:bg-gray-100"
            >
              {faculties.length === 0 ? <option value="">Нет факультетов</option> : null}
              {faculties.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="flex items-center gap-2 text-sm text-gray-600">
            Поток
            <select
              value={course}
              onChange={(event) => onCourseChange(Number(event.target.value))}
              disabled={courses.length === 0}
              className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 outline-none focus:border-blue-500 disabled:bg-gray-100"
            >
              {courses.length === 0 ? <option value={0}>Нет курсов</option> : null}
              {courses.map((item) => (
                <option key={item} value={item}>
                  {item} курс
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="flex items-center gap-1 rounded-md border border-gray-300 bg-gray-50 p-1">
          <button
            type="button"
            onClick={() => onWeekChange(shiftWeek(weekStart, -7))}
            className="rounded px-2 py-1 text-sm text-gray-700 hover:bg-white"
            aria-label="Предыдущая неделя"
          >
            ←
          </button>
          <span className="min-w-[170px] px-2 text-center text-sm font-medium text-gray-800">
            {formatWeekRange(weekStart)}
          </span>
          <button
            type="button"
            onClick={() => onWeekChange(shiftWeek(weekStart, 7))}
            className="rounded px-2 py-1 text-sm text-gray-700 hover:bg-white"
            aria-label="Следующая неделя"
          >
            →
          </button>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-pressed={sidebarOpen}
            title={sidebarOpen ? "Скрыть панель фильтров" : "Показать панель фильтров"}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition ${
              sidebarOpen
                ? "border-gray-300 bg-gray-100 text-gray-500 hover:bg-gray-200"
                : "border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
            }`}
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
              <path d="M2.5 3.5a1 1 0 0 1 1-1h13a1 1 0 0 1 1 1v1.086a1 1 0 0 1-.293.707L12.5 9.5v5a1 1 0 0 1-.553.894l-3 1.5A1 1 0 0 1 7.5 16v-6.5L2.793 5.293A1 1 0 0 1 2.5 4.586V3.5Z" />
            </svg>
            Фильтр
          </button>
          <Link
            href="/admin/generator"
            className="rounded-md border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100"
          >
            ✨ Сгенерировать автоматически
          </Link>
          <Link
            href="/schedule"
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            Публичное расписание
          </Link>
          {viewMode === "group" ? (
            <button
              type="button"
              onClick={onAdd}
              className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              disabled={!groupId}
            >
              Добавить пару
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClear}
            className="rounded-md border border-red-300 bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-100"
          >
            Очистить расписание
          </button>
          <button
            type="button"
            onClick={onPublish}
            disabled={publishDisabled}
            className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {publishing ? "Публикация…" : "Опубликовать"}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            Выйти
          </button>
        </div>
      </div>
    </div>
  );
}
