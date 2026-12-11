"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { X } from "lucide-react";
import { z } from "zod";
import type { CurriculumPlanItemPayload } from "@/types/admin";

const schema = z.object({
  index: z.string(),
  subjectName: z.string().min(1, "Укажите название дисциплины"),
  department: z.string(),
  semester: z.number().int().min(1, "Семестр должен быть не меньше 1").max(12),
  moduleType: z.string().min(1),
  credits: z.number().int().min(0),
  totalHours: z.number().int().min(0),
  lectureHours: z.number().int().min(0),
  practiceHours: z.number().int().min(0),
  labHours: z.number().int().min(0),
  selfStudyHours: z.number().int().min(0),
  controlHours: z.number().int().min(0),
  assessmentForm: z.string().min(1),
});

type FormValues = z.infer<typeof schema>;

interface PlanItemModalProps {
  planTitle: string;
  defaultSemester?: number;
  onClose: () => void;
  onSubmit: (payload: CurriculumPlanItemPayload) => void;
  isSaving?: boolean;
  error?: string;
}

const INPUT_CLASS =
  "w-full rounded-md border border-[#e5e7eb] bg-white px-3 py-2 text-sm outline-none focus:border-[#3b82f6]";
const LABEL_CLASS = "mb-1 block text-sm font-medium text-[#374151]";

const NUMBER_FIELDS = [
  ["credits", "З.е."],
  ["totalHours", "Всего часов"],
  ["lectureHours", "Лекции"],
  ["practiceHours", "Практика"],
  ["labHours", "Лабораторные"],
  ["selfStudyHours", "Самостоятельная работа"],
  ["controlHours", "Контроль"],
] as const;

export default function PlanItemModal({
  planTitle,
  defaultSemester = 1,
  onClose,
  onSubmit,
  isSaving = false,
  error = "",
}: PlanItemModalProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      index: "",
      subjectName: "",
      department: "",
      semester: defaultSemester,
      moduleType: "Обязательная",
      credits: 0,
      totalHours: 0,
      lectureHours: 0,
      practiceHours: 0,
      labHours: 0,
      selfStudyHours: 0,
      controlHours: 0,
      assessmentForm: "Зачет",
    },
  });

  const submit = form.handleSubmit((values) => onSubmit(values));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-[#1f2937]">Добавить дисциплину</h2>
            <p className="mt-1 text-sm text-[#6b7280]">{planTitle}</p>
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
            <span className={LABEL_CLASS}>Дисциплина</span>
            <input {...form.register("subjectName")} className={INPUT_CLASS} />
            {form.formState.errors.subjectName ? (
              <span className="mt-1 block text-xs text-red-600">
                {form.formState.errors.subjectName.message}
              </span>
            ) : null}
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={LABEL_CLASS}>Индекс</span>
              <input
                {...form.register("index")}
                placeholder="Б1.О.01"
                className={INPUT_CLASS}
              />
            </label>
            <label className="block">
              <span className={LABEL_CLASS}>Кафедра</span>
              <input {...form.register("department")} className={INPUT_CLASS} />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className={LABEL_CLASS}>Семестр</span>
              <input
                type="number"
                min={1}
                max={12}
                {...form.register("semester", { valueAsNumber: true })}
                className={INPUT_CLASS}
              />
              {form.formState.errors.semester ? (
                <span className="mt-1 block text-xs text-red-600">
                  {form.formState.errors.semester.message}
                </span>
              ) : null}
            </label>
            <label className="block">
              <span className={LABEL_CLASS}>Модуль</span>
              <select {...form.register("moduleType")} className={INPUT_CLASS}>
                <option value="Обязательная">Обязательная</option>
                <option value="Вариативная">Вариативная</option>
                <option value="Практика">Практика</option>
                <option value="ГИА">ГИА</option>
                <option value="ФТД">ФТД</option>
                <option value="Прочее">Прочее</option>
              </select>
            </label>
            <label className="block">
              <span className={LABEL_CLASS}>Форма контроля</span>
              <select {...form.register("assessmentForm")} className={INPUT_CLASS}>
                <option value="Экзамен">Экзамен</option>
                <option value="Зачет">Зачет</option>
                <option value="Зачет с оценкой">Зачет с оценкой</option>
                <option value="Курсовая работа">Курсовая работа</option>
              </select>
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {NUMBER_FIELDS.map(([name, label]) => (
              <label key={name} className="block">
                <span className={LABEL_CLASS}>{label}</span>
                <input
                  type="number"
                  min={0}
                  {...form.register(name, { valueAsNumber: true })}
                  className={INPUT_CLASS}
                />
                {form.formState.errors[name] ? (
                  <span className="mt-1 block text-xs text-red-600">
                    {form.formState.errors[name]?.message}
                  </span>
                ) : null}
              </label>
            ))}
          </div>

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
              {isSaving ? "Сохранение…" : "Добавить"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
