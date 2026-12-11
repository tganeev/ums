export type LessonType = "LECTURE" | "PRACTICE" | "LAB";

export type ScheduleStatus = "DRAFT" | "PUBLISHED";

export interface Teacher {
  id: string;
  lastName: string;
  firstName: string;
  middleName?: string | null;
  department: string;
}

export interface Group {
  id: string;
  name: string;
  faculty: string;
  course: number;
  studyForm?: string | null;
  educationLevel?: 'BACHELOR' | 'MASTER' | string | null;
}

export interface Subject {
  id: string;
  name: string;
}

export interface Room {
  id: string;
  number: string;
  building?: string | null;
  capacity?: number | null;
}

export interface TimeSlot {
  id: string;
  pairNumber: number;
  startTime: string;
  endTime: string;
}

export interface ScheduleEntry {
  id: string;
  date: string;
  timeSlot: TimeSlot;
  group: Group;
  subject: Subject;
  teacher: Teacher;
  room: Room;
  lessonType: LessonType;
  status: ScheduleStatus;
}

export interface ScheduleEntryPayload {
  date: string;
  timeSlotId: string;
  groupId: string;
  subjectId: string;
  teacherId: string;
  roomId: string;
  lessonType: LessonType;
  status?: ScheduleStatus;
}

export interface ConflictCheckPayload {
  date: string;
  timeSlotId: string;
  teacherId?: string;
  roomId?: string;
  excludeId?: string;
}

export interface ConflictResponse {
  conflict: boolean;
  conflicts: string[];
  message: string;
}

export interface PublishResponse {
  published: number;
  message: string;
}

export const LESSON_TYPE_LABEL: Record<LessonType, string> = {
  LECTURE: "ЛК",
  PRACTICE: "ПЗ",
  LAB: "ЛБ",
};
