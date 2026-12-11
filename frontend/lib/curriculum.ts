import type { CurriculumPlanItem, CurriculumPlanItemPayload } from "@/types/admin";

export function pluralRu(value: number, forms: [string, string, string]): string {
  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

export function moduleBadgeClass(moduleType: string): string {
  const value = moduleType.toLowerCase();
  if (value.includes("вариатив") || value.includes("формируем")) {
    return "bg-[#fef3c7] text-[#92400e]";
  }
  if (value.includes("практик")) {
    return "bg-[#ecfdf5] text-[#047857]";
  }
  if (value.includes("гиа") || value.includes("итогов")) {
    return "bg-[#f5f3ff] text-[#6d28d9]";
  }
  if (value.includes("фтд") || value.includes("факультатив")) {
    return "bg-[#f9fafb] text-[#6b7280]";
  }
  if (value.includes("обязат")) {
    return "bg-[#eff6ff] text-[#3b82f6]";
  }
  return "bg-[#eff6ff] text-[#3b82f6]";
}

export function assessmentBadgeClass(assessmentForm: string): string {
  return assessmentForm === "Экзамен"
    ? "bg-[#fef3c7] text-[#92400e]"
    : "border border-[#e5e7eb] bg-[#f9fafb] text-[#6b7280]";
}

export function itemToPayload(item: CurriculumPlanItem): CurriculumPlanItemPayload {
  return {
    index: item.index ?? "",
    subjectName: item.subjectName,
    department: item.department ?? "",
    semester: item.semester,
    moduleType: item.moduleType,
    credits: item.credits,
    totalHours: item.totalHours,
    lectureHours: item.lectureHours,
    practiceHours: item.practiceHours,
    labHours: item.labHours,
    selfStudyHours: item.selfStudyHours,
    controlHours: item.controlHours,
    assessmentForm: item.assessmentForm,
  };
}
