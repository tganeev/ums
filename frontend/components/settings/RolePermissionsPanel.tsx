"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApi } from "@/lib/adminApi";
import type { RolePermissions, RoleSummary } from "@/types/rbac";

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default function RolePermissionsPanel({
  role,
  onSaved,
}: {
  role: RoleSummary;
  onSaved?: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const queryKey = ["admin", "role-permissions", role.id] as const;
  const permissionsQuery = useQuery({
    queryKey,
    queryFn: () => adminApi.getRolePermissions(role.id),
  });

  const mutation = useMutation({
    mutationFn: (payload: RolePermissions) =>
      adminApi.updateRolePermissions(role.id, {
        permissions: payload.permissions.map((item) => ({
          sectionCode: item.sectionCode,
          hasAccess: item.hasAccess,
        })),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKey, data);
      onSaved?.("Права роли сохранены.");
    },
  });

  const data = permissionsQuery.data;
  const isAdmin = role.code === "ADMIN";
  const disabled = isAdmin || mutation.isPending || permissionsQuery.isLoading;

  const toggle = (sectionCode: string, checked: boolean) => {
    if (!data || disabled) return;
    if (sectionCode === "SETTINGS" && role.code !== "ADMIN") return;
    mutation.mutate({
      ...data,
      permissions: data.permissions.map((item) =>
        item.sectionCode === sectionCode
          ? { ...item, hasAccess: checked }
          : item,
      ),
    });
  };

  return (
    <div className="rounded-[10px] border border-[#e5e7eb] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-[#111827]">
            {role.name}
            <span className="ml-2 rounded-md bg-[#f3f4f6] px-2 py-0.5 text-xs font-normal text-[#6b7280]">
              {role.code}
            </span>
          </h3>
          <p className="mt-1 text-[13px] text-[#6b7280]">
            Отметьте разделы, которые будут доступны этой роли.
          </p>
        </div>
        {mutation.isPending ? (
          <span className="text-xs text-[#6b7280]">Сохранение…</span>
        ) : null}
      </div>

      {isAdmin ? (
        <div className="mt-3 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 text-xs text-[#1d4ed8]">
          Администратор всегда имеет полный доступ ко всем разделам.
        </div>
      ) : null}

      {mutation.isError ? (
        <div className="mt-3 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-sm text-[#b91c1c]">
          {messageOf(mutation.error, "Не удалось сохранить права")}
        </div>
      ) : null}

      {permissionsQuery.isLoading ? (
        <div className="mt-4 text-sm text-[#6b7280]">Загрузка прав…</div>
      ) : permissionsQuery.isError ? (
        <div className="mt-4 text-sm text-[#b91c1c]">
          {messageOf(permissionsQuery.error, "Не удалось загрузить права")}
        </div>
      ) : (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {(data?.permissions ?? []).map((item) => {
            const locked = item.sectionCode === "SETTINGS" && role.code !== "ADMIN";
            const itemDisabled = disabled || locked;
            return (
              <label
                key={item.sectionCode}
                className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm ${
                  item.hasAccess
                    ? "border-[#bfdbfe] bg-[#f8fbff] text-[#111827]"
                    : "border-[#e5e7eb] bg-white text-[#6b7280]"
                } ${itemDisabled ? "cursor-not-allowed opacity-80" : "cursor-pointer hover:border-[#93c5fd]"}`}
              >
                <input
                  type="checkbox"
                  checked={item.hasAccess}
                  disabled={itemDisabled}
                  onChange={(event) => toggle(item.sectionCode, event.target.checked)}
                  className="h-4 w-4 rounded border-[#d1d5db] text-[#3b82f6] focus:ring-[#3b82f6]"
                />
                <span>{item.label}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
