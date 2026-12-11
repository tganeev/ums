import { create } from "zustand";
import type { ScheduleEntry, TimeSlot } from "@/types/schedule";

interface ScheduleState {
  entries: ScheduleEntry[];
  setEntries: (entries: ScheduleEntry[]) => void;
  moveEntry: (id: string, date: string, timeSlot: TimeSlot) => void;
  removeEntry: (id: string) => void;
  addEntry: (entry: ScheduleEntry) => void;
  replaceEntry: (entry: ScheduleEntry) => void;
}

export const useScheduleStore = create<ScheduleState>((set) => ({
  entries: [],
  setEntries: (entries) => set({ entries }),
  moveEntry: (id, date, timeSlot) =>
    set((state) => ({
      entries: state.entries.map((entry) =>
        entry.id === id ? { ...entry, date, timeSlot } : entry
      ),
    })),
  removeEntry: (id) =>
    set((state) => ({
      entries: state.entries.filter((entry) => entry.id !== id),
    })),
  addEntry: (entry) =>
    set((state) => ({ entries: [...state.entries, entry] })),
  replaceEntry: (entry) =>
    set((state) => ({
      entries: state.entries.map((current) =>
        current.id === entry.id ? entry : current
      ),
    })),
}));
