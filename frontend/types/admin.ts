export interface ChartPoint {
  name: string;
  value: number;
}

export interface CurriculumDeficit {
  groupId: string;
  groupName: string;
  subjectId: string;
  subjectName: string;
  plannedHours: number;
  actualHours: number;
  deficit: number;
}

export interface TeacherOverload {
  teacherId: string;
  teacherName: string;
  pairs: number;
  limit: number;
}

export interface DashboardStats {
  groupsCount: number;
  teachersCount: number;
  entriesThisWeek: number;
  teacherWorkload: ChartPoint[];
  lessonTypeDistribution: ChartPoint[];
  dayLoad: ChartPoint[];
  curriculumDeficits: CurriculumDeficit[];
  overloadedTeachers: TeacherOverload[];
}

export interface WorkloadItem {
  teacherId: string;
  teacherName: string;
  department: string;
  totalPairs: number;
  weeklyAverage: number;
  lecturePairs: number;
  practicePairs: number;
  labPairs: number;
}

export interface CurriculumItem {
  id: string;
  subjectId: string;
  subjectName: string;
  totalHours: number;
  lectureHours: number;
  practiceHours: number;
  actualLectureHours: number;
  actualPracticeHours: number;
  actualTotalHours: number;
  deficitHours: number;
}

export interface CurriculumResponse {
  groupId: string;
  groupName: string;
  items: CurriculumItem[];
}

export interface CurriculumPayload {
  groupId: string;
  subjectId: string;
  totalHours: number;
  lectureHours: number;
  practiceHours: number;
}

export interface CurriculumPlanSummary {
  id: string;
  directionCode: string | null;
  directionName: string;
  profile: string | null;
  educationForm: string;
  level: string | null;
  year: number | null;
  totalCredits: number;
  itemCount: number;
  credits: number;
  totalHours: number;
  lectureHours: number;
  practiceHours: number;
  selfStudyHours: number;
}

export interface CurriculumPlanItem {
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
}

export interface CurriculumPlanDetail {
  id: string;
  directionCode: string | null;
  directionName: string;
  profile: string | null;
  educationForm: string;
  level: string | null;
  year: number | null;
  totalCredits: number;
  items: CurriculumPlanItem[];
}

export interface CurriculumPlanItemPayload {
  index: string;
  subjectName: string;
  department: string;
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
}

export interface CurriculumPlanPayload {
  directionCode: string;
  directionName: string;
  profile: string;
  educationForm: string;
  level?: string | null;
  year: number;
  totalCredits: number;
  items: CurriculumPlanItemPayload[];
}

export interface CurriculumImportResult {
  plan: CurriculumPlanDetail;
  importedItems: number;
  semestersFound: number;
  ignoredSheets: string[];
  warnings: string[];
}

export interface CurriculumImportSettings {
  titleSheetName: string;
  planSheetName: string;
  ignoredSheets: string[];
}


export interface PublicScheduleButtonSetting {
  key: string;
  label: string;
  view: "group" | "flow" | "faculty";
  level: "" | "BACHELOR" | "MASTER";
  form: "" | "Очная" | "Заочная" | "Очно-заочная";
  faculty: string;
}

export interface PublicScheduleSettings {
  defaultView: "group" | "flow" | "faculty";
  defaultLevel: "" | "BACHELOR" | "MASTER";
  defaultForm: "" | "Очная" | "Заочная" | "Очно-заочная";
  defaultFaculty: string;
  buttons: PublicScheduleButtonSetting[];
}
