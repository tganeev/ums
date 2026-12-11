"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarRange, Save } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { PublicScheduleButtonSetting, PublicScheduleSettings } from "@/types/admin";

const INPUT_CLASS =
  "w-full rounded-md border border-[#e5e7eb] bg-white px-3 py-2 text-sm outline-none focus:border-[#3b82f6]";

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function PublicScheduleSettingsPanel() {
  const settingsQuery = useQuery({
    queryKey: ["admin", "public-schedule-settings"],
    queryFn: adminApi.getPublicScheduleSettings,
  });

  if (settingsQuery.isPending) {
    return <div className="rounded-[10px] border border-[#e5e7eb] bg-white p-6 text-sm text-[#6b7280] shadow-sm">Загрузка настроек расписания…</div>;
  }
  if (settingsQuery.isError || !settingsQuery.data) {
    return <div className="rounded-[10px] border border-red-200 bg-white p-6 text-sm text-red-600 shadow-sm">{messageOf(settingsQuery.error, "Не удалось загрузить настройки расписания")}</div>;
  }

  return <Form initial={settingsQuery.data} />;
}

function Form({ initial }: { initial: PublicScheduleSettings }) {
  const queryClient = useQueryClient();
  const [defaultView, setDefaultView] = useState(initial.defaultView);
  const [defaultLevel, setDefaultLevel] = useState(initial.defaultLevel);
  const [defaultForm, setDefaultForm] = useState(initial.defaultForm);
  const [defaultFaculty, setDefaultFaculty] = useState(initial.defaultFaculty);
  const [buttons, setButtons] = useState<PublicScheduleButtonSetting[]>(initial.buttons ?? []);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const saveMutation = useMutation({
    mutationFn: (payload: PublicScheduleSettings) => adminApi.updatePublicScheduleSettings(payload),
    onSuccess: (settings) => {
      queryClient.setQueryData(["admin", "public-schedule-settings"], settings);
      setNotice("Настройки публичного расписания сохранены.");
      setError("");
    },
    onError: (saveError) => {
      setNotice("");
      setError(messageOf(saveError, "Не удалось сохранить настройки"));
    },
  });

  const updateButton = (key: string, patch: Partial<PublicScheduleButtonSetting>) => {
    setButtons((prev) => prev.map((b) => (b.key === key ? { ...b, ...patch } : b)));
  };

  return (
    <section className="rounded-[10px] border border-[#e5e7eb] bg-white p-5 shadow-sm md:p-6">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-[#111827]">
          <CalendarRange size={18} className="text-[#3b82f6]" />
          Публичное расписание
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-[#6b7280]">
          Настройки по умолчанию применяются при открытии `/schedule` или `/public/schedule` без параметров. Для каждой кнопки главной страницы можно задать свой фильтр.
        </p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#374151]">Вид по умолчанию</span>
          <select value={defaultView} onChange={(e) => setDefaultView(e.target.value as PublicScheduleSettings["defaultView"])} className={INPUT_CLASS}>
            <option value="faculty">Вид факультета</option>
            <option value="flow">Вид потока</option>
            <option value="group">Вид группы</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#374151]">Уровень по умолчанию</span>
          <select value={defaultLevel} onChange={(e) => setDefaultLevel(e.target.value as PublicScheduleSettings["defaultLevel"])} className={INPUT_CLASS}>
            <option value="">Все уровни</option>
            <option value="BACHELOR">Бакалавриат</option>
            <option value="MASTER">Магистратура</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#374151]">Форма по умолчанию</span>
          <select value={defaultForm} onChange={(e) => setDefaultForm(e.target.value as PublicScheduleSettings["defaultForm"])} className={INPUT_CLASS}>
            <option value="">Все формы</option>
            <option value="Очная">Очная</option>
            <option value="Заочная">Заочная</option>
            <option value="Очно-заочная">Очно-заочная</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-[#374151]">Факультет по умолчанию</span>
          <input value={defaultFaculty} onChange={(e) => setDefaultFaculty(e.target.value)} className={INPUT_CLASS} placeholder="Оставьте пустым для авто-выбора" />
        </label>
      </div>

      <div className="mt-6 border-t border-[#e5e7eb] pt-5">
        <h3 className="text-sm font-semibold text-[#111827]">Кнопки на главной странице</h3>
        <p className="mt-1 text-xs text-[#6b7280]">Для каждой кнопки задайте вид и фильтры, которые откроются при клике.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#e5e7eb] text-left text-xs uppercase tracking-wide text-[#6b7280]">
                <th className="px-2 py-2">Кнопка</th>
                <th className="px-2 py-2">Вид</th>
                <th className="px-2 py-2">Уровень</th>
                <th className="px-2 py-2">Форма</th>
                <th className="px-2 py-2">Факультет</th>
              </tr>
            </thead>
            <tbody>
              {buttons.map((btn) => (
                <tr key={btn.key} className="border-b border-[#f3f4f6] align-top">
                  <td className="px-2 py-2 font-medium text-[#374151] whitespace-nowrap">{btn.label}</td>
                  <td className="px-2 py-2 min-w-[150px]">
                    <select value={btn.view} onChange={(e) => updateButton(btn.key, { view: e.target.value as PublicScheduleButtonSetting["view"] })} className={INPUT_CLASS}>
                      <option value="faculty">Вид факультета</option>
                      <option value="flow">Вид потока</option>
                      <option value="group">Вид группы</option>
                    </select>
                  </td>
                  <td className="px-2 py-2 min-w-[150px]">
                    <select value={btn.level} onChange={(e) => updateButton(btn.key, { level: e.target.value as PublicScheduleButtonSetting["level"] })} className={INPUT_CLASS}>
                      <option value="">Все</option>
                      <option value="BACHELOR">Бакалавриат</option>
                      <option value="MASTER">Магистратура</option>
                    </select>
                  </td>
                  <td className="px-2 py-2 min-w-[160px]">
                    <select value={btn.form} onChange={(e) => updateButton(btn.key, { form: e.target.value as PublicScheduleButtonSetting["form"] })} className={INPUT_CLASS}>
                      <option value="">Все</option>
                      <option value="Очная">Очная</option>
                      <option value="Заочная">Заочная</option>
                      <option value="Очно-заочная">Очно-заочная</option>
                    </select>
                  </td>
                  <td className="px-2 py-2 min-w-[260px]">
                    <input value={btn.faculty} onChange={(e) => updateButton(btn.key, { faculty: e.target.value })} className={INPUT_CLASS} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {error ? <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div> : null}
      {notice ? <div className="mt-4 rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-700">{notice}</div> : null}

      <div className="mt-5 flex justify-end border-t border-[#e5e7eb] pt-4">
        <button
          type="button"
          onClick={() => { setNotice(""); setError(""); saveMutation.mutate({ defaultView, defaultLevel, defaultForm, defaultFaculty: defaultFaculty.trim(), buttons }); }}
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
