"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { scheduleApi } from "@/lib/api";
import type { PublicScheduleButtonSetting } from "@/types/admin";

// --- Иконки (SVG) ---
const DocumentIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block mr-2 align-middle">
    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/>
    <polyline points="14 2 14 8 20 8"/>
    <line x1="16" y1="13" x2="8" y2="13"/>
    <line x1="16" y1="17" x2="8" y2="17"/>
    <line x1="10" y1="9" x2="8" y2="9"/>
  </svg>
);

const HomeIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block mr-2 align-middle">
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
    <polyline points="9 22 9 12 15 12 15 22"/>
  </svg>
);

const BusIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block mr-2 align-middle">
    <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/>
    <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/>
    <circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>
  </svg>
);

const CapIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block mr-2 align-middle">
    <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/>
    <path d="M22 10v6"/>
    <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>
  </svg>
);

const ScalesIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block mr-2 align-middle">
    <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
    <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/>
    <path d="M7 21h10"/>
    <path d="M12 3v18"/>
    <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>
  </svg>
);

const BookIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block mr-2 align-middle">
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
  </svg>
);

const BuildingIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="inline-block mr-2 align-middle">
    <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/>
    <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/>
    <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/>
    <path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>
  </svg>
);

// --- Компоненты ---

function FormBox({ icon, title, href }: { icon: ReactNode; title: string; href: string }) {
  return (
    <Link
      href={href}
      className="w-52 border-2 border-gray-600 bg-[#e5e5e5] px-2 py-3 flex flex-col items-center justify-center text-center shadow-sm transition-all relative z-10 hover:border-blue-500 hover:bg-[#f0f7ff]"
    >
      <div className="flex items-center text-[14px] font-bold text-gray-900 leading-tight">
        {icon}
        <span className="whitespace-pre-wrap">{title}</span>
      </div>
    </Link>
  );
}

function LevelSection({ icon, title, forms }: { icon: ReactNode; title: string; forms: ReactNode }) {
  return (
    <div className="mb-10">
      <h3 className="text-2xl font-normal text-gray-800 mb-6 flex justify-center items-center">
        {icon} {title}
      </h3>
      <div className="flex flex-wrap justify-center gap-10">
        {forms}
      </div>
    </div>
  );
}

function FacultySection({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="mb-14">
      <h2 className="text-3xl font-normal text-gray-800 mb-8 flex justify-center items-center text-center">
        {icon} {title}
      </h2>
      {children}
    </div>
  );
}

function fallbackHref(facultyId: string, levelId: string, formId: string) {
  const params = new URLSearchParams({ faculty: facultyId, level: levelId, form: formId, view: "faculty" });
  return `/public/schedule?${params.toString()}`;
}

function hrefForButton(btn: PublicScheduleButtonSetting | undefined, fallback: string) {
  if (!btn) return fallback;
  const params = new URLSearchParams();
  params.set("view", btn.view || "faculty");
  if (btn.level) params.set("level", btn.level);
  if (btn.form) params.set("form", btn.form);
  if (btn.faculty) params.set("faculty", btn.faculty);
  return `/public/schedule?${params.toString()}`;
}

export default function FacultiesSection() {
  const settingsQuery = useQuery({
    queryKey: ["public-schedule-settings"],
    queryFn: scheduleApi.getPublicScheduleSettings,
    staleTime: 60_000,
  });
  const byKey = new Map((settingsQuery.data?.buttons ?? []).map((b) => [b.key, b]));

  const renderForms = (facultyId: string, levelId: string) => {
    const forms = [
      { id: "fulltime", icon: <DocumentIcon />, title: "Очная\nформа обучения" },
      { id: "extramural", icon: <HomeIcon />, title: "Заочная\nформа обучения" },
      { id: "parttime", icon: <BusIcon />, title: "Очно-заочная\nформа обучения" },
    ];

    return (
      <>
        {forms.map((form) => {
          const key = `${facultyId}-${levelId}-${form.id}`;
          const href = hrefForButton(byKey.get(key), fallbackHref(facultyId, levelId, form.id));
          return (
            <div key={form.id} className="relative flex justify-center">
              <FormBox icon={form.icon} title={form.title} href={href} />
            </div>
          );
        })}
      </>
    );
  };

  return (
    <div className="w-full py-6 relative">
      <FacultySection icon={<BuildingIcon />} title="Факультет государственного и муниципального управления и экономики">
        <LevelSection
          icon={<CapIcon />}
          title="Уровень бакалавриата"
          forms={renderForms("gmu", "bachelor")}
        />
        <LevelSection
          icon={<BookIcon />}
          title="Уровень магистратуры"
          forms={renderForms("gmu", "master")}
        />
      </FacultySection>

      <div className="h-3 w-full bg-gradient-to-r from-gray-200 via-gray-400 to-gray-200 rounded-full my-12 shadow-inner" />

      <FacultySection icon={<ScalesIcon />} title="Юридический факультет">
        <LevelSection
          icon={<CapIcon />}
          title="Уровень бакалавриата"
          forms={renderForms("law", "bachelor")}
        />
        <LevelSection
          icon={<BookIcon />}
          title="Уровень магистратуры"
          forms={renderForms("law", "master")}
        />
      </FacultySection>
    </div>
  );
}