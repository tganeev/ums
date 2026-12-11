"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuthUser } from "@/lib/authStorage";
import {
  firstAllowedAdminPath,
  permissionsForUser,
  sectionForAdminPath,
} from "@/lib/rbac";

const menu = [
  { href: "/admin", label: "Дашборд", icon: "📊", section: "DASHBOARD", exact: true },
  { href: "/admin/teachers", label: "Преподаватели", icon: "👨‍🏫", section: "TEACHERS" },
  { href: "/admin/groups", label: "Группы", icon: "👥", section: "GROUPS" },
  { href: "/admin/subjects", label: "Дисциплины", icon: "📚", section: "SUBJECTS" },
  { href: "/admin/rooms", label: "Аудитории", icon: "🚪", section: "ROOMS" },
  { href: "/admin/time-slots", label: "Временные слоты", icon: "⏰", section: "TIME_SLOTS" },
  { href: "/admin/curriculum", label: "Учебные планы", icon: "📋", section: "CURRICULUM" },
  { href: "/admin/workload", label: "Нагрузка", icon: "⚖️", section: "WORKLOAD" },
  { href: "/admin/generator", label: "Генератор расписания", icon: "✨", section: "GENERATOR" },
  { href: "/admin/ai-assistant", label: "AI Ассистент", icon: "🤖", section: "AI_ASSISTANT" },
  { href: "/admin/schedule-builder", label: "Конструктор расписания", icon: "📅", section: "SCHEDULE_BUILDER" },
  { href: "/admin/conducted-control", label: "Проведение занятий", icon: "✅", section: "CONDUCTED_CONTROL" },
  { href: "/admin/settings", label: "Настройки", icon: "⚙️", section: "SETTINGS", exact: true },
];

function itemClass(active: boolean) {
  return `flex shrink-0 items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors ${
    active
      ? "bg-blue-600 text-white"
      : "text-slate-300 hover:bg-slate-800 hover:text-white"
  }`;
}

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthUser();
  const permissions = permissionsForUser(user);
  const visibleMenu = menu.filter((item) => permissions.includes(item.section));

  useEffect(() => {
    if (!user) return;
    const section = sectionForAdminPath(pathname);
    if (!section || permissions.includes(section)) return;
    const target = firstAllowedAdminPath(user);
    if (target !== pathname) {
      router.replace(target);
    }
  }, [pathname, permissions, router, user]);

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside className="w-full shrink-0 border-b border-gray-200 bg-slate-900 text-slate-100 lg:flex lg:min-h-screen lg:w-72 lg:flex-col lg:border-b-0 lg:border-r">
      <div className="p-5">
        <Link href="/admin" className="block">
          <div className="text-lg font-bold">ИС «Расписание»</div>
          <div className="text-xs text-slate-400">Кабинет деканата</div>
        </Link>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-4 lg:flex-1 lg:flex-col lg:overflow-visible">
        {visibleMenu.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={itemClass(isActive(item.href, item.exact))}
          >
            <span aria-hidden>{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
