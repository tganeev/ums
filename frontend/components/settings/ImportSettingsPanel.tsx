"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileSpreadsheet, Save } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { CurriculumImportSettings } from "@/types/admin";

const INPUT_CLASS =
  "w-full rounded-md border border-[#e5e7eb] bg-white px-3 py-2 text-sm outline-none focus:border-[#3b82f6]";

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function ImportSettingsPanel() {
  const settingsQuery = useQuery({
    queryKey: ["admin", "curriculum-import-settings"],
    queryFn: adminApi.getCurriculumImportSettings,
  });

  if (settingsQuery.isPending) {
    return (
      <div className="rounded-[10px] border border-[#e5e7eb] bg-white p-6 text-sm text-[#6b7280] shadow-sm">
        Загрузка настроек импорта…
      </div>
    );
  }

  if (settingsQuery.isError || !settingsQuery.data) {
    return (
      <div className="rounded-[10px] border border-red-200 bg-white p-6 text-sm text-red-600 shadow-sm">
        {messageOf(settingsQuery.error, "Не удалось загрузить настройки импорта")}
      </div>
    );
  }

  return <ImportSettingsForm initial={settingsQuery.data} />;
}

function ImportSettingsForm({ initial }: { initial: CurriculumImportSettings }) {
  const queryClient = useQueryClient();
  const [titleSheetName, setTitleSheetName] = useState(initial.titleSheetName);
  const [planSheetName, setPlanSheetName] = useState(initial.planSheetName);
  const [ignoredSheets, setIgnoredSheets] = useState(
    initial.ignoredSheets.join("\n"),
  );
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  const saveMutation = useMutation({
    mutationFn: (payload: CurriculumImportSettings) =>
      adminApi.updateCurriculumImportSettings(payload),
    onSuccess: (settings) => {
      queryClient.setQueryData(["admin", "curriculum-import-settings"], settings);
      setNotice("Настройки импорта сохранены.");
      setError("");
    },
    onError: (saveError) => {
      setNotice("");
      setError(messageOf(saveError, "Не удалось сохранить настройки импорта"));
    },
  });

  const save = () => {
    setNotice("");
    setError("");
    saveMutation.mutate({
      titleSheetName: titleSheetName.trim(),
      planSheetName: planSheetName.trim(),
      ignoredSheets: ignoredSheets
        .split(/[\n,;]+/)
        .map((value) => value.trim())
        .filter(Boolean),
    });
  };

  const downloadTemplate = async () => {
    setError("");
    setDownloading(true);
    try {
      await adminApi.downloadCurriculumImportTemplate();
    } catch (downloadError) {
      setError(messageOf(downloadError, "Не удалось скачать шаблон"));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="rounded-[10px] border border-[#e5e7eb] bg-white p-5 shadow-sm md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#111827]">
            <FileSpreadsheet size={18} className="text-[#3b82f6]" />
            Настройки импорта учебных планов
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-[#6b7280]">
            Укажите, какие листы Excel использовать при импорте. Остальные листы
            будут проигнорированы.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadTemplate}
          disabled={downloading}
          className="inline-flex items-center gap-2 rounded-md border border-[#e5e7eb] bg-white px-3.5 py-2 text-sm hover:bg-[#f9fafb] disabled:opacity-50"
        >
          <Download size={15} />
          {downloading ? "Скачивание…" : "Скачать шаблон"}
        </button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#374151]">
            Лист с титульными сведениями
          </span>
          <input
            value={titleSheetName}
            onChange={(event) => setTitleSheetName(event.target.value)}
            className={INPUT_CLASS}
            placeholder="Титул"
          />
          <span className="mt-1 block text-xs text-[#9ca3af]">
            Код и название направления, профиль, форма обучения, год, уровень.
          </span>
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#374151]">
            Лист с дисциплинами
          </span>
          <input
            value={planSheetName}
            onChange={(event) => setPlanSheetName(event.target.value)}
            className={INPUT_CLASS}
            placeholder="План"
          />
          <span className="mt-1 block text-xs text-[#9ca3af]">
            Индекс, дисциплина, семестры, з.е., часы и формы контроля.
          </span>
        </label>
      </div>

      <label className="mt-4 block">
        <span className="mb-1 block text-sm font-medium text-[#374151]">
          Дополнительно игнорируемые листы
        </span>
        <textarea
          value={ignoredSheets}
          onChange={(event) => setIgnoredSheets(event.target.value)}
          rows={4}
          className={INPUT_CLASS}
          placeholder={"ПланСвод\nКомпетенции\nПрактики"}
        />
        <span className="mt-1 block text-xs text-[#9ca3af]">
          По одному названию в строке. Листы, не совпадающие с листами импорта,
          игнорируются автоматически.
        </span>
      </label>

      {error ? (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="mt-4 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {notice}
        </div>
      ) : null}

      <div className="mt-5 flex justify-end border-t border-[#e5e7eb] pt-4">
        <button
          type="button"
          onClick={save}
          disabled={saveMutation.isPending}
          className="inline-flex items-center gap-2 rounded-md bg-[#3b82f6] px-4 py-2 text-sm font-medium text-white hover:bg-[#2563eb] disabled:opacity-50"
        >
          <Save size={15} />
          {saveMutation.isPending ? "Сохранение…" : "Сохранить настройки"}
        </button>
      </div>
    </section>
  );
}
