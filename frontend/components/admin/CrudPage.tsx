"use client";

import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldValues, type Resolver } from "react-hook-form";
import type { ZodType } from "zod";

export interface CrudField {
  name: string;
  label: string;
  type?: "text" | "number" | "time" | "select";
  placeholder?: string;
  options?: { label: string; value: string }[];
}

interface CrudApi<T, P> {
  list: () => Promise<T[]>;
  create: (payload: P) => Promise<T>;
  update: (id: string, payload: P) => Promise<T>;
  remove: (id: string) => Promise<void>;
}

interface CrudPageProps<T extends { id: string }, P> {
  title: string;
  description: string;
  queryKey: readonly unknown[];
  columns: ColumnDef<T>[];
  fields: CrudField[];
  schema: ZodType;
  defaultValues: FieldValues;
  api: CrudApi<T, P>;
  toPayload: (values: FieldValues) => P;
  fromItem?: (item: T) => FieldValues;
}

export default function CrudPage<T extends { id: string }, P>({
  title,
  description,
  queryKey,
  columns,
  fields,
  schema,
  defaultValues,
  api,
  toPayload,
  fromItem,
}: CrudPageProps<T, P>) {
  const queryClient = useQueryClient();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [mutationError, setMutationError] = useState("");

  const query = useQuery({ queryKey, queryFn: api.list });
  const rows = query.data ?? [];

  const form = useForm<FieldValues>({
    resolver: zodResolver(schema as never) as unknown as Resolver<FieldValues>,
    defaultValues,
  });

  const saveMutation = useMutation({
    mutationFn: async (values: FieldValues) => {
      const payload = toPayload(values);
      if (editing) {
        return api.update(editing.id, payload);
      }
      return api.create(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
      setOpen(false);
      setEditing(null);
      setMutationError("");
      form.reset(defaultValues);
    },
    onError: (error) => {
      setMutationError(error instanceof Error ? error.message : "Не удалось сохранить запись");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.remove(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setMutationError("");
    form.reset(defaultValues);
    setOpen(true);
  };

  const openEdit = (item: T) => {
    setEditing(item);
    setMutationError("");
    form.reset(fromItem ? fromItem(item) : item);
    setOpen(true);
  };

  const handleDelete = (item: T) => {
    if (window.confirm("Удалить запись?")) {
      deleteMutation.mutate(item.id);
    }
  };

  const allColumns = useMemo<ColumnDef<T>[]>(
    () => [
      ...columns,
      {
        id: "actions",
        header: "Действия",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openEdit(row.original)}
              className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-50"
            >
              Изменить
            </button>
            <button
              type="button"
              onClick={() => handleDelete(row.original)}
              className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
            >
              Удалить
            </button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [columns]
  );

  const table = useReactTable({
    data: rows,
    columns: allColumns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const submit = form.handleSubmit((values) => {
    setMutationError("");
    saveMutation.mutate(values);
  });

  return (
    <div className="p-4 md:p-6">
      <div className="mx-auto flex max-w-6xl flex-col gap-4">
        <div className="flex flex-col gap-3 rounded-lg border border-gray-300 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            <p className="mt-1 text-sm text-gray-500">{description}</p>
          </div>
          <div className="flex items-center gap-2">
            <input
              value={globalFilter}
              onChange={(event) => setGlobalFilter(event.target.value)}
              placeholder="Поиск…"
              className="rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <button
              type="button"
              onClick={openCreate}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Добавить
            </button>
          </div>
        </div>

        {deleteMutation.isError ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {deleteMutation.error instanceof Error
              ? deleteMutation.error.message
              : "Не удалось удалить запись"}
          </div>
        ) : null}

        <div className="overflow-x-auto rounded-lg border border-gray-300 bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3 font-medium">
                      {header.isPlaceholder ? null : (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className={header.column.getCanSort() ? "hover:text-gray-800" : ""}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getIsSorted() === "asc"
                            ? " ↑"
                            : header.column.getIsSorted() === "desc"
                              ? " ↓"
                              : ""}
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-gray-100">
              {query.isPending ? (
                <tr>
                  <td colSpan={allColumns.length} className="px-4 py-10 text-center text-gray-500">
                    Загрузка…
                  </td>
                </tr>
              ) : query.isError ? (
                <tr>
                  <td colSpan={allColumns.length} className="px-4 py-10 text-center text-red-600">
                    {query.error instanceof Error ? query.error.message : "Ошибка загрузки"}
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={allColumns.length} className="px-4 py-10 text-center text-gray-500">
                    Записей пока нет
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3 text-gray-700">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  {editing ? "Редактирование" : "Новая запись"}
                </h2>
                <p className="text-sm text-gray-500">{title}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-xl leading-none text-gray-400 hover:text-gray-700"
                aria-label="Закрыть"
              >
                ×
              </button>
            </div>

            <form onSubmit={submit} className="space-y-4">
              {fields.map((field) => {
                const error = form.formState.errors[field.name]?.message;
                const inputClass =
                  "w-full rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500";
                return (
                  <label key={field.name} className="block">
                    <span className="mb-1 block text-sm font-medium text-gray-700">
                      {field.label}
                    </span>
                    {field.type === "select" ? (
                      <select {...form.register(field.name)} className={inputClass}>
                        {field.options?.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type ?? "text"}
                        placeholder={field.placeholder}
                        step={field.type === "number" ? "1" : undefined}
                        {...form.register(field.name, {
                          valueAsNumber: field.type === "number",
                        })}
                        className={inputClass}
                      />
                    )}
                    {error ? (
                      <span className="mt-1 block text-xs text-red-600">{String(error)}</span>
                    ) : null}
                  </label>
                );
              })}

              {mutationError ? (
                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {mutationError}
                </div>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saveMutation.isPending ? "Сохранение…" : "Сохранить"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
