export type ConductedStatus = "CONDUCTED" | "NOT_CONDUCTED";

export interface ConductedLesson {
  id: string;
  reportId: string | null;
  date: string;
  pairNumber: number | null;
  startTime: string | null;
  endTime: string | null;
  groupName: string | null;
  subjectName: string | null;
  roomNumber: string | null;
  teacherName: string | null;
  lessonType: string | null;
  status: ConductedStatus;
}
