// frontend/lib/api.ts
import type {
  ConflictCheckPayload,
  ConflictResponse,
  Group,
  PublishResponse,
  Room,
  ScheduleEntry,
  ScheduleEntryPayload,
  ScheduleStatus,
  Subject,
  Teacher,
  TimeSlot,
} from "@/types/schedule";

const API_BASE_URL =
  (process.env.NEXT_PUBLIC_API_BASE || "/api").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  conflicts: string[];

  constructor(message: string, status: number, conflicts: string[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.conflicts = conflicts;
  }
}

export async function fetchApi<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const headers: HeadersInit = {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(
      errorData.message || "API request failed",
      response.status,
      errorData.conflicts || []
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  return text ? (JSON.parse(text) as T) : (undefined as T);
}


export async function fetchApiBlob(
  endpoint: string,
  options: RequestInit = {}
): Promise<Blob> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const headers: HeadersInit = {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };
  const response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(
      errorData.message || "API request failed",
      response.status,
      errorData.conflicts || []
    );
  }
  return response.blob();
}

export const scheduleApi = {
  getGroups: (params?: { level?: string; form?: string; faculty?: string }) => {
    const query = new URLSearchParams();
    if (params?.level) query.set("level", params.level);
    if (params?.form) query.set("form", params.form);
    if (params?.faculty) query.set("faculty", params.faculty);
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return fetchApi<Group[]>(`/groups${suffix}`);
  },
  getFaculties: (params?: { level?: string; form?: string }) => {
    const query = new URLSearchParams();
    if (params?.level) query.set("level", params.level);
    if (params?.form) query.set("form", params.form);
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return fetchApi<string[]>(`/admin/faculties${suffix}`);
  },

  getPublicScheduleSettings: () => fetchApi<import("@/types/admin").PublicScheduleSettings>("/public/schedule-settings"),
  getTeachers: () => fetchApi<Teacher[]>("/teachers"),
  getSubjects: () => fetchApi<Subject[]>("/subjects"),
  getRooms: () => fetchApi<Room[]>("/rooms"),
  getTimeSlots: () => fetchApi<TimeSlot[]>("/time-slots"),

  getWeek: (groupId: string, weekStart: string, status?: ScheduleStatus) => {
    const params = new URLSearchParams({ groupId, weekStart });
    if (status) params.set("status", status);
    return fetchApi<ScheduleEntry[]>(`/schedule?${params.toString()}`);
  },

  create: (payload: ScheduleEntryPayload) =>
    fetchApi<ScheduleEntry>("/schedule", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: ScheduleEntryPayload) =>
    fetchApi<ScheduleEntry>(`/schedule/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    fetchApi<void>(`/schedule/${id}`, { method: "DELETE" }),

  checkConflict: (payload: ConflictCheckPayload) =>
    fetchApi<ConflictResponse>("/schedule/check-conflict", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMasterView: (filters: {
    faculty?: string;
    course?: number;
    weekStart: string;
    status?: ScheduleStatus;
  }) => {
    const params = new URLSearchParams({ weekStart: filters.weekStart });
    if (filters.faculty) params.set("faculty", filters.faculty);
    if (filters.course) params.set("course", String(filters.course));
    if (filters.status) params.set("status", filters.status);
    return fetchApi<ScheduleEntry[]>(`/schedule/master-view?${params.toString()}`);
  },

  publish: (weekStart: string, groupId?: string, faculty?: string, course?: number) =>
    fetchApi<PublishResponse>("/schedule/publish", {
      method: "POST",
      body: JSON.stringify({ weekStart, groupId, faculty, course }),
    }),

  bulkDelete: (payload: {
    startDate: string;
    endDate: string;
    faculty?: string;
    groupIds?: string[];
  }) => {
    const params = new URLSearchParams({
      startDate: payload.startDate,
      endDate: payload.endDate,
    });
    if (payload.faculty) params.set("faculty", payload.faculty);
    payload.groupIds?.forEach((groupId) => params.append("groupIds", groupId));
    return fetchApi<{ deleted: number; message: string }>(
      `/schedule/bulk?${params.toString()}`,
      { method: "DELETE" }
    );
  },
};
