"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addWeeks, format, parseISO, startOfWeek } from "date-fns";
import { adminApi } from "@/lib/adminApi";
import { formatWeekRange } from "@/lib/date";
import type { ConductedLesson, ConductedStatus } from "@/types/conducted";

function mondayISO(date: Date) {
  return format(startOfWeek(date, { weekStartsOn: 1 }), "yyyy-MM-dd");
}

function shiftWeek(weekStart: string, weeks: number) {
  return format(addWeeks(parseISO(weekStart), weeks), "yyyy-MM-dd");
}

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function ConductedControlPage() {
  const queryClient = useQueryClient();
  const [weekStart, setWeekStart] = useState(() => mondayISO(new Date()));
  const [notice, setNotice] = useState("");

  const scheduleQuery = useQuery({
    queryKey: ["admin", "conducted-schedule", weekStart],
    queryFn: () => adminApi.getConductedSchedule(weekStart),
  });

  const lessons = useMemo(() => scheduleQuery.data ?? [], [scheduleQuery.data]);
  const conducted = lessons.filter((lesson) => lesson.status === "CONDUCTED").length;

  const updateMutation = useMutation({
    mutationFn: ({ entryId, status }: { entryId: string; status: ConductedStatus }) =>
      adminApi.updateConductedStatus(entryId, status),
    onSuccess: async (updated) => {
      setNotice(
        updated.status === "CONDUCTED"
          ? "Занятие отмечено как проведённое."
          : "Занятие отмечено как не проведённое.",
      );
      await queryClient.invalidateQueries({
        queryKey: ["admin", "conducted-schedule", weekStart],
      });
      await queryClient.invalidateQueries({ queryKey: ["admin", "groups"] });
      await queryClient.invalidateQueries({ queryKey: ["teacher", "schedule"] });
    },
    onError: (error) => {
      setNotice(messageOf(error, "Не удалось изменить статус занятия"));
    },
  });

  const updateStatus = updateMutation.mutate;
  const updating = updateMutation.isPending;

  const columns = useMemo<ColumnDef<ConductedLesson>[]>(
    () => [
    {
      header: "Занятие",
      id: "lesson",
      cell: ({ row }) => {
        const lesson = row.original;
        return (
          <div>
            <div className="font-medium text-[#111827]">{lesson.subjectName ?? "—"}</div>
            <div className="mt-0.5 text-xs text-[#6b7280]">
              {lesson.groupName ?? "—"}
              {lesson.pairNumber ? ` · ${lesson.pairNumber}-я пара` : ""}
              {lesson.startTime ? ` · ${lesson.startTime.slice(0, 5)}` : ""}
              {lesson.endTime ? `–${lesson.endTime.slice(0, 5)}` : ""}
            </div>
          </div>
        );
      },
    },
    {
      header: "Дата",
      accessorKey: "date",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-[#374151]">
          {format(parseISO(row.original.date), "dd.MM.yyyy")}
        </span>
      ),
    },
    {
      header: "Преподаватель",
      accessorKey: "teacherName",
      cell: ({ row }) => (
        <span className="text-[#374151]">{row.original.teacherName ?? "—"}</span>
      ),
    },
    {
      header: "Аудитория",
      accessorKey: "roomNumber",
      cell: ({ row }) => (
        <span className="text-[#374151]">{row.original.roomNumber ?? "—"}</span>
      ),
    },
    {
      header: "Статус",
      id: "status",
      cell: ({ row }) => {
        const lesson = row.original;
        return (
          <select
            value={lesson.status}
            disabled={updating}
            onChange={(event) =>
              updateStatus({
                entryId: lesson.id,
                status: event.target.value as ConductedStatus,
              })
            }
            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium outline-none disabled:opacity-60 ${
              lesson.status === "CONDUCTED"
                ? "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]"
                : "border-[#fecaca] bg-[#fef2f2] text-[#b91c1c]"
            }`}
          >
            <option value="CONDUCTED">Проведено</option>
            <option value="NOT_CONDUCTED">Не проведено</option>
          </select>
        );
      },
    },
    ],
    [updating, updateStatus],
  );

  const table = useReactTable({
    data: lessons,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="min-h-[calc(100vh-64px)] bg-[#f3f4f6] p-4 md:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <header className="rounded-[10px] border border-[#e5e7eb] bg-white px-5 py-5 shadow-sm md:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-xl font-bold text-[#111827]">
                Управление проведением занятий
              </h1>
              <p className="mt-1 text-[13px] text-[#6b7280]">
                Отмечайте проведённые занятия. Фактические часы автоматически попадают в зелёную шкалу прогресса групп.
              </p>
              <div className="mt-2 text-xs text-[#6b7280]">
                Проведено за неделю: {conducted} из {lessons.length}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setWeekStart((current) => shiftWeek(current, -1));
                  setNotice("");
                }}
                className="rounded-lg border border-[#e5e7eb] bg-white p-2 text-[#374151] hover:bg-[#f9fafb]"
                aria-label="Предыдущая неделя"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="min-w-[120px] text-center text-sm font-medium text-[#111827]">
                {formatWeekRange(weekStart)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setWeekStart((current) => shiftWeek(current, 1));
                  setNotice("");
                }}
                className="rounded-lg border border-[#e5e7eb] bg-white p-2 text-[#374151] hover:bg-[#f9fafb]"
                aria-label="Следующая неделя"
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setWeekStart(mondayISO(new Date()));
                  setNotice("");
                }}
                className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-sm text-[#374151] hover:bg-[#f9fafb]"
              >
                Текущая неделя
              </button>
            </div>
          </div>
        </header>

        {notice ? (
          <div className="rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 text-sm text-[#1d4ed8]">
            {notice}
          </div>
        ) : null}
        {scheduleQuery.isError ? (
          <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#b91c1c]">
            {messageOf(scheduleQuery.error, "Не удалось загрузить расписание")}
          </div>
        ) : null}

        <div className="overflow-hidden rounded-[10px] border border-[#e5e7eb] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-sm">
              <thead className="bg-[#f9fafb] text-xs uppercase tracking-wide text-[#6b7280]">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id} className="px-4 py-3 font-medium">
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="border-t border-[#f3f4f6] hover:bg-[#f9fafb]">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
                {!lessons.length ? (
                  <tr>
                    <td colSpan={columns.length} className="px-4 py-10 text-center text-[#9ca3af]">
                      {scheduleQuery.isLoading
                        ? "Загрузка…"
                        : "На выбранной неделе занятий нет"}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
