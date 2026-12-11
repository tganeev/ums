"use client";

import { useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import {
  assessmentBadgeClass,
  moduleBadgeClass,
  pluralRu,
} from "@/lib/curriculum";
import {
  CURRICULUM_COLUMNS,
  useCurriculumColumns,
  type CurriculumColumnKey,
} from "@/lib/useCurriculumColumns";
import type {
  CurriculumPlanDetail,
  CurriculumPlanItem,
  CurriculumPlanSummary,
} from "@/types/admin";
import MultiSelect from "@/components/curriculum/MultiSelect";
import ColumnSettings from "@/components/curriculum/ColumnSettings";

interface PlanCardProps {
  summary: CurriculumPlanSummary;
  onAddItem: (plan: CurriculumPlanDetail) => void;
  onEditPlan: (plan: CurriculumPlanDetail) => void;
}

const LABELS = Object.fromEntries(
  CURRICULUM_COLUMNS.map((column) => [column.key, column.label]),
) as Record<CurriculumColumnKey, string>;

const NUMERIC_COLUMNS = new Set<CurriculumColumnKey>([
  "credits",
  "totalHours",
  "lectureHours",
  "practiceHours",
  "selfStudyHours",
  "controlHours",
]);

function renderCell(key: CurriculumColumnKey, item: CurriculumPlanItem): ReactNode {
  switch (key) {
    case "index":
      return <span className="font-mono text-xs whitespace-nowrap">{item.index || "—"}</span>;
    case "subject":
      return <span className="block whitespace-normal break-words font-medium">{item.subjectName}</span>;
    case "department":
      return (
        <span className="block max-w-[200px] whitespace-normal break-words text-[13px] text-[#6b7280]">
          {item.department || "—"}
        </span>
      );
    case "module":
      return (
        <span
          className={`inline-block max-w-full rounded-xl px-2.5 py-[3px] text-xs whitespace-normal break-words leading-5 ${moduleBadgeClass(item.moduleType)}`}
        >
          {item.moduleType}
        </span>
      );
    case "credits":
      return item.credits;
    case "totalHours":
      return item.totalHours;
    case "lectureHours":
      return item.lectureHours;
    case "practiceHours":
      return item.practiceHours + item.labHours;
    case "selfStudyHours":
      return item.selfStudyHours;
    case "controlHours":
      return item.controlHours;
    case "assessmentForm":
      return (
        <span
          className={`inline-block rounded-xl px-2.5 py-[3px] text-xs whitespace-nowrap ${assessmentBadgeClass(item.assessmentForm)}`}
        >
          {item.assessmentForm}
        </span>
      );
    default:
      return null;
  }
}

function columnClass(key: CurriculumColumnKey): string {
  if (key === "subject" || key === "module") return "w-[280px] min-w-[280px] max-w-[280px]";
  if (key === "department") return "min-w-[180px]";
  if (key === "index" || key === "assessmentForm") return "whitespace-nowrap";
  if (NUMERIC_COLUMNS.has(key)) return "text-center tabular-nums whitespace-nowrap";
  return "";
}

function formatScope(summary: CurriculumPlanSummary): string {
  return [
    summary.level,
    summary.profile || "Профиль не указан",
    `${summary.educationForm} форма обучения`,
    summary.year ? `набор ${summary.year} года` : "год набора не указан",
  ]
    .filter(Boolean)
    .join(" · ");
}

export default function PlanCard({
  summary,
  onAddItem,
  onEditPlan,
}: PlanCardProps) {
  const [open, setOpen] = useState(false);
  const [courseSelection, setCourseSelection] = useState<string[]>([]);
  const [semesterSelection, setSemesterSelection] = useState<string[] | null>(null);
  const [columns, setColumns] = useCurriculumColumns();
  const scrollRef = useRef<HTMLDivElement>(null);
  const dragState = useRef({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0, moved: false });
  const [isDragging, setIsDragging] = useState(false);

  const onTablePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button, input, select, textarea, a, [role='button']")) return;
    const el = scrollRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
      moved: false,
    };
  };

  const onTablePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el || !dragState.current.active) return;
    const dx = event.clientX - dragState.current.startX;
    const dy = event.clientY - dragState.current.startY;
    if (!dragState.current.moved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
    if (!dragState.current.moved) {
      dragState.current.moved = true;
      setIsDragging(true);
      el.setPointerCapture(event.pointerId);
    }
    el.scrollLeft = dragState.current.scrollLeft - dx;
    el.scrollTop = dragState.current.scrollTop - dy;
  };

  const endTableDrag = (event: PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (el && dragState.current.moved && el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId);
    }
    dragState.current.active = false;
    dragState.current.moved = false;
    setIsDragging(false);
  };

  const planQuery = useQuery({
    queryKey: ["admin", "curriculum-plan", summary.id],
    queryFn: () => adminApi.getCurriculumPlan(summary.id),
  });

  const detail = planQuery.data;
  const allItems = useMemo(() => detail?.items ?? [], [detail]);

  const allSemesters = useMemo(
    () =>
      Array.from(new Set(allItems.map((item) => item.semester))).sort(
        (left, right) => left - right,
      ),
    [allItems],
  );
  const allCourses = useMemo(
    () =>
      Array.from(new Set(allSemesters.map((semester) => Math.ceil(semester / 2)))).sort(
        (left, right) => left - right,
      ),
    [allSemesters],
  );

  const activeCourses =
    courseSelection.length > 0
      ? courseSelection
          .map(Number)
          .filter((course) => allCourses.includes(course))
      : allCourses;
  const availableSemesters = allSemesters.filter((semester) =>
    activeCourses.includes(Math.ceil(semester / 2)),
  );
  const selectedSemesters =
    semesterSelection === null
      ? availableSemesters
      : semesterSelection
          .map(Number)
          .filter((semester) => availableSemesters.includes(semester));
  const filteredItems = allItems.filter((item) =>
    selectedSemesters.includes(item.semester),
  );

  const totals = filteredItems.reduce(
    (accumulator, item) => ({
      count: accumulator.count + 1,
      credits: accumulator.credits + item.credits,
      totalHours: accumulator.totalHours + item.totalHours,
      lectureHours: accumulator.lectureHours + item.lectureHours,
      practiceHours: accumulator.practiceHours + item.practiceHours + item.labHours,
      selfStudyHours: accumulator.selfStudyHours + item.selfStudyHours,
    }),
    {
      count: 0,
      credits: 0,
      totalHours: 0,
      lectureHours: 0,
      practiceHours: 0,
      selfStudyHours: 0,
    },
  );

  const headerTotals = detail
    ? totals
    : {
        count: summary.itemCount,
        credits: summary.credits,
        totalHours: summary.totalHours,
        lectureHours: summary.lectureHours,
        practiceHours: summary.practiceHours,
        selfStudyHours: summary.selfStudyHours,
      };

  const visibleColumns = columns.order.filter((key) => columns.visible.includes(key));
  const courseOptions = allCourses.map((course) => ({
    value: String(course),
    label: String(course),
  }));
  const semesterOptions = availableSemesters.map((semester) => ({
    value: String(semester),
    label: String(semester),
  }));

  return (
    <article
      className={`overflow-hidden rounded-[10px] border bg-white shadow-sm transition-colors ${
        open ? "border-[#3b82f6]" : "border-[#e5e7eb]"
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setOpen((current) => !current);
          }
        }}
        className="flex cursor-pointer flex-col items-start justify-between gap-6 px-6 py-[18px] select-none lg:flex-row lg:items-center"
      >
        <div className="flex min-w-0 items-start gap-3">
          <div className="min-w-0">
            <span className="inline-block rounded-lg border border-[#e5e7eb] bg-white px-3 py-1 text-xs font-bold">
              {summary.directionCode || "Без кода"}
            </span>
            <div className="mt-2.5 text-[19px] leading-tight font-bold text-[#1f2937]">
              {summary.directionName}
            </div>
            <div className="mt-1 text-[13px] text-[#6b7280]">{formatScope(summary)}</div>
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-wrap justify-start gap-x-6 gap-y-3 lg:w-auto lg:justify-end">
          <div className="text-left lg:text-right">
            <div className="text-lg font-bold tabular-nums">{headerTotals.count}</div>
            <div className="mt-0.5 text-[11px] text-[#6b7280]">
              {pluralRu(headerTotals.count, ["дисциплина", "дисциплины", "дисциплин"])}
            </div>
          </div>
          <div className="text-left lg:text-right">
            <div className="text-lg font-bold tabular-nums">{headerTotals.credits}</div>
            <div className="mt-0.5 text-[11px] text-[#6b7280]">з.е.</div>
          </div>
          <div className="text-left lg:text-right">
            <div className="text-lg font-bold tabular-nums">{headerTotals.totalHours}</div>
            <div className="mt-0.5 text-[11px] text-[#6b7280]">часов</div>
          </div>
          <div className="text-left lg:text-right">
            <div className="text-lg font-bold tabular-nums">{headerTotals.lectureHours}</div>
            <div className="mt-0.5 text-[11px] text-[#6b7280]">лекции</div>
          </div>
          <div className="text-left lg:text-right">
            <div className="text-lg font-bold tabular-nums">{headerTotals.practiceHours}</div>
            <div className="mt-0.5 text-[11px] text-[#6b7280]">практика</div>
          </div>
          <div className="text-left lg:text-right">
            <div className="text-lg font-bold tabular-nums">{headerTotals.selfStudyHours}</div>
            <div className="mt-0.5 text-[11px] text-[#6b7280]">самост.</div>
          </div>
          <ChevronDown
            size={18}
            className={`mt-1 shrink-0 text-[#6b7280] transition-transform ${
              open ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      <div
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-2.5 border-y border-[#e5e7eb] bg-[#f9fafb] px-4 py-3">
            <MultiSelect
              label="Курс"
              options={courseOptions}
              selected={courseSelection}
              onChange={setCourseSelection}
            />
            <MultiSelect
              label="Семестр"
              options={semesterOptions}
              selected={semesterSelection ?? availableSemesters.map(String)}
              onChange={setSemesterSelection}
            />
            <span className="flex-1" />
            <button
              type="button"
              onClick={() => detail && onAddItem(detail)}
              disabled={!detail}
              className="rounded-lg border border-[#3b82f6] bg-[#3b82f6] px-3.5 py-[7px] text-sm font-medium text-white hover:bg-[#2563eb] disabled:cursor-default disabled:opacity-50"
            >
              Добавить дисциплину
            </button>
            <button
              type="button"
              onClick={() => detail && onEditPlan(detail)}
              disabled={!detail}
              className="rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-[7px] text-sm hover:bg-[#f9fafb] disabled:cursor-default disabled:opacity-50"
            >
              Редактировать план
            </button>
            <ColumnSettings settings={columns} onChange={setColumns} />
          </div>

          {planQuery.isPending ? (
            <div className="px-8 py-8 text-center text-sm text-[#6b7280]">Загрузка…</div>
          ) : planQuery.isError ? (
            <div className="px-8 py-8 text-center text-sm text-red-600">
              {planQuery.error instanceof Error
                ? planQuery.error.message
                : "Не удалось загрузить учебный план"}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="px-8 py-8 text-center text-sm text-[#6b7280]">
              Ни один курс или семестр не выбран — выберите хотя бы одно значение в
              фильтрах.
            </div>
          ) : (
            <div
              ref={scrollRef}
              onPointerDown={onTablePointerDown}
              onPointerMove={onTablePointerMove}
              onPointerUp={endTableDrag}
              onPointerLeave={endTableDrag}
              onPointerCancel={endTableDrag}
              className={`max-h-[840px] overflow-auto ${
                isDragging ? "cursor-grabbing select-none" : "cursor-grab"
              }`}
            >
              <table className="w-full min-w-[980px] border-separate border-spacing-0 text-left text-sm">
                <thead>
                  <tr>
                    {visibleColumns.map((key) => (
                      <th
                        key={key}
                        className={`sticky top-0 z-10 border-b border-[#e5e7eb] bg-[#f9fafb] px-3.5 py-3 text-xs font-medium text-[#6b7280] ${columnClass(key)}`}
                      >
                        {LABELS[key]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors even:bg-[#f9fafb] hover:bg-[#eff6ff]"
                    >
                      {visibleColumns.map((key) => (
                        <td
                          key={key}
                          className={`border-b border-[#e5e7eb] px-3.5 py-3 align-middle text-[#1f2937] ${columnClass(key)}`}
                        >
                          {renderCell(key, item)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-3 border-t border-[#e5e7eb] bg-white px-5 pt-3.5 pb-4">
        <div className="flex-1 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] px-4 py-3">
          <div className="text-lg font-bold tabular-nums">{detail ? allCourses.length : "—"}</div>
          <div className="mt-0.5 text-xs text-[#6b7280]">
            {detail
              ? pluralRu(allCourses.length, ["курс", "курса", "курсов"])
              : "курс"}
          </div>
        </div>
        <div className="flex-1 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] px-4 py-3">
          <div className="text-lg font-bold tabular-nums">
            {detail ? allSemesters.length : "—"}
          </div>
          <div className="mt-0.5 text-xs text-[#6b7280]">
            {detail
              ? pluralRu(allSemesters.length, ["семестр", "семестра", "семестров"])
              : "семестр"}
          </div>
        </div>
      </div>
    </article>
  );
}
