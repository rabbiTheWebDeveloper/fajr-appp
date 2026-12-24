import { DAY_NAMES, MONTH_NAMES, academyClock } from "@/lib/format";
import type { SlotDay } from "@/lib/teacher-slot-shared";
import type { RoutineClass, RoutineSchedule } from "@/lib/teacher-today";

/** One weekly schedule of the teacher, as GET /api/teacher-portal/schedule returns it in `schedules` */
export interface TeacherSchedule extends RoutineSchedule {
  meetLink?: string;
}

/** A routine class of today with today's own times and where it stands (see `routineOfDay` in lib/teacher-today.ts) */
export type TodayClass = RoutineClass & Pick<TeacherSchedule, "meetLink">;

const DAY_KEYS: SlotDay[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

export interface AcademyToday {
  /** "2026-11-05" */
  dateKey: string;
  key: SlotDay;
  name: string;
  /** Minutes from midnight */
  minutes: number;
  seconds: number;
  /** "Thursday, November 5, 2026" */
  dateLine: string;
}

/** "Today" and "now" as the academy's clock (Bangladesh time) reads them, whatever the phone's own time zone is */
export function academyToday(now: Date): AcademyToday {
  const clock = academyClock(now);
  const day = clock.getUTCDay();
  return {
    dateKey: clock.toISOString().slice(0, 10),
    key: DAY_KEYS[day],
    name: DAY_NAMES[day],
    minutes: clock.getUTCHours() * 60 + clock.getUTCMinutes(),
    seconds: clock.getUTCSeconds(),
    dateLine: `${DAY_NAMES[day]}, ${MONTH_NAMES[clock.getUTCMonth()]} ${clock.getUTCDate()}, ${clock.getUTCFullYear()}`,
  };
}

/** "8:30 PM – 9:15 PM", or a note when the routine has no usable time */
export function classTimeRange(item: Pick<TodayClass, "startTime" | "endTime">): string {
  return item.startTime ? `${item.startTime} – ${item.endTime}` : "Time not set";
}
