// A teacher's classes of today, for the teacher dashboard: how many there are, how many are done, and where each
// routine class stands. A class is "done" only when its session was completed, never because its time has passed.
// Shared by the server and the browser: no database imports here.
import { minsToDisplay, runsOn, scheduleTimes, type ScheduleTimes, type SlotDay } from "@/lib/teacher-slot-shared";

/** A class session of today (created or started today, not cancelled) */
export interface TodaySession {
  student: string;
  status: string;
  /** "HH:MM", the scheduled start */
  startTime: string;
}

/**
 * Today's total and done classes. Per student the larger of the routine's classes and the sessions made counts, so a
 * routine class and its own session are one class, while an extra (make-up, retake) session adds one.
 * `routineStudents` has one student id per routine class of today.
 */
export function countToday(routineStudents: string[], sessions: TodaySession[]): { total: number; done: number } {
  const routine = new Map<string, number>();
  const held = new Map<string, number>();
  routineStudents.forEach((id) => routine.set(id, (routine.get(id) ?? 0) + 1));
  sessions.forEach((s) => held.set(s.student, (held.get(s.student) ?? 0) + 1));
  let total = 0;
  new Set([...routine.keys(), ...held.keys()]).forEach((id) => {
    total += Math.max(routine.get(id) ?? 0, held.get(id) ?? 0);
  });
  return { total, done: sessions.filter((s) => s.status === "completed").length };
}

/**
 * completed / live: what the session says. Without a started session the clock decides: upcoming, due (its time is
 * now, not started) or overdue (its time has passed and it was not done).
 */
export type RoutineClassState = "completed" | "live" | "due" | "upcoming" | "overdue";

export interface RoutineSchedule extends ScheduleTimes {
  _id?: string;
  type?: string;
  course?: { title?: string };
  student?: { _id?: string; fullName?: string };
}

export type RoutineClass = Omit<RoutineSchedule, "startTime" | "endTime" | "duration"> & {
  /** Minutes from midnight; null when the routine has no usable time. The end can pass 1440 (a class over midnight). */
  startMins: number | null;
  endMins: number | null;
  /** "8:30 PM", or "" when there is no usable time */
  startTime: string;
  endTime: string;
  duration: number;
  state: RoutineClassState;
};

function stateOf(session: TodaySession | undefined, startMins: number | null, endMins: number | null, minutes: number): RoutineClassState {
  if (session?.status === "completed") return "completed";
  if (session?.status === "in-progress" || session?.status === "paused") return "live";
  if (startMins === null || endMins === null || minutes < startMins) return "upcoming";
  return minutes < endMins ? "due" : "overdue";
}

/** The routine classes of `day`, earliest first, each matched with its own session. `minutes` is the time now, from midnight. */
export function routineOfDay(schedules: RoutineSchedule[], day: SlotDay, minutes: number, sessions: TodaySession[]): RoutineClass[] {
  const classes = schedules
    .filter((s) => runsOn(s, day))
    .map((s) => ({ s, times: scheduleTimes(s, day) }))
    .sort((a, b) => (a.times?.startMins ?? Infinity) - (b.times?.startMins ?? Infinity) || 0);

  // Two classes with one student on a day: a session goes to the class with its own start time first
  const left = sessions.slice();
  const take = (match: (session: TodaySession) => boolean) => {
    const at = left.findIndex(match);
    return at < 0 ? undefined : left.splice(at, 1)[0];
  };
  const idOf = (s: RoutineSchedule) => String(s.student?._id ?? "");
  const exact = classes.map(({ s, times }) =>
    times ? take((x) => x.student === idOf(s) && minsToDisplay(times.startMins) === displayOf(x.startTime)) : undefined
  );

  return classes.map(({ s, times }, i) => {
    const session = exact[i] ?? take((x) => x.student === idOf(s));
    const startMins = times?.startMins ?? null;
    const endMins = times?.endMins ?? null;
    return {
      ...s,
      startMins,
      endMins,
      startTime: startMins === null ? "" : minsToDisplay(startMins),
      endTime: endMins === null ? "" : minsToDisplay(endMins),
      duration: startMins === null || endMins === null ? 0 : endMins - startMins,
      state: stateOf(session, startMins, endMins, minutes),
    };
  });
}

function displayOf(time: string): string {
  const times = scheduleTimes({ startTime: time }, "monday");
  return times ? minsToDisplay(times.startMins) : "";
}
