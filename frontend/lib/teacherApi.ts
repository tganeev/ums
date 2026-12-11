import { fetchApi } from "@/lib/api";
import type { ConductedLesson, ConductedStatus } from "@/types/conducted";

export const teacherApi = {
  getSchedule: (weekStart: string) =>
    fetchApi<ConductedLesson[]>(
      `/teacher/schedule?weekStart=${encodeURIComponent(weekStart)}`,
    ),
  updateStatus: (entryId: string, status: ConductedStatus) =>
    fetchApi<ConductedLesson>(`/teacher/schedule/${entryId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    }),
};
