export interface GroupProgressPeriod {
  plannedHours: number;
  actualHours: number;
  totalPlanHours: number;
  plannedPercent: number;
  actualPercent: number;
  executionPercent: number;
}

export interface GroupProgressSummary {
  id: string;
  name: string;
  faculty: string;
  course: number;
  studyForm: string | null;
  educationLevel: 'BACHELOR' | 'MASTER' | string | null;
  curriculumPlanId: string | null;
  planCode: string | null;
  planName: string | null;
  planProfile: string | null;
  planEducationForm: string | null;
  planYear: number | null;
  week: GroupProgressPeriod;
  semester: GroupProgressPeriod;
  year: GroupProgressPeriod;
  total: GroupProgressPeriod;
  canPromote: boolean;
}

export interface GroupPlanItemProgress {
  id: string;
  index: string | null;
  subjectName: string;
  department: string | null;
  semester: number;
  moduleType: string;
  credits: number;
  totalHours: number;
  lectureHours: number;
  practiceHours: number;
  labHours: number;
  selfStudyHours: number;
  controlHours: number;
  assessmentForm: string;
  plannedHours: number;
  actualHours: number;
  plannedPercent: number;
  actualPercent: number;
  executionPercent: number;
}

export interface GroupProgressDetail extends GroupProgressSummary {
  items: GroupPlanItemProgress[];
}

export interface GroupProgressPayload {
  name: string;
  faculty: string;
  course: number;
  studyForm: string;
  educationLevel: 'BACHELOR' | 'MASTER';
  curriculumPlanId: string | null;
}
