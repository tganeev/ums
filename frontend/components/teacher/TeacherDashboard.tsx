"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import FullCalendar, { type CalendarRef } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import classicThemePlugin from "@fullcalendar/react/themes/classic";
import ruLocale from "@fullcalendar/react/locales/ru";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/classic/theme.css";
import "@fullcalendar/react/themes/classic/palette.css";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { addWeeks, format, parseISO, startOfWeek } from "date-fns";
import { clearAuthSession, useAuthUser } from "@/lib/authStorage";
import { teacherApi } from "@/lib/teacherApi";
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

const LESSON_TYPE_LABEL: Record<string, string> = {
  LECTURE: "Лекция",
  PRACTICE: "Практика",
  LAB: "Лабораторная",
};

export default function TeacherDashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthUser();
  const calendarRef = useRef<CalendarRef>(null);
  const [weekStart, setWeekStart] = useState(() => mondayISO(new Date()));
  const [selected, setSelected] = useState<ConductedLesson | null>(null);
  const [notice, setNotice] = useState("");

  const scheduleQuery = useQuery({
    queryKey: ["teacher", "schedule", weekStart],
    queryFn: () => teacherApi.getSchedule(weekStart),
    enabled: Boolean(user),
    retry: false,
  });

  const lessons = useMemo(() => scheduleQuery.data ?? [], [scheduleQuery.data]);
  const conductedCount = lessons.filter((lesson) => lesson.status === "CONDUCTED").length;

  const updateMutation = useMutation({
    mutationFn: ({ entryId, status }: { entryId: string; status: ConductedStatus }) =>
      teacherApi.updateStatus(entryId, status),
    onSuccess: async (updated) => {
      setSelected(updated);
      setNotice(
        updated.status === "CONDUCTED"
          ? "Занятие отмечено как проведённое."
          : "Занятие отмечено как не проведённое.",
      );
      await queryClient.invalidateQueries({
        queryKey: ["teacher", "schedule", weekStart],
      });
      await queryClient.invalidateQueries({ queryKey: ["admin", "groups"] });
      await queryClient.invalidateQueries({ queryKey: ["admin", "conducted-schedule"] });
    },
    onError: (error) => {
      setNotice(messageOf(error, "Не удалось изменить статус занятия"));
    },
  });

  const events = lessons.map((lesson) => {
    const start = lesson.startTime ? `${lesson.date}T${lesson.startTime}` : lesson.date;
    const end = lesson.endTime ? `${lesson.date}T${lesson.endTime}` : undefined;
    const conducted = lesson.status === "CONDUCTED";
    return {
      id: lesson.id,
      title: [lesson.subjectName, lesson.groupName].filter(Boolean).join(" · "),
      start,
      end,
      allDay: !lesson.startTime,
      backgroundColor: conducted ? "#10b981" : "#3b82f6",
      borderColor: conducted ? "#059669" : "#2563eb",
      textColor: "#ffffff",
      extendedProps: { lesson },
    };
  });

  const moveWeek = (weeks: number) => {
    const target = shiftWeek(weekStart, weeks);
    setWeekStart(target);
    setNotice("");
    calendarRef.current?.getApi().gotoDate(target);
  };

  const handleLogout = () => {
    clearAuthSession();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-[#f3f4f6]">
      <header className="border-b border-[#e5e7eb] bg-white px-4 py-3">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-[#111827]">Личный кабинет преподавателя</div>
            <div className="text-xs text-[#6b7280]">
              {user?.name ?? "ИС «Расписание»"}
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-md border border-[#e5e7eb] bg-white px-3 py-1.5 text-sm text-[#374151] hover:bg-[#f9fafb]"
          >
            Выйти
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] space-y-4 p-4 md:p-6">
        <section className="rounded-[10px] border border-[#e5e7eb] bg-white px-5 py-4 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-xl font-bold text-[#111827]">Моё расписание</h1>
              <p className="mt-1 text-[13px] text-[#6b7280]">
                Отмечайте занятия как проведённые — фактические часы сразу учитываются в прогрессе групп.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => moveWeek(-1)}
                className="rounded-lg border border-[#e5e7eb] bg-white p-2 text-[#374151] hover:bg-[#f9fafb]"
                aria-label="Предыдущая неделя"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="min-w-[120px] text-center text-sm font-medium text-[#111827]">
                {format(parseISO(weekStart), "dd.MM.yyyy")}
              </span>
              <button
                type="button"
                onClick={() => moveWeek(1)}
                className="rounded-lg border border-[#e5e7eb] bg-white p-2 text-[#374151] hover:bg-[#f9fafb]"
                aria-label="Следующая неделя"
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  const today = mondayISO(new Date());
                  setWeekStart(today);
                  setNotice("");
                  calendarRef.current?.getApi().gotoDate(today);
                }}
                className="rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-sm text-[#374151] hover:bg-[#f9fafb]"
              >
                Текущая неделя
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#6b7280]">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#3b82f6]" />
              Запланировано
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#10b981]" />
              Проведено
            </span>
            <span>
              Проведено за неделю: {conductedCount} из {lessons.length}
            </span>
          </div>
        </section>

        {scheduleQuery.isError ? (
          <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#b91c1c]">
            {messageOf(scheduleQuery.error, "Не удалось загрузить расписание")}
          </div>
        ) : null}
        {notice ? (
          <div className="rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 text-sm text-[#1d4ed8]">
            {notice}
          </div>
        ) : null}

        <section className="overflow-hidden rounded-[10px] border border-[#e5e7eb] bg-white p-3 shadow-sm md:p-4">
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin, classicThemePlugin]}
            initialView="timeGridWeek"
            initialDate={weekStart}
            locale={ruLocale}
            firstDay={1}
            hiddenDays={[0]}
            allDaySlot={false}
            nowIndicator
            height="auto"
            slotMinTime="08:00:00"
            slotMaxTime="20:00:00"
            headerToolbar={{
              left: "prev,next today",
              center: "title",
              right: "timeGridWeek,dayGridMonth",
            }}
            eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
            datesSet={(arg) => {
              const next = mondayISO(arg.view.currentStart);
              setWeekStart((current) => (current === next ? current : next));
            }}
            events={events}
            eventClick={(info) => {
              info.jsEvent.preventDefault();
              const lesson = info.event.extendedProps.lesson as ConductedLesson | undefined;
              if (lesson) {
                setSelected(lesson);
                setNotice("");
              }
            }}
            eventContent={(arg) => {
              const lesson = arg.event.extendedProps.lesson as ConductedLesson | undefined;
              if (!lesson) return <>{arg.event.title}</>;
              return (
                <div className="px-1 py-0.5 text-[11px] leading-tight">
                  <div className="font-semibold">{lesson.subjectName}</div>
                  <div>
                    {lesson.groupName}
                    {lesson.roomNumber ? ` · ауд. ${lesson.roomNumber}` : ""}
                  </div>
                  {lesson.status === "CONDUCTED" ? (
                    <div className="mt-0.5 inline-flex items-center gap-1 rounded bg-white/20 px-1">
                      <Check size={10} />
                      Проведено
                    </div>
                  ) : null}
                </div>
              );
            }}
          />
        </section>
      </main>

      {selected ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-[#111827]">
                  {selected.subjectName ?? "Занятие"}
                </h3>
                <p className="mt-0.5 text-sm text-[#6b7280]">
                  {format(parseISO(selected.date), "dd.MM.yyyy")}
                  {selected.pairNumber ? ` · ${selected.pairNumber}-я пара` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-md p-1 text-[#9ca3af] hover:bg-[#f3f4f6] hover:text-[#374151]"
              >
                <X size={18} />
              </button>
            </div>

            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[#6b7280]">Группа</dt>
                <dd className="text-right font-medium text-[#111827]">{selected.groupName ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#6b7280]">Аудитория</dt>
                <dd className="text-right font-medium text-[#111827]">{selected.roomNumber ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#6b7280]">Время</dt>
                <dd className="text-right font-medium text-[#111827]">
                  {selected.startTime?.slice(0, 5) ?? "—"}
                  {selected.endTime ? `–${selected.endTime.slice(0, 5)}` : ""}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#6b7280]">Тип</dt>
                <dd className="text-right font-medium text-[#111827]">
                  {selected.lessonType ? LESSON_TYPE_LABEL[selected.lessonType] ?? selected.lessonType : "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#6b7280]">Статус</dt>
                <dd
                  className={`text-right font-medium ${
                    selected.status === "CONDUCTED" ? "text-[#059669]" : "text-[#dc2626]"
                  }`}
                >
                  {selected.status === "CONDUCTED" ? "Проведено" : "Не проведено"}
                </dd>
              </div>
            </dl>

            {updateMutation.isError ? (
              <div className="mt-3 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#b91c1c]">
                {messageOf(updateMutation.error, "Не удалось изменить статус")}
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() =>
                  updateMutation.mutate({ entryId: selected.id, status: "NOT_CONDUCTED" })
                }
                className="rounded-lg border border-[#fecaca] bg-white px-3.5 py-2 text-sm font-medium text-[#b91c1c] hover:bg-[#fef2f2] disabled:opacity-60"
              >
                Не проведено
              </button>
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() =>
                  updateMutation.mutate({ entryId: selected.id, status: "CONDUCTED" })
                }
                className="rounded-lg bg-[#10b981] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#059669] disabled:opacity-60"
              >
                Проведено
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
