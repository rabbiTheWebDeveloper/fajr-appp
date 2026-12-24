// Which days a student was with a teacher, read from the student's `teacherHistory`. Shared by the Salary Calculator,
// the Teachers page summary cards and the assignment history: no database imports here.
//
// The rule (agreed with the office 2026-12-22): an assignment runs from its assign date up to the day BEFORE its
// unassign date. The day a student moves to another teacher belongs to the new teacher, so no routine day is ever
// counted for two teachers. All dates are academy (Bangladesh) calendar days, "2026-11-12".
import { dateKeyOf, shiftDateKey } from "@/lib/student-dashboard-shared";

type Dateish = Date | string | number | null | undefined;

export interface HistoryEntryLike {
  teacher?: unknown;
  assignedAt?: Dateish;
  unassignedAt?: Dateish;
}

export interface StudentAssignmentLike {
  teacherId?: unknown;
  createdAt?: Dateish;
  admissionDate?: Dateish;
  classStartingDate?: Dateish;
  teacherHistory?: HistoryEntryLike[] | null;
}

/** Part of a month the student was with the teacher: first and last day inside the month; null = the month's own first / last day */
export interface AssignedPeriod {
  from: string | null;
  until: string | null;
}

/** One assignment record, with its end worked out */
export interface Stint {
  /** Position of the record in `teacherHistory` */
  index: number;
  teacherId: string;
  /** First day with the teacher; the student's earliest date when the record has none; null when nothing is known */
  fromKey: string | null;
  /** The day the student left (not counted for this teacher); null while still with the teacher, or unknown */
  endKey: string | null;
  /** `endKey` comes from the next assignment, because this record was never given an unassign date */
  endInferred: boolean;
}

export interface TeacherStudentMonth {
  /** The student counts as this teacher's student in the month */
  activeInMonth: boolean;
  /** The student's first ever assignment to this teacher falls in the month (a return to the same teacher is not new) */
  newlyAssignedInMonth: boolean;
  /** The teacher only took classes the month the student was with another teacher: substitute classes, not their student */
  substitute: boolean;
  /** The days of the month the student was with the teacher; empty when not active */
  periods: AssignedPeriod[];
}

export const WHOLE_MONTH: AssignedPeriod = { from: null, until: null };

const keyOf = (value: Dateish) => dateKeyOf(value);

export function monthBounds(month: string): { first: string; last: string } {
  const [year, monthNo] = month.split("-").map(Number);
  const days = new Date(Date.UTC(year, monthNo, 0)).getUTCDate();
  return { first: `${month}-01`, last: `${month}-${String(days).padStart(2, "0")}` };
}

/** The earliest date the student is known by (admission, class start or record creation) */
export function earliestStudentKey(student: StudentAssignmentLike): string | null {
  const keys = [keyOf(student.admissionDate), keyOf(student.classStartingDate), keyOf(student.createdAt)].filter(
    (k): k is string => k !== null
  );
  return keys.length > 0 ? keys.reduce((min, k) => (k < min ? k : min)) : null;
}

/**
 * Every assignment record of the student in date order. A record with no unassign date ends where the next record
 * (any teacher) starts, when there is one: a move made without closing the old record still ends it.
 */
export function stintsOf(student: StudentAssignmentLike): Stint[] {
  const fallback = earliestStudentKey(student);
  const rows = (Array.isArray(student.teacherHistory) ? student.teacherHistory : [])
    .map((h, index) => ({ h, index }))
    .filter(({ h }) => Boolean(h?.teacher))
    .map(({ h, index }) => ({
      index,
      teacherId: String(h.teacher),
      fromKey: keyOf(h.assignedAt) ?? fallback,
      ownEnd: keyOf(h.unassignedAt),
    }))
    .sort((a, b) => (a.fromKey ?? "").localeCompare(b.fromKey ?? "") || a.index - b.index);

  return rows.map((row, i) => {
    let endKey = row.ownEnd;
    let endInferred = false;
    if (!endKey) {
      const next = rows.slice(i + 1).find((r) => r.fromKey);
      if (next?.fromKey) {
        endKey = next.fromKey;
        endInferred = true;
      }
    }
    return { index: row.index, teacherId: row.teacherId, fromKey: row.fromKey, endKey, endInferred };
  });
}

/** Sorts periods and joins the ones that overlap or touch, so no day is counted twice */
function mergePeriods(periods: AssignedPeriod[]): AssignedPeriod[] {
  const sorted = periods.slice().sort((a, b) => (a.from ?? "").localeCompare(b.from ?? ""));
  const merged: AssignedPeriod[] = [];
  for (const p of sorted) {
    const prev = merged[merged.length - 1];
    if (prev && (prev.until === null || p.from === null || p.from <= shiftDateKey(prev.until, 1))) {
      if (prev.until !== null && (p.until === null || p.until > prev.until)) prev.until = p.until;
    } else {
      merged.push({ ...p });
    }
  }
  return merged;
}

/**
 * The days of `month` the student was with `teacherId`. Each stint is its own period, so a student who left and came
 * back in the same month is not counted for the days in between.
 */
export function periodsInMonth(
  student: StudentAssignmentLike,
  teacherId: string,
  month: string,
  isCurrentOrFutureMonth: boolean
): AssignedPeriod[] {
  const { first, last } = monthBounds(month);
  const currentTid = student.teacherId ? String(student.teacherId) : "";
  const stints = stintsOf(student).filter((s) => s.teacherId === teacherId);
  const periods: AssignedPeriod[] = [];

  for (const s of stints) {
    // An open record of a student who is no longer with the teacher: its end is unknown, so it is not counted in the running month
    if (!s.endKey && currentTid !== teacherId && isCurrentOrFutureMonth) continue;
    const lastDay = s.endKey ? shiftDateKey(s.endKey, -1) : null;
    if (s.fromKey && lastDay && lastDay < s.fromKey) continue; // assigned and unassigned on the same day
    if (s.fromKey && s.fromKey > last) continue;
    if (lastDay && lastDay < first) continue;
    periods.push({
      from: s.fromKey && s.fromKey > first ? s.fromKey : null,
      until: lastDay && lastDay < last ? lastDay : null,
    });
  }

  // A student with no record at all for this teacher (assigned before the history was kept)
  if (stints.length === 0 && currentTid === teacherId) {
    const fallback = earliestStudentKey(student);
    if (isCurrentOrFutureMonth || !fallback || fallback <= last) {
      periods.push({ from: fallback && fallback > first ? fallback : null, until: null });
    }
  }

  // Assigned to the teacher right now: they are the teacher's student to the end of the running month
  if (isCurrentOrFutureMonth && currentTid === teacherId) {
    if (periods.length === 0) periods.push({ ...WHOLE_MONTH });
    else if (!periods.some((p) => p.until === null)) periods[periods.length - 1].until = null;
  }

  return mergePeriods(periods);
}

function firstAssignedKey(student: StudentAssignmentLike, teacherId: string): string | null {
  const stints = stintsOf(student).filter((s) => s.teacherId === teacherId && s.fromKey);
  if (stints.length > 0) return stints.reduce((min, s) => (s.fromKey! < min ? s.fromKey! : min), stints[0].fromKey!);
  // No record: a student assigned at admission, before the history was kept
  const currentTid = student.teacherId ? String(student.teacherId) : "";
  return currentTid === teacherId ? keyOf(student.createdAt) ?? earliestStudentKey(student) : null;
}

/**
 * Whether the student counts for `teacherId` in `month`, and for which days. A student the teacher took a class with
 * but who was with another teacher that month is a substitute (the class is counted apart, not the student). When no
 * record says who the student was with, a completed class still makes them the teacher's student for the month.
 */
export function evaluateTeacherStudentMonth(
  student: StudentAssignmentLike,
  teacherId: string,
  month: string,
  isCurrentOrFutureMonth: boolean,
  hadCompletedClassInMonth: boolean
): TeacherStudentMonth {
  const { first, last } = monthBounds(month);
  const firstKey = firstAssignedKey(student, teacherId);
  const newlyAssignedInMonth = Boolean(firstKey && firstKey >= first && firstKey <= last);

  const periods = periodsInMonth(student, teacherId, month, isCurrentOrFutureMonth);
  if (periods.length > 0) return { activeInMonth: true, newlyAssignedInMonth, substitute: false, periods };
  if (!hadCompletedClassInMonth) return { activeInMonth: false, newlyAssignedInMonth, substitute: false, periods: [] };

  const others = new Set<string>();
  (student.teacherHistory ?? []).forEach((h) => {
    if (h?.teacher && String(h.teacher) !== teacherId) others.add(String(h.teacher));
  });
  if (student.teacherId && String(student.teacherId) !== teacherId) others.add(String(student.teacherId));
  const withAnother = [...others].some((other) => periodsInMonth(student, other, month, isCurrentOrFutureMonth).length > 0);
  if (withAnother) return { activeInMonth: false, newlyAssignedInMonth, substitute: true, periods: [] };
  return { activeInMonth: true, newlyAssignedInMonth, substitute: false, periods: [{ ...WHOLE_MONTH }] };
}
