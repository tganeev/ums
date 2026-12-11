"use client";

import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { Pencil, Plus, X } from "lucide-react";
import { adminApi } from "@/lib/adminApi";
import type { Teacher } from "@/types/schedule";
import type { RoleSummary, UserPayload, UserSummary } from "@/types/rbac";

interface UserForm {
  fullName: string;
  login: string;
  password: string;
  role: string;
  teacherId: string;
}

const EMPTY_FORM: UserForm = {
  fullName: "",
  login: "",
  password: "",
  role: "TEACHER",
  teacherId: "",
};

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function teacherFullName(teacher: Teacher) {
  return [teacher.lastName, teacher.firstName, teacher.middleName]
    .filter(Boolean)
    .join(" ");
}

export default function UsersSettings() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<UserSummary | null>(null);
  const [form, setForm] = useState<UserForm>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const usersQuery = useQuery({
    queryKey: ["admin", "users"],
    queryFn: adminApi.getUsers,
  });
  const rolesQuery = useQuery({
    queryKey: ["admin", "roles"],
    queryFn: adminApi.getRoles,
  });
  const teachersQuery = useQuery({
    queryKey: ["admin", "teachers"],
    queryFn: adminApi.getTeachers,
  });

  const users = usersQuery.data ?? [];
  const roles = rolesQuery.data ?? [];
  const teachers = useMemo(() => teachersQuery.data ?? [], [teachersQuery.data]);

  const saveMutation = useMutation({
    mutationFn: (payload: UserPayload) =>
      editing
        ? adminApi.updateUser(editing.id, payload)
        : adminApi.createUser(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
      setModalOpen(false);
      setEditing(null);
      setFormError("");
      setNotice(editing ? "Пользователь обновлён." : "Пользователь создан.");
    },
    onError: (error) => setFormError(messageOf(error, "Не удалось сохранить пользователя")),
  });

  const openCreate = () => {
    const defaultRole =
      roles.find((role) => role.code === "TEACHER") ??
      roles.find((role) => role.code !== "ADMIN") ??
      roles[0];
    setEditing(null);
    setForm({ ...EMPTY_FORM, role: defaultRole?.code ?? "TEACHER" });
    setFormError("");
    setNotice("");
    setModalOpen(true);
  };

  const openEdit = useCallback((user: UserSummary) => {
    const linkedTeacher =
      teachers.find((teacher) => teacher.id === user.teacherId) ??
      (user.role === "TEACHER"
        ? teachers.find((teacher) => teacherFullName(teacher) === user.fullName)
        : undefined);
    setEditing(user);
    setForm({
      fullName: linkedTeacher ? teacherFullName(linkedTeacher) : user.fullName,
      login: user.login,
      password: "",
      role: user.role,
      teacherId: linkedTeacher?.id ?? user.teacherId ?? "",
    });
    setFormError("");
    setNotice("");
    setModalOpen(true);
  }, [teachers]);

  const changeRole = (roleCode: string) => {
    if (roleCode !== "TEACHER") {
      setForm({ ...form, role: roleCode, teacherId: "" });
      return;
    }
    const linkedTeacher =
      teachers.find((teacher) => teacher.id === form.teacherId) ??
      teachers.find((teacher) => teacherFullName(teacher) === form.fullName.trim());
    setForm({
      ...form,
      role: roleCode,
      teacherId: linkedTeacher?.id ?? "",
      fullName: linkedTeacher ? teacherFullName(linkedTeacher) : "",
    });
  };

  const changeTeacher = (teacherId: string) => {
    const teacher = teachers.find((item) => item.id === teacherId);
    setForm({
      ...form,
      teacherId: teacherId,
      fullName: teacher ? teacherFullName(teacher) : "",
    });
  };

  const columns = useMemo<ColumnDef<UserSummary>[]>(
    () => [
      {
        header: "ФИО",
        accessorKey: "fullName",
        cell: ({ row }) => (
          <span className="font-medium text-[#111827]">{row.original.fullName}</span>
        ),
      },
      {
        header: "Логин",
        accessorKey: "login",
        cell: ({ row }) => <span className="text-[#374151]">{row.original.login}</span>,
      },
      {
        header: "Роль",
        accessorKey: "roleName",
        cell: ({ row }) => (
          <span className="inline-flex rounded-md bg-[#eff6ff] px-2.5 py-1 text-xs font-medium text-[#2563eb]">
            {row.original.roleName}
          </span>
        ),
      },
      {
        header: "Преподаватель",
        accessorKey: "teacherName",
        cell: ({ row }) => (
          <span className="text-[#6b7280]">{row.original.teacherName ?? "—"}</span>
        ),
      },
      {
        id: "actions",
        header: "",
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => openEdit(row.original)}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[#2563eb] hover:bg-[#eff6ff]"
          >
            <Pencil size={13} />
            Изменить
          </button>
        ),
      },
    ],
    [openEdit],
  );

  const table = useReactTable({
    data: users,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    if (!editing && !form.password.trim()) {
      setFormError("Укажите пароль");
      return;
    }
    saveMutation.mutate({
      fullName: form.fullName.trim(),
      login: form.login.trim(),
      password: form.password,
      role: form.role,
      teacherId: form.teacherId || null,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#111827]">Пользователи системы</h2>
          <p className="mt-1 text-[13px] text-[#6b7280]">
            Учётные записи сотрудников и преподавателей, роли и привязка к кафедре.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#3b82f6] px-3.5 py-[7px] text-sm font-medium text-white hover:bg-[#2563eb]"
        >
          <Plus size={15} />
          Добавить пользователя
        </button>
      </div>

      {notice ? (
        <div className="rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] px-3 py-2 text-sm text-[#166534]">
          {notice}
        </div>
      ) : null}

      <div className="overflow-hidden rounded-[10px] border border-[#e5e7eb] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead className="bg-[#f9fafb] text-xs uppercase tracking-wide text-[#6b7280]">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3 font-medium">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-t border-[#f3f4f6] hover:bg-[#f9fafb]">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
              {!users.length ? (
                <tr>
                  <td colSpan={columns.length} className="px-4 py-8 text-center text-[#9ca3af]">
                    {usersQuery.isLoading ? "Загрузка…" : "Пользователей пока нет"}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <form
            onSubmit={submit}
            className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-semibold text-[#111827]">
                {editing ? "Редактировать пользователя" : "Новый пользователь"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-[#9ca3af] hover:bg-[#f3f4f6] hover:text-[#374151]"
              >
                <X size={18} />
              </button>
            </div>

            {formError ? (
              <div className="mt-4 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#b91c1c]">
                {formError}
              </div>
            ) : null}

            <div className="mt-4 space-y-3">
              {form.role === "TEACHER" ? (
                <Field label="ФИО">
                  <select
                    required
                    value={form.teacherId}
                    onChange={(event) => changeTeacher(event.target.value)}
                    className={inputClass}
                  >
                    <option value="">Выберите преподавателя</option>
                    {teachers.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacherFullName(teacher)}
                      </option>
                    ))}
                  </select>
                </Field>
              ) : (
                <Field label="ФИО">
                  <input
                    required
                    value={form.fullName}
                    onChange={(event) => setForm({ ...form, fullName: event.target.value })}
                    placeholder="Иванов Иван Иванович"
                    className={inputClass}
                  />
                </Field>
              )}
              <Field label="Логин">
                <input
                  required
                  value={form.login}
                  onChange={(event) => setForm({ ...form, login: event.target.value })}
                  placeholder="ivanov"
                  className={inputClass}
                />
              </Field>
              <Field label={editing ? "Новый пароль (необязательно)" : "Пароль"}>
                <input
                  type="password"
                  required={!editing}
                  value={form.password}
                  onChange={(event) => setForm({ ...form, password: event.target.value })}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </Field>
              <Field label="Роль">
                <select
                  value={form.role}
                  onChange={(event) => changeRole(event.target.value)}
                  className={inputClass}
                >
                  {roles.map((role: RoleSummary) => (
                    <option key={role.id} value={role.code}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-[#e5e7eb] px-3.5 py-[7px] text-sm text-[#374151] hover:bg-[#f9fafb]"
              >
                Отмена
              </button>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="rounded-lg bg-[#3b82f6] px-3.5 py-[7px] text-sm font-medium text-white hover:bg-[#2563eb] disabled:opacity-60"
              >
                {saveMutation.isPending ? "Сохранение…" : "Сохранить"}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[13px] font-medium text-[#374151]">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-lg border border-[#e5e7eb] bg-white px-3 py-2 text-sm text-[#111827] outline-none focus:border-[#3b82f6]";
