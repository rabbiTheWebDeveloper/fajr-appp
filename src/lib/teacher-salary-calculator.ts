// The Salary Calculator tab of a teacher's assigned students (Teachers page): what each student brings the teacher in
// one month and how far the month's classes have got. Shared by the API route and the tab: no database imports here.
// Every number comes from real records (the student's fee, the weekly schedule, the class sessions); a number that
// cannot be known, such as the month's classes of a student with no schedule, is `null` and the tab says so.
//
// Salary rules (agreed with the office 2026-12-22; fixed salary by classes since 2026-12-25):
// - Per-student salary: each student brings `share × classes done ÷ the classes of the WHOLE month's routine`, never
//   more than the days the student was with the teacher. A student who changes teacher mid-month is split between the
//   two teachers by the classes each taught, so the month's share is never paid twice.
// - Fixed (monthly) salary: earned by classes too, student by student. The salary is spread evenly over all the routine
//   classes of the teacher's students (on their days with the teacher), so each student brings `salary × classes done ÷
//   all those classes`, and every routine class done brings the full salary. With no routine classes nothing is earned.
// - A finished month under the lock threshold is held (locked) until the office releases it (see teacher-salary-lock.ts).
// - Class percentage (progress) is unchanged: classes done ÷ the routine's classes on the days the student was with
//   the teacher (assign date up to the day before the unassign date).
import { SLOT_DAYS, runsOn, scheduleTimes, type ScheduleTimes, type SlotDay } from "@/lib/teacher-slot-shared";
import { weekdayOfDateKey } from "@/lib/student-dashboard-shared";
import { SALARY_LOCK_THRESHOLD } from "@/lib/teacher-salary-lock";
import { WHOLE_MONTH, type AssignedPeriod } from "@/lib/teacher-assignment-periods";

export type CalculatorSalaryType = "monthly" | "per-student-percentage" | "per-student-amount";

export const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

/** One weekly class of a student: the weekday and, when the schedule has a usable time, when it runs */
export interface WeeklyClass {
  day: SlotDay;
  startMins: number | null;
  endMins: number | null;
}

export interface CalculatorStudent {
  _id: string;
  studentId: string;
  fullName: string;
  status: string;
  courseTitle: string;
  monthlyFee: number;
  weekly: WeeklyClass[];
  /** First and last day ("2026-11-12", academy time) of the student's time with the teacher in the month; null = the month's own first / last day */
  assignedFrom: string | null;
  assignedUntil: string | null;
  /** Every stretch of the month the student was with the teacher (more than one when they left and came back) */
  periods: AssignedPeriod[];
  /** Classes the weekly schedule gives on the student's days with the teacher; null when the student has no schedule */
  totalClasses: number | null;
  /** Classes the weekly schedule gives in the whole month; null when the student has no schedule */
  monthClasses: number | null;
  /** Classes the teacher completed with the student in the month */
  doneClasses: number;
  /** Of those, the classes the student was marked absent in */
  absentClasses: number;
  /** Classes still to take this month; null when the total is unknown */
  remainingClasses: number | null;
  /** Class percentage: done ÷ the routine's classes on the student's days with the teacher, 0 to 100; null when unknown */
  progress: number | null;
  /** The student's share of the teacher's salary for a whole month; null on a fixed monthly salary */
  monthlyShare: number | null;
  /**
   * The most the student can add to the salary this month: `monthlyShare` × the student's classes ÷ the whole month's
   * classes (the full share for a student who was with the teacher all month). On a fixed salary: the salary × the
   * student's classes ÷ the classes of all the teacher's students. Null with no routine.
   */
  fullSalary: number | null;
  /** What the classes done so far have earned: as `fullSalary`, with the counted classes done in place of the student's classes; null when unknown */
  earnedSalary: number | null;
}

/** The salary record already generated for the month, when there is one */
export interface GeneratedSalary {
  calculatedAmount: number;
  bonus: number;
  deduction: number;
  status: "pending" | "paid";
  paidAt: string | null;
}

export interface CalculatorTotals {
  students: number;
  monthlyFee: number;
  totalClasses: number;
  /** Every class completed in the month */
  doneClasses: number;
  /** The completed classes that count towards `totalClasses`: no more than each student's routine, scheduled students only */
  countedClasses: number;
  remainingClasses: number;
  /** Students with no schedule, left out of the class totals and of the salary */
  unscheduled: number;
  /** The monthly shares of those students: what they would add with a routine (0 on a fixed salary) */
  unscheduledShare: number;
  /** Class percentage: counted done ÷ total classes (each counted on the student's days with the teacher), 0 to 100 */
  progress: number | null;
  /** The month's salary when every routine class is done (the fixed salary itself on a fixed salary) */
  fullSalary: number;
  /** Earned by the classes done so far */
  earnedSalary: number;
}

export interface SalaryCalculatorData {
  month: string;
  currentMonth: string;
  salaryType: CalculatorSalaryType;
  /** The teacher's rate: a percentage, an amount per student, or the fixed monthly salary */
  rate: number;
  students: CalculatorStudent[];
  totals: CalculatorTotals;
  /** Classes the teacher completed in the month with students who were another teacher's then (substitute classes) */
  substituteClasses: number;
  generated: GeneratedSalary | null;
}

/**
 * The month's calculator boiled down for the teacher's own dashboard card ("Salary Earned"): what the classes done
 * so far have earned, without the per-student rows.
 */
export interface SalaryEarned {
  month: string;
  salaryType: CalculatorSalaryType;
  rate: number;
  /** Earned so far from the classes done, and what the full month comes to */
  earned: number;
  full: number;
  /** Classes done that count towards the salary, out of the classes the routines give in the month */
  countedClasses: number;
  totalClasses: number;
  students: number;
  /** Students with no routine: they cannot be counted */
  unscheduled: number;
}

export const roundMoney = (amount: number) => Math.round(amount * 100) / 100;

/** "৳12,500": whole taka, as the dashboard cards show money */
export const formatTaka = (amount: number) => `৳${Math.round(amount).toLocaleString("en-IN")}`;

export function salaryEarnedOf(data: SalaryCalculatorData): SalaryEarned {
  return {
    month: data.month,
    salaryType: data.salaryType,
    rate: data.rate,
    earned: data.totals.earnedSalary,
    full: data.totals.fullSalary,
    countedClasses: data.totals.countedClasses,
    totalClasses: data.totals.totalClasses,
    students: data.totals.students,
    unscheduled: data.totals.unscheduled,
  };
}

/** How the "Salary Earned" number was worked out, in the words of the card's "Calculation Logic" pop-up */
export function salaryEarnedExplanation(e: SalaryEarned): string {
  const classes = `${e.countedClasses} of ${e.totalClasses} routine classes done`;
  const left = e.unscheduled > 0 ? ` ${e.unscheduled} ${e.unscheduled === 1 ? "student has" : "students have"} no routine and cannot be counted.` : "";
  if (e.salaryType === "monthly") {
    if (e.totalClasses === 0) {
      return `Fixed monthly salary ${formatTaka(e.rate)}, counted by the classes done. Your students have no routine classes in this month, so nothing can be counted yet.${left} The final salary is the one generated on the Salary page.`;
    }
    const pct = Math.round((e.countedClasses / e.totalClasses) * 100);
    return `Fixed monthly salary ${formatTaka(e.rate)} × (classes done ÷ routine classes of all your students), counted student by student: ${classes} (${pct}%). All routine classes done: ${formatTaka(e.full)}.${left} Classes beyond a student's routine add nothing. If a finished month ends under ${SALARY_LOCK_THRESHOLD}%, the salary is held (locked) until the Instructors Development Department releases it. An estimate: the final salary is the one generated on the Salary page.`;
  }
  const share = e.salaryType === "per-student-percentage" ? `monthly fee × ${e.rate}%` : formatTaka(e.rate);
  const formula = `For each student: ${share} × (classes done ÷ classes in the whole month's routine), added up over ${e.students} ${e.students === 1 ? "student" : "students"}: ${classes}. A student who joined or left during the month brings only the classes of their days with you. All routine classes done: ${formatTaka(e.full)}.`;
  return `${formula}${left} Classes beyond a student's routine add nothing. An estimate: the final salary is the one generated on the Salary page.`;
}

export function salaryTypeOf(value: unknown): CalculatorSalaryType {
  return value === "per-student-percentage" || value === "per-student-amount" ? value : "monthly";
}

/** "2026-11" plus 1 -> "2026-12" */
export function shiftMonth(month: string, by: number): string {
  const [year, monthNo] = month.split("-").map(Number);
  const t = new Date(Date.UTC(year, monthNo - 1 + by, 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Every weekly class of a schedule, Monday first. A day with no usable time is kept, with null times. */
export function weeklyClassesOf(schedule: ScheduleTimes | null | undefined): WeeklyClass[] {
  if (!schedule) return [];
  return SLOT_DAYS.filter((day) => runsOn(schedule, day)).map((day) => {
    const times = scheduleTimes(schedule, day);
    return { day, startMins: times?.startMins ?? null, endMins: times?.endMins ?? null };
  });
}

/**
 * How many classes a weekly routine gives in a calendar month ("2026-11"). `fromKey` / `untilKey` ("2026-11-12", academy
 * date) bound the days counted to the time the student was with the teacher, so days before the assign date (or after
 * the unassign date) are never part of the month's classes.
 */
export function classesInMonth(weekly: WeeklyClass[], month: string, fromKey?: string | null, untilKey?: string | null): number {
  if (weekly.length === 0) return 0;
  const [year, monthNo] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNo, 0)).getUTCDate();
  const perDay = new Map<SlotDay, number>();
  weekly.forEach((slot) => perDay.set(slot.day, (perDay.get(slot.day) ?? 0) + 1));
  let total = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = `${month}-${String(day).padStart(2, "0")}`;
    if (fromKey && dateKey < fromKey) continue;
    if (untilKey && dateKey > untilKey) continue;
    total += perDay.get(weekdayOfDateKey(dateKey)) ?? 0;
  }
  return total;
}

/** Classes a weekly routine gives over several stretches of one month */
export function classesInPeriods(weekly: WeeklyClass[], month: string, periods: AssignedPeriod[]): number {
  return periods.reduce((sum, p) => sum + classesInMonth(weekly, month, p.from, p.until), 0);
}

/** One student's share of the teacher's salary for a whole month; null on a fixed monthly salary, which is not per student */
export function studentMonthlyShare(salaryType: CalculatorSalaryType, rate: number, monthlyFee: number): number | null {
  if (salaryType === "per-student-percentage") return roundMoney(monthlyFee * (rate / 100));
  if (salaryType === "per-student-amount") return roundMoney(rate);
  return null;
}

export interface StudentInput {
  _id: string;
  studentId: string;
  fullName: string;
  status: string;
  courseTitle: string;
  monthlyFee: number;
  schedule: ScheduleTimes | null;
  doneClasses: number;
  absentClasses: number;
  /** The stretches of the month the student was with this teacher; empty or missing = the whole month */
  periods?: AssignedPeriod[];
}

/**
 * One student's row. The class percentage is measured against the routine's classes on the student's days with the
 * teacher; the salary against the whole month's classes, so a student who was with the teacher for half the month
 * brings at most half the monthly share. A fixed salary is filled in by `buildCalculatorStudents`: it needs every student.
 */
function buildCalculatorStudent(input: StudentInput, salaryType: CalculatorSalaryType, rate: number, month: string): CalculatorStudent {
  const weekly = weeklyClassesOf(input.schedule);
  const periods = input.periods && input.periods.length > 0 ? input.periods : [{ ...WHOLE_MONTH }];
  const scheduled = weekly.length > 0;
  const totalClasses = scheduled ? classesInPeriods(weekly, month, periods) : null;
  const monthClasses = scheduled ? classesInMonth(weekly, month) : null;
  // Extra classes (make-up, retake) can take the done count past the routine; progress and pay stop at 100%
  const counted = totalClasses === null ? 0 : Math.min(input.doneClasses, totalClasses);
  const share = totalClasses ? counted / totalClasses : null;
  const monthlyShare = studentMonthlyShare(salaryType, rate, input.monthlyFee);
  const salaryKnown = monthlyShare !== null && monthClasses !== null && monthClasses > 0 && totalClasses !== null;
  return {
    _id: input._id,
    studentId: input.studentId,
    fullName: input.fullName,
    status: input.status,
    courseTitle: input.courseTitle,
    monthlyFee: input.monthlyFee,
    weekly,
    assignedFrom: periods[0].from,
    assignedUntil: periods[periods.length - 1].until,
    periods,
    totalClasses,
    monthClasses,
    doneClasses: input.doneClasses,
    absentClasses: input.absentClasses,
    remainingClasses: totalClasses === null ? null : Math.max(totalClasses - input.doneClasses, 0),
    progress: share === null ? null : Math.round(share * 100),
    monthlyShare,
    fullSalary: salaryKnown ? roundMoney((monthlyShare * totalClasses) / monthClasses) : null,
    earnedSalary: salaryKnown ? roundMoney((monthlyShare * counted) / monthClasses) : null,
  };
}

/**
 * The rows of all the teacher's students in the month. A fixed monthly salary is split over them by their routine
 * classes; those parts are not rounded, so that they add up to exactly the salary.
 */
export function buildCalculatorStudents(inputs: StudentInput[], salaryType: CalculatorSalaryType, rate: number, month: string): CalculatorStudent[] {
  const rows = inputs.map((input) => buildCalculatorStudent(input, salaryType, rate, month));
  if (salaryType !== "monthly") return rows;
  const allClasses = rows.reduce((sum, s) => sum + (s.totalClasses ?? 0), 0);
  if (allClasses === 0) return rows;
  return rows.map((s) =>
    s.totalClasses === null
      ? s
      : {
          ...s,
          fullSalary: (rate * s.totalClasses) / allClasses,
          earnedSalary: (rate * Math.min(s.doneClasses, s.totalClasses)) / allClasses,
        }
  );
}

/**
 * The totals of the students given (the tab passes the rows its search leaves): the students' month amounts added up.
 * Students with no routine add nothing and are reported in `unscheduled` / `unscheduledShare`. A fixed salary with no
 * routine classes to split it over is still the month's full salary, with nothing earned.
 */
export function calculatorTotals(students: CalculatorStudent[], salaryType: CalculatorSalaryType, rate: number): CalculatorTotals {
  const scheduled = students.filter((s) => s.totalClasses !== null);
  const unscheduled = students.filter((s) => s.totalClasses === null);
  const totalClasses = scheduled.reduce((sum, s) => sum + (s.totalClasses ?? 0), 0);
  const cappedDone = scheduled.reduce((sum, s) => sum + Math.min(s.doneClasses, s.totalClasses ?? 0), 0);
  const share = totalClasses > 0 ? cappedDone / totalClasses : null;
  const perStudent = salaryType !== "monthly";
  const fullSalary = perStudent || totalClasses > 0 ? roundMoney(students.reduce((sum, s) => sum + (s.fullSalary ?? 0), 0)) : roundMoney(rate);
  const earnedSalary = roundMoney(students.reduce((sum, s) => sum + (s.earnedSalary ?? 0), 0));
  return {
    students: students.length,
    monthlyFee: roundMoney(students.reduce((sum, s) => sum + s.monthlyFee, 0)),
    totalClasses,
    doneClasses: students.reduce((sum, s) => sum + s.doneClasses, 0),
    countedClasses: cappedDone,
    remainingClasses: scheduled.reduce((sum, s) => sum + (s.remainingClasses ?? 0), 0),
    unscheduled: unscheduled.length,
    unscheduledShare: perStudent ? roundMoney(unscheduled.reduce((sum, s) => sum + (s.monthlyShare ?? 0), 0)) : 0,
    progress: share === null ? null : Math.round(share * 100),
    fullSalary,
    earnedSalary,
  };
}
