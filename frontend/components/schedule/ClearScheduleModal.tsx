"use client";

import { useMemo, useState } from "react";
import type { Group } from "@/types/schedule";
import { shiftWeek } from "@/lib/date";

interface Props {
  open: boolean;
  groups: Group[];
  faculties: string[];
  weekStart: string;
  deleting: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    startDate: string;
    endDate: string;
    faculty?: string;
    groupIds?: string[];
  }) => Promise<unknown> | void;
}

const ALL_FACULTIES = "ALL";

export default function ClearScheduleModal({
  open,
  groups,
  faculties,
  weekStart,
  deleting,
  onClose,
  onConfirm,
}: Props) {
  const [startDate, setStartDate] = useState(weekStart);
  const [endDate, setEndDate] = useState(shiftWeek(weekStart, 6));
  const [faculty, setFaculty] = useState(ALL_FACULTIES);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);

  const visibleGroups = useMemo(
    () =>
      faculty === ALL_FACULTIES
        ? groups
        : groups.filter((group) => group.faculty === faculty),
    [faculty, groups]
  );

  if (!open) return null;

  const toggleGroup = (groupId: string) => {
    setSelectedGroups((current) =>
      current.includes(groupId)
        ? current.filter((id) => id !== groupId)
        : [...current, groupId]
    );
  };

  const handleSubmit = () => {
    if (!startDate || !endDate) return;
    setConfirming(true);
  };

  const handleConfirm = async () => {
    try {
      await onConfirm({
        startDate,
        endDate,
        faculty: faculty === ALL_FACULTIES ? undefined : faculty,
        groupIds: selectedGroups.length > 0 ? selectedGroups : undefined,
      });
    } catch {
      // Ошибка показывается родительским обработчиком (toast).
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-2xl rounded-lg border border-gray-300 bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Очистить расписание</h2>
            <p className="mt-1 text-sm text-gray-500">
              Массовое удаление пар по периоду, факультету и группам.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-gray-500 hover:bg-gray-100"
            aria-label="Закрыть"
          >
            ✕
          </button>
        </div>

        {confirming ? (
          <div className="px-5 py-6">
            <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              Вы уверены, что хотите удалить все занятия для выбранных групп за указанный период?
              Это действие необратимо.
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                disabled={deleting}
              >
                Назад
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
                disabled={deleting}
              >
                {deleting ? "Удаление…" : "Да, удалить"}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-4 px-5 py-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm text-gray-700">
                  Start Date
                  <input
                    type="date"
                    value={startDate}
                    onChange={(event) => setStartDate(event.target.value)}
                    className="rounded-md border border-gray-300 px-2 py-1.5 text-sm text-gray-800 outline-none focus:border-blue-500"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm text-gray-700">
                  End Date
                  <input
                    type="date"
                    value={endDate}
                    onChange={(event) => setEndDate(event.target.value)}
                    className="rounded-md border border-gray-300 px-2 py-1.5 text-sm text-gray-800 outline-none focus:border-blue-500"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1 text-sm text-gray-700">
                Факультет
                <select
                  value={faculty}
                  onChange={(event) => {
                    setFaculty(event.target.value);
                    setSelectedGroups([]);
                  }}
                  className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm text-gray-800 outline-none focus:border-blue-500"
                >
                  <option value={ALL_FACULTIES}>Все</option>
                  {faculties.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col gap-2 text-sm text-gray-700">
                <div className="flex items-center justify-between">
                  <span>Группы</span>
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setSelectedGroups(visibleGroups.map((group) => group.id))}
                      className="text-blue-600 hover:underline"
                    >
                      Выбрать все
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedGroups([])}
                      className="text-gray-500 hover:underline"
                    >
                      Снять выбор
                    </button>
                  </div>
                </div>
                <div className="max-h-56 overflow-y-auto rounded-md border border-gray-300 p-2">
                  {visibleGroups.length === 0 ? (
                    <div className="px-1 py-2 text-sm text-gray-500">Группы не найдены</div>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {visibleGroups.map((group) => (
                        <label key={group.id} className="flex items-center gap-2 text-sm text-gray-800">
                          <input
                            type="checkbox"
                            checked={selectedGroups.includes(group.id)}
                            onChange={() => toggleGroup(group.id)}
                            className="h-4 w-4 rounded border-gray-300"
                          />
                          <span>{group.name}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  Если группы не выбраны, будут удалены пары всех групп выбранного факультета
                  (или всех групп при факультете «Все»).
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-200 px-5 py-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!startDate || !endDate || endDate < startDate}
                className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                Удалить
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
