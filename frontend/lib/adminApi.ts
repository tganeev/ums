import { fetchApi, fetchApiBlob } from "@/lib/api";
import type {
  CurriculumItem,
  CurriculumPayload,
  CurriculumImportResult,
  CurriculumImportSettings,
  CurriculumPlanDetail,
  CurriculumPlanPayload,
  CurriculumPlanSummary,
  CurriculumResponse,
  DashboardStats,
  WorkloadItem,
} from "@/types/admin";
import type { Group, Room, Subject, Teacher, TimeSlot } from "@/types/schedule";
import type {
  GroupProgressDetail,
  GroupProgressPayload,
  GroupProgressSummary,
} from "@/types/groups";
import type { ConductedLesson, ConductedStatus } from "@/types/conducted";
import type {
  RolePermissions,
  RolePermissionsPayload,
  RoleSummary,
  UserPayload,
  UserSummary,
} from "@/types/rbac";

export type TeacherPayload = Omit<Teacher, "id">;
export type GroupPayload = Omit<Group, "id">;
export type SubjectPayload = Omit<Subject, "id">;
export type RoomPayload = Omit<Room, "id">;
export type TimeSlotPayload = Omit<TimeSlot, "id">;

export const adminApi = {
  getDashboard: () => fetchApi<DashboardStats>("/admin/dashboard-stats"),
  getWorkload: () => fetchApi<WorkloadItem[]>("/admin/workload"),
  getCurriculum: (groupId: string) =>
    fetchApi<CurriculumResponse>(`/admin/curriculum/${groupId}`),
  createCurriculum: (payload: CurriculumPayload) =>
    fetchApi<CurriculumItem>("/admin/curriculum", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateCurriculum: (id: string, payload: CurriculumPayload) =>
    fetchApi<CurriculumItem>(`/admin/curriculum/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteCurriculum: (id: string) =>
    fetchApi<void>(`/admin/curriculum/${id}`, { method: "DELETE" }),
  generateMockData: () =>
    fetchApi<{ message: string }>("/admin/generate-mock-data", { method: "POST" }),

  getCurriculumPlans: () =>
    fetchApi<CurriculumPlanSummary[]>("/admin/curriculums"),
  getCurriculumPlan: (id: string) =>
    fetchApi<CurriculumPlanDetail>(`/admin/curriculums/${id}`),
  createCurriculumPlan: (payload: CurriculumPlanPayload) =>
    fetchApi<CurriculumPlanSummary>("/admin/curriculums", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateCurriculumPlan: (id: string, payload: CurriculumPlanPayload) =>
    fetchApi<CurriculumPlanSummary>(`/admin/curriculums/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteCurriculumPlan: (id: string) =>
    fetchApi<void>(`/admin/curriculums/${id}`, { method: "DELETE" }),
  importCurriculumPlanFile: (file: File, curriculumId?: string) => {
    const form = new FormData();
    form.append("file", file);
    const query = curriculumId ? `?curriculumId=${encodeURIComponent(curriculumId)}` : "";
    return fetchApi<CurriculumPlanSummary[]>(`/admin/curriculums/import${query}`, {
      method: "POST",
      body: form,
    });
  },
  importCurriculumPlanExcel: (file: File, curriculumId?: string) => {
    const form = new FormData();
    form.append("file", file);
    const query = curriculumId ? `?curriculumId=${encodeURIComponent(curriculumId)}` : "";
    return fetchApi<CurriculumImportResult>(`/admin/curriculum/import-excel${query}`, {
      method: "POST",
      body: form,
    });
  },
  getCurriculumImportSettings: () =>
    fetchApi<CurriculumImportSettings>("/admin/curriculum/import-settings"),
  updateCurriculumImportSettings: (payload: CurriculumImportSettings) =>
    fetchApi<CurriculumImportSettings>("/admin/curriculum/import-settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  getPublicScheduleSettings: () =>
    fetchApi<import("@/types/admin").PublicScheduleSettings>("/admin/public-schedule-settings"),
  updatePublicScheduleSettings: (payload: import("@/types/admin").PublicScheduleSettings) =>
    fetchApi<import("@/types/admin").PublicScheduleSettings>("/admin/public-schedule-settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  downloadCurriculumImportTemplate: async () => {
    const blob = await fetchApiBlob("/admin/curriculum/import-template");
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement("a");
      link.href = url;
      link.download = "curriculum-import-template.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      URL.revokeObjectURL(url);
    }
  },

  getTeachers: () => fetchApi<Teacher[]>("/teachers"),
  createTeacher: (payload: TeacherPayload) =>
    fetchApi<Teacher>("/teachers", { method: "POST", body: JSON.stringify(payload) }),
  updateTeacher: (id: string, payload: TeacherPayload) =>
    fetchApi<Teacher>(`/teachers/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteTeacher: (id: string) =>
    fetchApi<void>(`/teachers/${id}`, { method: "DELETE" }),

  getGroupProgressList: () => fetchApi<GroupProgressSummary[]>("/admin/groups"),
  getGroupProgress: (id: string) => fetchApi<GroupProgressDetail>(`/admin/groups/${id}`),
  createGroupProgress: (payload: GroupProgressPayload) =>
    fetchApi<GroupProgressDetail>("/admin/groups", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateGroupProgress: (id: string, payload: GroupProgressPayload) =>
    fetchApi<GroupProgressDetail>(`/admin/groups/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteGroupProgress: (id: string) =>
    fetchApi<void>(`/admin/groups/${id}`, { method: "DELETE" }),
  promoteGroup: (id: string) =>
    fetchApi<GroupProgressDetail>(`/admin/groups/${id}/promote`, { method: "PUT" }),

  getUsers: () => fetchApi<UserSummary[]>("/admin/users"),
  createUser: (payload: UserPayload) =>
    fetchApi<UserSummary>("/admin/users", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateUser: (id: string, payload: UserPayload) =>
    fetchApi<UserSummary>(`/admin/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  getRoles: () => fetchApi<RoleSummary[]>("/admin/roles"),
  getRolePermissions: (id: string) =>
    fetchApi<RolePermissions>(`/admin/roles/${id}/permissions`),
  updateRolePermissions: (id: string, payload: RolePermissionsPayload) =>
    fetchApi<RolePermissions>(`/admin/roles/${id}/permissions`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  getConductedSchedule: (weekStart: string) =>
    fetchApi<ConductedLesson[]>(
      `/admin/conducted-schedule?weekStart=${encodeURIComponent(weekStart)}`,
    ),
  updateConductedStatus: (entryId: string, status: ConductedStatus) =>
    fetchApi<ConductedLesson>(
      `/admin/conducted-schedule/${entryId}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ status }),
      },
    ),

  getGroups: () => fetchApi<Group[]>("/groups"),
  createGroup: (payload: GroupPayload) =>
    fetchApi<Group>("/groups", { method: "POST", body: JSON.stringify(payload) }),
  updateGroup: (id: string, payload: GroupPayload) =>
    fetchApi<Group>(`/groups/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteGroup: (id: string) =>
    fetchApi<void>(`/groups/${id}`, { method: "DELETE" }),

  getSubjects: () => fetchApi<Subject[]>("/subjects"),
  createSubject: (payload: SubjectPayload) =>
    fetchApi<Subject>("/subjects", { method: "POST", body: JSON.stringify(payload) }),
  updateSubject: (id: string, payload: SubjectPayload) =>
    fetchApi<Subject>(`/subjects/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteSubject: (id: string) =>
    fetchApi<void>(`/subjects/${id}`, { method: "DELETE" }),

  getRooms: () => fetchApi<Room[]>("/rooms"),
  createRoom: (payload: RoomPayload) =>
    fetchApi<Room>("/rooms", { method: "POST", body: JSON.stringify(payload) }),
  updateRoom: (id: string, payload: RoomPayload) =>
    fetchApi<Room>(`/rooms/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteRoom: (id: string) =>
    fetchApi<void>(`/rooms/${id}`, { method: "DELETE" }),

  getTimeSlots: () => fetchApi<TimeSlot[]>("/time-slots"),
  createTimeSlot: (payload: TimeSlotPayload) =>
    fetchApi<TimeSlot>("/time-slots", { method: "POST", body: JSON.stringify(payload) }),
  updateTimeSlot: (id: string, payload: TimeSlotPayload) =>
    fetchApi<TimeSlot>(`/time-slots/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteTimeSlot: (id: string) =>
    fetchApi<void>(`/time-slots/${id}`, { method: "DELETE" }),
};
