"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { X } from "lucide-react";
import { z } from "zod";
import type { GroupProgressPayload, GroupProgressSummary } from "@/types/groups";
import type { CurriculumPlanSummary } from "@/types/admin";

const schema = z.object({
  name: z.string().min(1, "Укажите название группы"),
  faculty: z.string().min(1, "Укажите факультет"),
  course: z.number().int().min(1, "Курс от 1 до 6").max(6, "Курс от 1 до 6"),
  studyForm: z.string().min(1, "Укажите форму обучения"),
  educationLevel: z.enum(["BACHELOR", "MASTER"]),
  curriculumPlanId: z.string(),
});

type FormValues = z.infer<typeof schema>;

interface GroupModalProps {
  mode: "create" | "edit";
  group?: GroupProgressSummary;
  plans: CurriculumPlanSummary[];
  onClose: () => void;
  onSubmit: (payload: GroupProgressPayload) => void;
  isSaving?: boolean;
  error?: string;
}

const INPUT_CLASS =
  "w-full rounded-md border border-[#e5e7eb] bg-white px-3 py-2 text-sm outline-none focus:border-[#3b82f6]";

function planLabel(plan: CurriculumPlanSummary): string {
  const code = plan.directionCode ? `${plan.directionCode} · ` : "";
  const year = plan.year ? ` (${plan.year})` : "";
  return `${code}${plan.directionName}${year}`;
}

export default function GroupModal({
  mode,
  group,
  plans,
  onClose,
  onSubmit,
  isSaving = false,
  error = "",
}: GroupModalProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: group?.name ?? "",
      faculty: group?.faculty ?? "",
      course: group?.course ?? 1,
      studyForm: group?.studyForm ?? "Очная",
      educationLevel: (group?.educationLevel as "BACHELOR" | "MASTER" | undefined) ?? "BACHELOR",
      curriculumPlanId: group?.curriculumPlanId ?? "",
    },
  });

  const submit = form.handleSubmit((values) => {
    onSubmit({
      ...values,
      curriculumPlanId: values.curriculumPlanId || null,
    });
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#1f2937]">
              {mode === "create" ? "Новая группа" : "Редактирование группы"}
            </h2>
            <p className="mt-1 text-sm text-[#6b7280]">
              {mode === "create"
                ? "Укажите сведения о группе и назначьте учебный план."
                : "Измените сведения о группе или привязку к учебному плану."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#9ca3af] hover:text-[#374151]"
            aria-label="Закрыть"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[#374151]">
              Название группы
            </span>
            <input {...form.register("name")} className={INPUT_CLASS} placeholder="ОБГ-21-3" />
            {form.formState.errors.name ? (
              <span className="mt-1 block text-xs text-red-600">
                {form.formState.errors.name.message}
              </span>
            ) : null}
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[#374151]">Факультет</span>
            <input
              {...form.register("faculty")}
              className={INPUT_CLASS}
              placeholder="Факультет государственного управления"
            />
            {form.formState.errors.faculty ? (
              <span className="mt-1 block text-xs text-red-600">
                {form.formState.errors.faculty.message}
              </span>
            ) : null}
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-[#374151]">Курс</span>
              <input
                type="number"
                min={1}
                max={6}
                {...form.register("course", { valueAsNumber: true })}
                className={INPUT_CLASS}
              />
              {form.formState.errors.course ? (
                <span className="mt-1 block text-xs text-red-600">
                  {form.formState.errors.course.message}
                </span>
              ) : null}
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-[#374151]">
                Форма обучения
              </span>
              <select {...form.register("studyForm")} className={INPUT_CLASS}>
                <option value="Очная">Очная</option>
                <option value="Очно-заочная">Очно-заочная</option>
                <option value="Заочная">Заочная</option>
              </select>
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[#374151]">
              Уровень образования
            </span>
            <select {...form.register("educationLevel")} className={INPUT_CLASS}>
              <option value="BACHELOR">Бакалавриат</option>
              <option value="MASTER">Магистратура</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[#374151]">
              Учебный план
            </span>
            <select {...form.register("curriculumPlanId")} className={INPUT_CLASS}>
              <option value="">Не назначен</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {planLabel(plan)}
                </option>
              ))}
            </select>
          </label>

          {error ? (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#e5e7eb] bg-white px-4 py-2 text-sm text-[#374151] hover:bg-[#f9fafb]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-md bg-[#3b82f6] px-4 py-2 text-sm font-medium text-white hover:bg-[#2563eb] disabled:opacity-50"
            >
              {isSaving ? "Сохранение…" : "Сохранить"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
