"use client";

import type { Group, ScheduleEntry, TimeSlot } from "@/types/schedule";
import { LESSON_TYPE_LABEL } from "@/types/schedule";
import { formatTimeRange, getWeekDates, WEEK_DAYS } from "@/lib/date";

interface Props {
  weekStart: string;
  timeSlots: TimeSlot[];
  groups: Group[];
  entries: ScheduleEntry[];
}

function teacherName(entry: ScheduleEntry): string {
  const { lastName, firstName, middleName } = entry.teacher;
  const initials = [firstName, middleName]
    .filter(Boolean)
    .map((part) => `${part?.[0] ?? ""}.`)
    .join("");
  return `${lastName}${initials ? ` ${initials}` : ""}`.trim();
}

function formatDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function PublicScheduleView({ weekStart, timeSlots, groups, entries }: Props) {
  const dates = getWeekDates(weekStart);
  const slots = timeSlots.length > 0 ? timeSlots : [];
  const entriesByKey = new Map<string, ScheduleEntry[]>();

  for (const entry of entries) {
    const key = `${entry.date}|${entry.timeSlot.id}|${entry.group.id}`;
    const bucket = entriesByKey.get(key) ?? [];
    bucket.push(entry);
    entriesByKey.set(key, bucket);
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1100px] border-collapse text-[13px] text-black">
        <thead>
          <tr>
            <th className="border border-black bg-gray-200 px-2 py-2 text-center font-bold">
              День
            </th>
            <th className="border border-black bg-gray-200 px-2 py-2 text-center font-bold">
              Пара
            </th>
            {groups.map((group) => (
              <th
                key={group.id}
                className="border border-black bg-gray-200 px-2 py-2 text-center font-bold"
              >
                {group.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {dates.map((date, dayIndex) =>
            slots.map((slot, slotIndex) => (
              <tr key={`${date}-${slot.id}`}>
                {slotIndex === 0 ? (
                  <td
                    rowSpan={slots.length || 1}
                    className="border border-black bg-gray-50 px-2 py-2 text-center align-middle font-semibold"
                  >
                    <div className="uppercase">{WEEK_DAYS[dayIndex]?.label ?? ""}</div>
                    <div className="mt-1 text-xs font-normal">{formatDate(date)}</div>
                  </td>
                ) : null}
                <td className="border border-black bg-gray-50 px-2 py-2 text-center align-top text-xs">
                  <div className="font-bold">{slot.pairNumber}</div>
                  <div className="mt-0.5">{formatTimeRange(slot.startTime, slot.endTime)}</div>
                </td>
                {groups.map((group) => {
                  const cellEntries = entriesByKey.get(`${date}|${slot.id}|${group.id}`) ?? [];
                  return (
                    <td
                      key={group.id}
                      className="border border-black px-2 py-1.5 align-top"
                    >
                      {cellEntries.length === 0 ? (
                        <div className="min-h-[46px]" />
                      ) : (
                        <div className="flex min-h-[46px] flex-col gap-1">
                          {cellEntries.map((entry) => (
                            <div key={entry.id} className="flex h-full min-w-0 flex-col overflow-hidden">
                              <div
                                className="line-clamp-2 break-words font-bold leading-snug"
                                title={entry.subject.name}
                              >
                                {entry.subject.name}
                              </div>
                              <div className="text-[11px]">{LESSON_TYPE_LABEL[entry.lessonType]}</div>
                              <div
                                className="line-clamp-2 break-words text-[11px] text-gray-700"
                                title={teacherName(entry)}
                              >
                                {teacherName(entry)}
                              </div>
                              <div className="mt-auto truncate text-right text-[11px] font-semibold" title={entry.room.number}>
                                {entry.room.number}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
