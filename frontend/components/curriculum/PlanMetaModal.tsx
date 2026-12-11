"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { X } from "lucide-react";
import { z } from "zod";
import { itemToPayload } from "@/lib/curriculum";
import type { CurriculumPlanDetail, CurriculumPlanPayload } from "@/types/admin";

const schema = z.object({
  directionCode: z.string().min(1, "Укажите код направления"),
  directionName: z.string().min(1, "Укажите название направления"),
  profile: z.string(),
  educationForm: z.string().min(1, "Выберите форму обучения"),
  year: z.number().int().min(2000, "Некорректный год").max(2100, "Некорректный год"),
  totalCredits: z.number().int().min(0, "З.е. не может быть отрицательным"),
});

type FormValues = z.infer<typeof schema>;

interface PlanMetaModalProps {
  mode: "create" | "edit";
  plan?: CurriculumPlanDetail;
  onClose: () => void;
  onSubmit: (payload: CurriculumPlanPayload) => void;
  onDelete?: () => void;
  isSaving?: boolean;
  isDeleting?: boolean;
  error?: string;
}

const INPUT_CLASS =
  "w-full rounded-md border border-[#e5e7eb] bg-white px-3 py-2 text-sm outline-none focus:border-[#3b82f6]";

export default function PlanMetaModal({
  mode,
  plan,
  onClose,
  onSubmit,
  onDelete,
  isSaving = false,
  isDeleting = false,
  error = "",
}: PlanMetaModalProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      directionCode: plan?.directionCode ?? "",
      directionName: plan?.directionName ?? "",
      profile: plan?.profile ?? "",
      educationForm: plan?.educationForm ?? "Очная",
      year: plan?.year ?? new Date().getFullYear(),
      totalCredits: plan?.totalCredits ?? 0,
    },
  });

  const submit = form.handleSubmit((values) => {
    onSubmit({
      ...values,
      items: plan ? plan.items.map(itemToPayload) : [],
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
              {mode === "create" ? "Новый учебный план" : "Редактирование плана"}
            </h2>
            <p className="mt-1 text-sm text-[#6b7280]">
              {mode === "create"
                ? "Заполните сведения о направлении и профиле."
                : "Измените сведения об учебном плане."}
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
              Код направления
            </span>
            <input {...form.register("directionCode")} className={INPUT_CLASS} />
            {form.formState.errors.directionCode ? (
              <span className="mt-1 block text-xs text-red-600">
                {form.formState.errors.directionCode.message}
              </span>
            ) : null}
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[#374151]">
              Название направления
            </span>
            <input {...form.register("directionName")} className={INPUT_CLASS} />
            {form.formState.errors.directionName ? (
              <span className="mt-1 block text-xs text-red-600">
                {form.formState.errors.directionName.message}
              </span>
            ) : null}
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[#374151]">Профиль</span>
            <input {...form.register("profile")} className={INPUT_CLASS} />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-[#374151]">
                Форма обучения
              </span>
              <select {...form.register("educationForm")} className={INPUT_CLASS}>
                <option value="Очная">Очная</option>
                <option value="Очно-заочная">Очно-заочная</option>
                <option value="Заочная">Заочная</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-sm font-medium text-[#374151]">
                Год набора
              </span>
              <input
                type="number"
                {...form.register("year", { valueAsNumber: true })}
                className={INPUT_CLASS}
              />
              {form.formState.errors.year ? (
                <span className="mt-1 block text-xs text-red-600">
                  {form.formState.errors.year.message}
                </span>
              ) : null}
            </label>
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-[#374151]">
              Трудоёмкость плана, з.е.
            </span>
            <input
              type="number"
              min={0}
              {...form.register("totalCredits", { valueAsNumber: true })}
              className={INPUT_CLASS}
            />
            {form.formState.errors.totalCredits ? (
              <span className="mt-1 block text-xs text-red-600">
                {form.formState.errors.totalCredits.message}
              </span>
            ) : null}
          </label>

          {error ? (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {mode === "edit" && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Удалить учебный план вместе со всеми дисциплинами?")) {
                    onDelete();
                  }
                }}
                disabled={isDeleting}
                className="rounded-md border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
              >
                {isDeleting ? "Удаление…" : "Удалить план"}
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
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
          </div>
        </form>
      </div>
    </div>
  );
}
