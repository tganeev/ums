"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, scheduleApi } from "@/lib/api";
import { getWeekDates } from "@/lib/date";
import { useCurrentWeek } from "@/lib/useCurrentWeek";
import { useScheduleStore } from "@/lib/scheduleStore";
import { useToastStore } from "@/lib/toastStore";
import type {
  ScheduleEntry,
  ScheduleEntryPayload,
  TimeSlot,
} from "@/types/schedule";
import Toolbar, { type ScheduleViewMode } from "@/components/schedule/Toolbar";
import Sidebar from "@/components/schedule/Sidebar";
import ScheduleGrid from "@/components/schedule/ScheduleGrid";
import MasterScheduleGrid from "@/components/schedule/MasterScheduleGrid";
import EntryModal, { type EntryModalState } from "@/components/schedule/EntryModal";
import ClearScheduleModal from "@/components/schedule/ClearScheduleModal";
import ToastContainer from "@/components/ui/ToastContainer";

type DragData =
  | { type: "entry"; entryId: string }
  | { type: "subject"; subjectId: string }
  | { type: "teacher"; teacherId: string }
  | { type: "room"; roomId: string }
  | {
      type: "cell";
      date: string;
      timeSlotId: string;
      pairNumber: number;
      groupId?: string;
    };

const collisionDetection: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args);
  return pointerCollisions.length > 0 ? pointerCollisions : closestCenter(args);
};

function toggleId(values: string[], id: string): string[] {
  return values.includes(id) ? values.filter((value) => value !== id) : [...values, id];
}

const SIDEBAR_STORAGE_KEY = "schedule-builder-sidebar-open";
const SIDEBAR_EVENT = "schedule-builder-sidebar-change";

function subscribeSidebar(callback: () => void): () => void {
  window.addEventListener(SIDEBAR_EVENT, callback);
  return () => window.removeEventListener(SIDEBAR_EVENT, callback);
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

export default function ScheduleBuilderPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const [groupId, setGroupId] = useState("");
  const [viewMode, setViewMode] = useState<ScheduleViewMode>("group");
  const [level, setLevel] = useState("");
  const [studyForm, setStudyForm] = useState("");
  const [faculty, setFaculty] = useState("");
  const [course, setCourse] = useState(0);
  const currentWeek = useCurrentWeek();
  const [weekOverride, setWeekOverride] = useState<string | null>(null);
  const weekStart = weekOverride ?? currentWeek;
  const [modal, setModal] = useState<EntryModalState | null>(null);
  const [activeDrag, setActiveDrag] = useState<DragData | null>(null);
  const [conflictKey, setConflictKey] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [subjectFilterIds, setSubjectFilterIds] = useState<string[]>([]);
  const [teacherFilterIds, setTeacherFilterIds] = useState<string[]>([]);
  const [roomFilterIds, setRoomFilterIds] = useState<string[]>([]);
  const sidebarOpen = useSyncExternalStore(subscribeSidebar, getSidebarSnapshot, () => true);
  const toggleSidebar = useCallback(() => {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarOpen ? "0" : "1");
    } catch {
      // localStorage may be unavailable
    }
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  }, [sidebarOpen]);

  const entries = useScheduleStore((state) => state.entries);
  const setEntries = useScheduleStore((state) => state.setEntries);
  const removeEntry = useScheduleStore((state) => state.removeEntry);
  const moveEntry = useScheduleStore((state) => state.moveEntry);

  const groupsQuery = useQuery({
    queryKey: ["groups", level, studyForm],
    queryFn: () => scheduleApi.getGroups({ level: level || undefined, form: studyForm || undefined }),
  });
  const subjectsQuery = useQuery({ queryKey: ["subjects"], queryFn: scheduleApi.getSubjects });
  const teachersQuery = useQuery({ queryKey: ["teachers"], queryFn: scheduleApi.getTeachers });
  const roomsQuery = useQuery({ queryKey: ["rooms"], queryFn: scheduleApi.getRooms });
  const timeSlotsQuery = useQuery({ queryKey: ["time-slots"], queryFn: scheduleApi.getTimeSlots });

  const groups = useMemo(() => groupsQuery.data ?? [], [groupsQuery.data]);
  const subjects = subjectsQuery.data ?? [];
  const teachers = teachersQuery.data ?? [];
  const rooms = roomsQuery.data ?? [];
  const timeSlots = timeSlotsQuery.data ?? [];
  const activeGroupId = groups.some((g) => g.id === groupId) ? groupId : (groups[0]?.id ?? "");
  const faculties = useMemo(
    () =>
      Array.from(new Set(groups.map((group) => group.faculty).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b, "ru")
      ),
    [groups]
  );
  const activeFaculty = faculties.includes(faculty) ? faculty : (faculties[0] ?? "");
  const courses = useMemo(
    () =>
      Array.from(
        new Set(
          groups
            .map((group) => group.course)
            .filter((value): value is number => typeof value === "number")
        )
      ).sort((a, b) => a - b),
    [groups]
  );
  const activeCourse = courses.includes(course) ? course : (courses[0] ?? 0);
  const facultyGroups = useMemo(
    () =>
      groups
        .filter((group) => group.faculty === activeFaculty)
        .sort((a, b) => a.name.localeCompare(b.name, "ru")),
    [groups, activeFaculty]
  );
  const flowGroups = useMemo(
    () =>
      groups
        .filter((group) => group.course === activeCourse)
        .sort((a, b) => a.name.localeCompare(b.name, "ru")),
    [groups, activeCourse]
  );
  const masterGroups =
    viewMode === "faculty" ? facultyGroups : viewMode === "flow" ? flowGroups : [];

  const weekKey = ["schedule", activeGroupId, weekStart] as const;
  const masterKey = [
    "schedule-master",
    viewMode,
    viewMode === "faculty" ? activeFaculty : viewMode === "flow" ? activeCourse : 0,
    weekStart,
  ] as const;

  const weekQuery = useQuery({
    queryKey: weekKey,
    queryFn: () => scheduleApi.getWeek(activeGroupId, weekStart),
    enabled: Boolean(viewMode === "group" && activeGroupId && weekStart),
  });

  const masterQuery = useQuery({
    queryKey: masterKey,
    queryFn: () =>
      scheduleApi.getMasterView({
        faculty: viewMode === "faculty" ? activeFaculty : undefined,
        course: viewMode === "flow" ? activeCourse : undefined,
        weekStart,
      }),
    enabled: Boolean(
      viewMode !== "group" &&
        weekStart &&
        (viewMode === "faculty" ? activeFaculty : activeCourse > 0)
    ),
  });

  useEffect(() => {
    if (viewMode !== "group") return;
    setEntries([]);
  }, [activeGroupId, weekStart, setEntries, viewMode]);

  useEffect(() => {
    if (viewMode !== "group" || !weekQuery.data) return;
    setEntries(weekQuery.data);
  }, [weekQuery.data, setEntries, viewMode]);

  const filterSets = useMemo(
    () => ({
      subjects: new Set(subjectFilterIds),
      teachers: new Set(teacherFilterIds),
      rooms: new Set(roomFilterIds),
    }),
    [subjectFilterIds, teacherFilterIds, roomFilterIds]
  );

  const matchesFilters = useCallback(
    (entry: ScheduleEntry) => {
      if (filterSets.subjects.size > 0 && !filterSets.subjects.has(entry.subject.id)) {
        return false;
      }
      if (filterSets.teachers.size > 0 && !filterSets.teachers.has(entry.teacher.id)) {
        return false;
      }
      if (filterSets.rooms.size > 0 && !filterSets.rooms.has(entry.room.id)) {
        return false;
      }
      return true;
    },
    [filterSets]
  );

  const masterEntries = useMemo(() => masterQuery.data ?? [], [masterQuery.data]);
  const visibleGroupEntries = useMemo(
    () => entries.filter(matchesFilters),
    [entries, matchesFilters]
  );
  const visibleMasterEntries = useMemo(
    () => masterEntries.filter(matchesFilters),
    [masterEntries, matchesFilters]
  );
  const sourceEntries = viewMode === "group" ? entries : masterEntries;

  const flashCell = (date: string, timeSlotId: string, targetGroupId?: string) => {
    setConflictKey(`${date}-${timeSlotId}${targetGroupId ? `-${targetGroupId}` : ""}`);
    setTimeout(() => setConflictKey(null), 900);
  };

  const invalidateSchedule = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["schedule"] });
    queryClient.invalidateQueries({ queryKey: ["schedule-master"] });
  }, [queryClient]);

  const createMutation = useMutation({
    mutationFn: (payload: ScheduleEntryPayload) => scheduleApi.create(payload),
    onSuccess: () => {
      pushToast("Пара добавлена", "success");
      invalidateSchedule();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ScheduleEntryPayload }) =>
      scheduleApi.update(id, payload),
    onSuccess: () => {
      pushToast("Пара сохранена", "success");
      invalidateSchedule();
    },
  });

  const moveMutation = useMutation({
    mutationFn: ({
      entry,
      date,
      timeSlot,
      groupId: targetGroupId,
    }: {
      entry: ScheduleEntry;
      date: string;
      timeSlot: TimeSlot;
      groupId: string;
    }) =>
      scheduleApi.update(entry.id, {
        date,
        timeSlotId: timeSlot.id,
        groupId: targetGroupId,
        subjectId: entry.subject.id,
        teacherId: entry.teacher.id,
        roomId: entry.room.id,
        lessonType: entry.lessonType,
        status: entry.status,
      }),
    onMutate: async (variables) => {
      if (viewMode !== "group") return { previous: undefined };
      await queryClient.cancelQueries({ queryKey: weekKey });
      const previous = useScheduleStore.getState().entries;
      moveEntry(variables.entry.id, variables.date, variables.timeSlot);
      return { previous };
    },
    onError: (error, variables, context) => {
      if (context?.previous) {
        setEntries(context.previous);
      }
      flashCell(
        variables.date,
        variables.timeSlot.id,
        viewMode === "group" ? undefined : variables.groupId
      );
      pushToast(
        error instanceof ApiError ? error.message : "Не удалось перенести пару",
        "error"
      );
    },
    onSuccess: () => {
      pushToast("Пара перенесена", "success");
    },
    onSettled: invalidateSchedule,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => scheduleApi.remove(id),
    onMutate: async (id) => {
      if (viewMode !== "group") return { previous: undefined };
      await queryClient.cancelQueries({ queryKey: weekKey });
      const previous = useScheduleStore.getState().entries;
      removeEntry(id);
      return { previous };
    },
    onError: (error, _id, context) => {
      if (context?.previous) {
        setEntries(context.previous);
      }
      pushToast(
        error instanceof ApiError ? error.message : "Не удалось удалить пару",
        "error"
      );
    },
    onSuccess: () => {
      pushToast("Пара удалена", "success");
    },
    onSettled: invalidateSchedule,
  });

  const publishMutation = useMutation({
    mutationFn: () => {
      if (viewMode === "faculty") {
        return scheduleApi.publish(weekStart, undefined, activeFaculty);
      }
      if (viewMode === "flow") {
        return scheduleApi.publish(weekStart, undefined, undefined, activeCourse);
      }
      return scheduleApi.publish(weekStart, activeGroupId);
    },
    onSuccess: (result) => {
      pushToast(result.message, "success");
      invalidateSchedule();
    },
    onError: (error) => {
      pushToast(
        error instanceof ApiError ? error.message : "Не удалось опубликовать расписание",
        "error"
      );
    },
  });

  const clearMutation = useMutation({
    mutationFn: (payload: {
      startDate: string;
      endDate: string;
      faculty?: string;
      groupIds?: string[];
    }) => scheduleApi.bulkDelete(payload),
    onSuccess: (result) => {
      pushToast(result.message, "success");
      setClearOpen(false);
      invalidateSchedule();
    },
    onError: (error) => {
      pushToast(
        error instanceof ApiError ? error.message : "Не удалось очистить расписание",
        "error"
      );
    },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as DragData | undefined;
    setActiveDrag(data ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const activeData = event.active.data.current as DragData | undefined;
    const overData = event.over?.data.current as DragData | undefined;
    setActiveDrag(null);
    if (!activeData || !overData || overData.type !== "cell") return;

    const { date, timeSlotId } = overData;
    const timeSlot = timeSlots.find((item) => item.id === timeSlotId);
    if (!timeSlot) return;

    const targetGroupId =
      overData.groupId ?? (viewMode === "group" ? activeGroupId : "");
    if (!targetGroupId) return;

    const occupied = sourceEntries.some(
      (entry) =>
        entry.date === date &&
        entry.timeSlot?.id === timeSlotId &&
        entry.group.id === targetGroupId
    );
    const conflictGroupId = viewMode === "group" ? undefined : targetGroupId;

    if (activeData.type === "entry") {
      const entry = sourceEntries.find((item) => item.id === activeData.entryId);
      if (!entry) return;
      if (
        entry.date === date &&
        entry.timeSlot?.id === timeSlotId &&
        entry.group.id === targetGroupId
      ) {
        return;
      }
      if (occupied) {
        flashCell(date, timeSlotId, conflictGroupId);
        pushToast("В этой ячейке уже есть пара", "error");
        return;
      }

      moveMutation.mutate({ entry, date, timeSlot, groupId: targetGroupId });
      return;
    }

    if (
      activeData.type === "subject" ||
      activeData.type === "teacher" ||
      activeData.type === "room"
    ) {
      if (occupied) {
        flashCell(date, timeSlotId, conflictGroupId);
        pushToast("В этой ячейке уже есть пара", "error");
        return;
      }

      setModal({
        date,
        timeSlotId,
        groupId: targetGroupId,
        subjectId: activeData.type === "subject" ? activeData.subjectId : undefined,
        teacherId: activeData.type === "teacher" ? activeData.teacherId : undefined,
        roomId: activeData.type === "room" ? activeData.roomId : undefined,
      });
    }
  };

  const openAddModal = (date?: string, timeSlot?: TimeSlot, targetGroupId?: string) => {
    const targetSlot = timeSlot ?? timeSlots[0];
    const selectedTargetGroup = targetGroupId ?? activeGroupId;
    if (!targetSlot || !weekStart || !selectedTargetGroup) return;
    setModal({
      date: date ?? getWeekDates(weekStart)[0],
      timeSlotId: targetSlot.id,
      groupId: selectedTargetGroup,
    });
  };

  const handleSave = async (payload: ScheduleEntryPayload) => {
    if (modal?.entry) {
      await updateMutation.mutateAsync({ id: modal.entry.id, payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
  };

  const handleEdit = (entry: ScheduleEntry) => {
    setModal({
      date: entry.date,
      timeSlotId: entry.timeSlot.id,
      groupId: entry.group.id,
      entry,
    });
  };

  const activeEntry =
    activeDrag?.type === "entry"
      ? sourceEntries.find((entry) => entry.id === activeDrag.entryId)
      : undefined;
  const activeSubject =
    activeDrag?.type === "subject"
      ? subjects.find((subject) => subject.id === activeDrag.subjectId)
      : undefined;
  const activeTeacher =
    activeDrag?.type === "teacher"
      ? teachers.find((teacher) => teacher.id === activeDrag.teacherId)
      : undefined;
  const activeRoom =
    activeDrag?.type === "room"
      ? rooms.find((room) => room.id === activeDrag.roomId)
      : undefined;

  const selectedGroup = groups.find(
    (group) => group.id === (modal?.groupId ?? activeGroupId)
  );

  return (
    <div className="min-h-screen w-full bg-gray-100 p-3 font-sans md:p-4">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Конструктор расписания</h1>
          <p className="mt-1 text-sm text-gray-500">
            Создавайте пары вручную, перетаскивайте карточки и публикуйте неделю.
          </p>
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveDrag(null)}
        >
          <div
            className={`grid grid-cols-1 gap-4 lg:items-start ${
              sidebarOpen ? "lg:grid-cols-[18rem_minmax(0,1fr)]" : ""
            }`}
          >
            <div className="lg:col-span-full">
              <Toolbar
                groups={groups}
                groupId={activeGroupId}
                onGroupChange={setGroupId}
                viewMode={viewMode}
                onViewModeChange={(mode) => {
                  setViewMode(mode);
                  setActiveDrag(null);
                }}
                level={level}
                onLevelChange={setLevel}
                studyForm={studyForm}
                onStudyFormChange={setStudyForm}
                faculty={activeFaculty}
                faculties={faculties}
                onFacultyChange={setFaculty}
                courses={courses}
                course={activeCourse}
                onCourseChange={setCourse}
                weekStart={weekStart}
                onWeekChange={setWeekOverride}
                onAdd={() => openAddModal()}
                onPublish={() => publishMutation.mutate()}
                onClear={() => setClearOpen(true)}
                publishing={publishMutation.isPending}
                sidebarOpen={sidebarOpen}
                onToggleSidebar={toggleSidebar}
              />
            </div>
            {sidebarOpen ? (
              <Sidebar
                subjects={subjects}
                teachers={teachers}
                rooms={rooms}
                selectedSubjects={subjectFilterIds}
                selectedTeachers={teacherFilterIds}
                selectedRooms={roomFilterIds}
                onToggleSubject={(id) => setSubjectFilterIds((current) => toggleId(current, id))}
                onToggleTeacher={(id) => setTeacherFilterIds((current) => toggleId(current, id))}
                onToggleRoom={(id) => setRoomFilterIds((current) => toggleId(current, id))}
                onResetFilters={() => {
                  setSubjectFilterIds([]);
                  setTeacherFilterIds([]);
                  setRoomFilterIds([]);
                }}
              />
            ) : null}

            <div className="min-w-0">
              {groups.length === 0 && !groupsQuery.isLoading ? (
                <div className="flex min-h-[320px] items-center justify-center rounded-lg border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
                  Нет групп по выбранным критериям
                </div>
              ) : viewMode === "group" ? (
                !activeGroupId || !weekStart || weekQuery.isPending ? (
                  <div className="rounded-lg border border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
                    Загрузка расписания…
                  </div>
                ) : weekQuery.isError ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                    Не удалось загрузить расписание:{" "}
                    {weekQuery.error instanceof Error ? weekQuery.error.message : "ошибка"}
                  </div>
                ) : (
                  <ScheduleGrid
                    weekStart={weekStart}
                    timeSlots={timeSlots}
                    entries={visibleGroupEntries}
                    editable
                    conflictKey={conflictKey}
                    onAdd={(date, timeSlot) => openAddModal(date, timeSlot)}
                    onEdit={handleEdit}
                    onDelete={(entry) => deleteMutation.mutate(entry.id)}
                  />
                )
              ) : !weekStart ||
                (viewMode === "faculty" ? !activeFaculty : activeCourse <= 0) ||
                masterQuery.isPending ? (
                <div className="rounded-lg border border-gray-300 bg-white p-10 text-center text-sm text-gray-500">
                  {groups.length === 0 ? "Нет групп по выбранным критериям" : "Загрузка расписания…"}
                </div>
              ) : masterQuery.isError ? (
                <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                  Не удалось загрузить расписание:{" "}
                  {masterQuery.error instanceof Error ? masterQuery.error.message : "ошибка"}
                </div>
              ) : (
                <MasterScheduleGrid
                  weekStart={weekStart}
                  timeSlots={timeSlots}
                  groups={masterGroups}
                  entries={visibleMasterEntries}
                  editable
                  conflictKey={conflictKey}
                  onAdd={(date, timeSlot, group) => openAddModal(date, timeSlot, group.id)}
                  onEdit={handleEdit}
                  onDelete={(entry) => deleteMutation.mutate(entry.id)}
                />
              )}
            </div>
          </div>

          <DragOverlay dropAnimation={null}>
            {activeEntry ? (
              <div className="w-56 rounded-md border border-gray-300 bg-white p-2 text-sm shadow-lg">
                <div className="font-semibold text-gray-900">{activeEntry.subject.name}</div>
                <div className="text-xs text-gray-500">
                  {activeEntry.teacher.lastName} · ауд. {activeEntry.room.number}
                </div>
              </div>
            ) : activeSubject || activeTeacher || activeRoom ? (
              <div className="rounded-md border border-blue-300 bg-white px-3 py-2 text-sm font-medium text-gray-800 shadow-lg">
                {activeSubject?.name ??
                  (activeTeacher
                    ? `${activeTeacher.lastName} ${activeTeacher.firstName}`
                    : activeRoom
                      ? `ауд. ${activeRoom.number}`
                      : "")}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </div>

      <EntryModal
        key={
          modal
            ? `${modal.date}-${modal.timeSlotId}-${modal.groupId ?? ""}-${
                modal.entry?.id ?? modal.subjectId ?? ""
              }-${modal.teacherId ?? ""}-${modal.roomId ?? ""}`
            : "closed"
        }
        state={modal}
        group={selectedGroup}
        subjects={subjects}
        teachers={teachers}
        rooms={rooms}
        timeSlots={timeSlots}
        onClose={() => setModal(null)}
        onSave={handleSave}
      />

      {clearOpen ? (
        <ClearScheduleModal
          open={clearOpen}
          groups={groups}
          faculties={faculties}
          weekStart={weekStart}
          deleting={clearMutation.isPending}
          onClose={() => setClearOpen(false)}
          onConfirm={(payload) => clearMutation.mutateAsync(payload)}
        />
      ) : null}

      <ToastContainer />
    </div>
  );
}
