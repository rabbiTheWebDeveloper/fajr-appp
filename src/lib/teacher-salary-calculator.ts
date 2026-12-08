// The Salary Calculator tab of a teacher's assigned students (Teachers page): what each student brings the teacher in
// one month and how far the month's classes have got. Shared by the API route and the tab: no database imports here.
// Every number comes from real records (the student's fee, the weekly schedule, the class sessions); a number that
// cannot be known, such as the month's classes of a student with no schedule, is `null` and the tab says so.
import { SLOT_DAYS, runsOn, scheduleTimes, type ScheduleTimes, type SlotDay } from "@/lib/teacher-slot-shared";
import { weekdayOfDateKey } from "@/lib/student-dashboard-shared";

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
  /** The date ("2026-11-12", academy time) the student was assigned to the teacher, and when they left; null = unknown / still assigned */
  assignedFrom: string | null;
  assignedUntil: string | null;
  /** Classes the weekly schedule gives in the month; null when the student has no schedule */
  totalClasses: number | null;
  /** Classes the teacher completed with the student in the month */
  doneClasses: number;
  /** Of those, the classes the student was marked absent in */
  absentClasses: number;
  /** Classes still to take this month; null when the total is unknown */
  remainingClasses: number | null;
  /** Class percentage: done ÷ the routine's classes from the assign date to the month's end, 0 to 100; null when unknown */
  progress: number | null;
  /** What the student adds to the teacher's salary for the full month; null on a fixed monthly salary */
  fullSalary: number | null;
  /** The part of `fullSalary` matched by the classes done so far; null when it cannot be worked out */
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
  /** Students with no schedule, left out of the class totals */
  unscheduled: number;
  /** Class percentage: counted done ÷ total classes (each counted from the student's assign date), 0 to 100 */
  progress: number | null;
  fullSalary: number;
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
  const formula =
    e.salaryType === "monthly"
      ? `Monthly salary ${formatTaka(e.rate)} × (classes done ÷ classes in this month's routine): ${classes}.`
      : `For each student: ${e.salaryType === "per-student-percentage" ? `monthly fee × ${e.rate}%` : formatTaka(e.rate)} × (classes done ÷ classes in the month's routine), added up over ${e.students} ${e.students === 1 ? "student" : "students"}: ${classes}. Full month: ${formatTaka(e.full)}.`;
  const left = e.unscheduled > 0 ? ` ${e.unscheduled} ${e.unscheduled === 1 ? "student has" : "students have"} no routine and cannot be counted.` : "";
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

/** What one student adds to the teacher's salary for a full month; null on a fixed monthly salary, which is not per student */
export function studentFullSalary(salaryType: CalculatorSalaryType, rate: number, monthlyFee: number): number | null {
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
  /** First / last academy date ("2026-11-12") the student was with this teacher in the month; null = no bound */
  activeFromKey?: string | null;
  activeUntilKey?: string | null;
}

/**
 * One student's row. The month's total classes run from the student's assign date (or the 1st) to the month's end (or
 * the unassign date), so a student assigned on the 10th is measured only against the classes of the remaining days.
 */
export function buildCalculatorStudent(input: StudentInput, salaryType: CalculatorSalaryType, rate: number, month: string): CalculatorStudent {
  const weekly = weeklyClassesOf(input.schedule);
  const totalClasses = weekly.length > 0 ? classesInMonth(weekly, month, input.activeFromKey, input.activeUntilKey) : null;
  // Extra classes (make-up, retake) can take the done count past the routine; progress and pay stop at 100%
  const share = totalClasses ? Math.min(input.doneClasses / totalClasses, 1) : null;
  const fullSalary = studentFullSalary(salaryType, rate, input.monthlyFee);
  return {
    _id: input._id,
    studentId: input.studentId,
    fullName: input.fullName,
    status: input.status,
    courseTitle: input.courseTitle,
    monthlyFee: input.monthlyFee,
    weekly,
    assignedFrom: input.activeFromKey ?? null,
    assignedUntil: input.activeUntilKey ?? null,
    totalClasses,
    doneClasses: input.doneClasses,
    absentClasses: input.absentClasses,
    remainingClasses: totalClasses === null ? null : Math.max(totalClasses - input.doneClasses, 0),
    progress: share === null ? null : Math.round(share * 100),
    fullSalary,
    earnedSalary: fullSalary === null || share === null ? null : roundMoney(fullSalary * share),
  };
}

/**
 * The totals of the students given (the tab passes the rows its search leaves). On a fixed monthly salary the full
 * amount is the salary itself and the earned part follows the classes done across all scheduled students.
 */
export function calculatorTotals(students: CalculatorStudent[], salaryType: CalculatorSalaryType, rate: number): CalculatorTotals {
  const scheduled = students.filter((s) => s.totalClasses !== null);
  const totalClasses = scheduled.reduce((sum, s) => sum + (s.totalClasses ?? 0), 0);
  const cappedDone = scheduled.reduce((sum, s) => sum + Math.min(s.doneClasses, s.totalClasses ?? 0), 0);
  const share = totalClasses > 0 ? cappedDone / totalClasses : null;
  const perStudent = salaryType !== "monthly";
  const fullSalary = perStudent ? roundMoney(students.reduce((sum, s) => sum + (s.fullSalary ?? 0), 0)) : roundMoney(rate);
  const earnedSalary = perStudent ? roundMoney(students.reduce((sum, s) => sum + (s.earnedSalary ?? 0), 0)) : roundMoney(rate * (share ?? 0));
  return {
    students: students.length,
    monthlyFee: roundMoney(students.reduce((sum, s) => sum + s.monthlyFee, 0)),
    totalClasses,
    doneClasses: students.reduce((sum, s) => sum + s.doneClasses, 0),
    countedClasses: cappedDone,
    remainingClasses: scheduled.reduce((sum, s) => sum + (s.remainingClasses ?? 0), 0),
    unscheduled: students.length - scheduled.length,
    progress: share === null ? null : Math.round(share * 100),
    fullSalary,
    earnedSalary,
  };
}
