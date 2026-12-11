"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import { pluralRu } from "@/lib/curriculum";
import type {
  CurriculumImportResult,
  CurriculumPlanSummary,
} from "@/types/admin";

type ImportOutcome =
  | { kind: "excel"; result: CurriculumImportResult }
  | { kind: "json"; plans: CurriculumPlanSummary[] };

interface CurriculumImportModalProps {
  onClose: () => void;
  onImported: (result?: CurriculumImportResult) => void | Promise<void>;
}

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function isSupported(file: File) {
  const name = file.name.toLowerCase();
  return name.endsWith(".xlsx") || name.endsWith(".xls") || name.endsWith(".json");
}

export default function CurriculumImportModal({
  onClose,
  onImported,
}: CurriculumImportModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const [outcome, setOutcome] = useState<ImportOutcome | null>(null);

  const importMutation = useMutation({
    mutationFn: async (selected: File): Promise<ImportOutcome> => {
      if (selected.name.toLowerCase().endsWith(".json")) {
        const plans = await adminApi.importCurriculumPlanFile(selected);
        return { kind: "json", plans };
      }
      const result = await adminApi.importCurriculumPlanExcel(selected);
      return { kind: "excel", result };
    },
    onSuccess: async (result) => {
      setProgress(100);
      setOutcome(result);
      setError("");
      await onImported(result.kind === "excel" ? result.result : undefined);
    },
    onError: (importError) => {
      setProgress(0);
      setError(messageOf(importError, "Не удалось импортировать учебный план"));
    },
  });

  useEffect(() => {
    if (!importMutation.isPending) return;
    const timer = window.setInterval(() => {
      setProgress((current) => (current >= 88 ? current : current + 6));
    }, 250);
    return () => window.clearInterval(timer);
  }, [importMutation.isPending]);

  const chooseFile = (selected: File | null) => {
    if (!selected) return;
    if (!isSupported(selected)) {
      setError("Поддерживаются файлы .xlsx, .xls и .json.");
      return;
    }
    setFile(selected);
    setError("");
    setOutcome(null);
    setProgress(0);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (importMutation.isPending) return;
    chooseFile(event.dataTransfer.files?.[0] ?? null);
  };

  const downloadTemplate = async () => {
    setError("");
    try {
      await adminApi.downloadCurriculumImportTemplate();
    } catch (downloadError) {
      setError(messageOf(downloadError, "Не удалось скачать шаблон"));
    }
  };

  const isPending = importMutation.isPending;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isPending) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#e5e7eb] px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-[#1f2937]">
              Импорт учебного плана из Excel
            </h2>
            <p className="mt-1 text-sm text-[#6b7280]">
              Загрузите рабочий учебный план (.xlsx или .xls) или JSON-файл.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="text-[#9ca3af] hover:text-[#374151] disabled:opacity-40"
            aria-label="Закрыть"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {!outcome ? (
            <>
              <div className="rounded-lg border border-[#dbeafe] bg-[#eff6ff] p-4 text-sm text-[#1e3a8a]">
                <div className="font-medium">Как подготовить файл</div>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-[13px]">
                  <li>
                    Лист <b>«Титул»</b> — код и название направления, профиль,
                    форма обучения, год начала подготовки и квалификация.
                  </li>
                  <li>
                    Лист <b>«План»</b> — дисциплины, семестры, з.е., часы нагрузки
                    и формы контроля.
                  </li>
                  <li>
                    Остальные листы (ПланСвод, Компетенции, Практики и др.)
                    игнорируются.
                  </li>
                  <li>
                    Поддерживаются объединённые ячейки и блоки «Курс / Семестр».
                  </li>
                </ul>
                <button
                  type="button"
                  onClick={downloadTemplate}
                  className="mt-3 inline-flex items-center gap-2 rounded-md border border-[#bfdbfe] bg-white px-3 py-1.5 text-xs font-medium text-[#1d4ed8] hover:bg-[#dbeafe]"
                >
                  <Download size={14} />
                  Скачать шаблон Excel
                </button>
              </div>

              <div
                onDragOver={(event) => event.preventDefault()}
                onDrop={onDrop}
                className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors ${
                  file
                    ? "border-[#3b82f6] bg-[#eff6ff]"
                    : "border-[#d1d5db] bg-[#f9fafb]"
                }`}
              >
                <FileSpreadsheet size={36} className="text-[#3b82f6]" />
                <div className="mt-3 text-sm font-medium text-[#1f2937]">
                  {file ? file.name : "Перетащите файл сюда"}
                </div>
                <p className="mt-1 text-xs text-[#6b7280]">
                  или выберите файл на компьютере
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".xlsx,.xls,.json"
                  className="sr-only"
                  onChange={(event) => {
                    chooseFile(event.target.files?.[0] ?? null);
                    event.target.value = "";
                  }}
                  disabled={isPending}
                />
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={isPending}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#e5e7eb] bg-white px-3.5 py-2 text-sm hover:bg-[#f3f4f6] disabled:opacity-50"
                >
                  <Upload size={15} />
                  Выбрать файл
                </button>
              </div>

              {isPending ? (
                <div>
                  <div className="mb-1 flex items-center justify-between text-xs text-[#6b7280]">
                    <span>Импорт и разбор файла…</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#e5e7eb]">
                    <div
                      className="h-full rounded-full bg-[#3b82f6] transition-[width] duration-300"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              ) : null}

              {error ? (
                <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}

              <div className="flex justify-end gap-2 border-t border-[#e5e7eb] pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isPending}
                  className="rounded-md border border-[#e5e7eb] bg-white px-4 py-2 text-sm text-[#374151] hover:bg-[#f9fafb] disabled:opacity-50"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!file) return;
                    setProgress(8);
                    importMutation.mutate(file);
                  }}
                  disabled={!file || isPending}
                  className="rounded-md bg-[#3b82f6] px-4 py-2 text-sm font-medium text-white hover:bg-[#2563eb] disabled:opacity-50"
                >
                  {isPending ? "Импорт…" : "Импортировать"}
                </button>
              </div>
            </>
          ) : (
            <ImportResult outcome={outcome} onClose={onClose} />
          )}
        </div>
      </div>
    </div>
  );
}

function ImportResult({
  outcome,
  onClose,
}: {
  outcome: ImportOutcome;
  onClose: () => void;
}) {
  if (outcome.kind === "json") {
    const count = outcome.plans.length;
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800">
          <CheckCircle2 size={22} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-medium">
              Импортировано учебных планов: {count}
            </div>
            <p className="mt-1 text-sm">
              Список учебных планов обновлён.
            </p>
          </div>
        </div>
        <div className="flex justify-end border-t border-[#e5e7eb] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#3b82f6] px-4 py-2 text-sm font-medium text-white hover:bg-[#2563eb]"
          >
            Готово
          </button>
        </div>
      </div>
    );
  }

  const { result } = outcome;
  const { plan } = result;
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800">
        <CheckCircle2 size={22} className="mt-0.5 shrink-0" />
        <div>
          <div className="font-medium">
            Импортировано {result.importedItems}{" "}
            {pluralRu(result.importedItems, ["дисциплина", "дисциплины", "дисциплин"])}.
            Найдено {result.semestersFound}{" "}
            {pluralRu(result.semestersFound, ["семестр", "семестра", "семестров"])}.
          </div>
          <p className="mt-1 text-sm">
            Учебный план сохранён и доступен в библиотеке.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-[#e5e7eb] bg-[#f9fafb] p-4">
        <div className="text-xs font-medium uppercase tracking-wide text-[#9ca3af]">
          {plan.directionCode || "Без кода"}
        </div>
        <div className="mt-1 text-base font-semibold text-[#1f2937]">
          {plan.directionName}
        </div>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-[#6b7280]">Профиль</dt>
            <dd className="text-[#1f2937]">{plan.profile || "—"}</dd>
          </div>
          <div>
            <dt className="text-[#6b7280]">Уровень</dt>
            <dd className="text-[#1f2937]">{plan.level || "—"}</dd>
          </div>
          <div>
            <dt className="text-[#6b7280]">Форма обучения</dt>
            <dd className="text-[#1f2937]">{plan.educationForm}</dd>
          </div>
          <div>
            <dt className="text-[#6b7280]">Год начала подготовки</dt>
            <dd className="text-[#1f2937]">{plan.year ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-[#6b7280]">Трудоёмкость</dt>
            <dd className="text-[#1f2937]">{plan.totalCredits} з.е.</dd>
          </div>
          <div>
            <dt className="text-[#6b7280]">Дисциплин в плане</dt>
            <dd className="text-[#1f2937]">{plan.items.length}</dd>
          </div>
        </dl>
      </div>

      {result.ignoredSheets.length > 0 ? (
        <p className="text-xs text-[#6b7280]">
          Проигнорированы листы: {result.ignoredSheets.join(", ")}.
        </p>
      ) : null}

      {result.warnings.length > 0 ? (
        <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <ul className="list-disc space-y-1 pl-4">
            {result.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex justify-end border-t border-[#e5e7eb] pt-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-md bg-[#3b82f6] px-4 py-2 text-sm font-medium text-white hover:bg-[#2563eb]"
        >
          Готово
        </button>
      </div>
    </div>
  );
}
