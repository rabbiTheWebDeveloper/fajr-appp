// The teacher leaderboard: its periods, how a score is worked out and how teachers are ranked. Shared by the queries, the
// teacher leaderboard, the admin Teacher Board and their pages: no database imports here.
//
// A score is out of 100 and only counts what a teacher controls:
// - routine classes completed: the same class percentage as the salary page, counted up to now in a running period
// - classes started on time and really taught (see gem-rules.ts)
// - the students' own monthly feedback, once there are enough evaluations to stay anonymous
// - doing better than in the period before (or staying high)
// A part that cannot be known is left out and the rest is scaled to 100, so nobody loses points for missing data.
// The number of students and the star rating set by the office are not part of it.
import {
  ACADEMY_UTC_OFFSET_MINS,
  academyClock,
  monthNameOf,
  shiftDateKey,
  weekdayOfDateKey,
  type AcademyClock,
} from "@/lib/student-dashboard-shared";
import { MIN_ANONYMOUS_REVIEWS } from "@/lib/student-feedback";
import { evaluateTeacherStudentMonth, monthBounds, type StudentAssignmentLike } from "@/lib/teacher-assignment-periods";
import { MONTH_KEY, shiftMonth, type WeeklyClass } from "@/lib/teacher-salary-calculator";

export const TIMEFRAMES = ["today", "7days", "thisMonth", "previousMonth"] as const;
export type Timeframe = (typeof TIMEFRAMES)[number];
export const isTimeframe = (value: unknown): value is Timeframe => TIMEFRAMES.some((t) => t === value);

/** The most points each part of a score can bring; together 100 */
export const SCORE_WEIGHTS = { classes: 50, onTime: 20, feedback: 15, improvement: 15 } as const;
export type ScorePartKey = keyof typeof SCORE_WEIGHTS;
const PART_KEYS = Object.keys(SCORE_WEIGHTS) as ScorePartKey[];

/** Classes a week a teacher must complete to be ranked, so that 1 class out of 1 is not the best result */
export const RANKED_CLASSES_PER_WEEK = 5;
/** Student feedback of the period's month and the months before it, this many in all */
export const FEEDBACK_MONTHS = 3;
/** Full improvement points for staying at or above this class percentage, whatever the period before was */
export const STEADY_PCT = 90;
/** Going up by this many percentage points brings full improvement points, going down by as many brings none */
export const IMPROVEMENT_STEP = 20;
/** The period before must have had at least this many routine classes to be compared with */
export const MIN_COMPARED_CLASSES = 5;
/** Last month's result is final from this day of the next month; until then late corrections still count */
export const FINAL_FROM_DAY = 4;
const TOP_SIZE = 10;
/** Teachers who share the last shown place are all shown, up to this many rows */
const MAX_TOP_ROWS = 30;

/* ───────────────────────── periods ───────────────────────── */

/** Academy calendar days, first and last included: "2026-12-01" */
export interface DayRange {
  from: string;
  to: string;
}

export interface LeaderboardPeriod {
  /** "25 December", "19 – 25 December", "December 2026" or "Sep – Nov 2026" */
  label: string;
  /** "2026-12" when the period is one whole month: only a month has a result that is kept */
  month: string | null;
  days: DayRange;
  /** The period improvement is measured against; null for one day, which says too little */
  previous: DayRange | null;
  /** Completed classes needed to be ranked, for the part of the period that has gone by */
  minClasses: number;
  state: "running" | "provisional" | "final";
  /** "4 January": when a finished month's result becomes final; null for the other periods */
  finalFrom: string | null;
}

const dayLabel = (dateKey: string) => `${Number(dateKey.slice(8))} ${monthNameOf(dateKey.slice(0, 7))}`;
const monthDays = (month: string): DayRange => {
  const { first, last } = monthBounds(month);
  return { from: first, to: last };
};
const daysInMonth = (month: string) => Number(monthDays(month).to.slice(8));
/** "Nov" */
export const shortMonth = (month: string) => monthNameOf(month).slice(0, 3);
const minClassesFor = (days: number) => Math.max(1, Math.round((RANKED_CLASSES_PER_WEEK * days) / 7));

/** The moment an academy day starts */
export function dayStart(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day) - ACADEMY_UTC_OFFSET_MINS * 60_000);
}

function monthPeriod(month: string, now: Date): LeaderboardPeriod {
  const { dateKey: today, monthKey } = academyClock(now);
  const dayOfMonth = Number(today.slice(8));
  const days = monthDays(month);
  const running = month >= monthKey;
  const settling = month === shiftMonth(monthKey, -1) && dayOfMonth < FINAL_FROM_DAY;
  return {
    label: `${monthNameOf(month)} ${month.slice(0, 4)}`,
    month,
    days,
    previous: monthDays(shiftMonth(month, -1)),
    minClasses: minClassesFor(month === monthKey ? dayOfMonth : daysInMonth(month)),
    state: running ? "running" : settling ? "provisional" : "final",
    finalFrom: running ? null : `${FINAL_FROM_DAY} ${monthNameOf(shiftMonth(month, 1))}`,
  };
}

export function leaderboardPeriod(timeframe: Timeframe, now: Date = new Date()): LeaderboardPeriod {
  const { dateKey: today, monthKey } = academyClock(now);

  if (timeframe === "today") {
    return { label: dayLabel(today), month: null, days: { from: today, to: today }, previous: null, minClasses: 1, state: "running", finalFrom: null };
  }
  if (timeframe === "7days") {
    const from = shiftDateKey(today, -6);
    const label = from.slice(0, 7) === monthKey ? `${Number(from.slice(8))} – ${dayLabel(today)}` : `${dayLabel(from)} – ${dayLabel(today)}`;
    return {
      label,
      month: null,
      days: { from, to: today },
      previous: { from: shiftDateKey(from, -7), to: shiftDateKey(from, -1) },
      minClasses: minClassesFor(7),
      state: "running",
      finalFrom: null,
    };
  }
  return monthPeriod(timeframe === "thisMonth" ? monthKey : shiftMonth(monthKey, -1), now);
}

/** The three full months before the running one, newest first: "2026-11", "2026-10", "2026-09" */
export function lastThreeMonths(now: Date = new Date()): string[] {
  const { monthKey } = academyClock(now);
  return [1, 2, 3].map((back) => shiftMonth(monthKey, -back));
}

/**
 * The admin Teacher Board's periods: the leaderboard's own, any one month ("2026-10", which goes before the timeframe)
 * and "last3Months" as one period. Anything else is this month.
 */
export function boardPeriod(timeframe: string, month: string, now: Date = new Date()): LeaderboardPeriod {
  if (MONTH_KEY.test(month)) return monthPeriod(month, now);
  if (timeframe !== "last3Months") return leaderboardPeriod(isTimeframe(timeframe) ? timeframe : "thisMonth", now);

  const months = lastThreeMonths(now);
  const [newest, , oldest] = months;
  const from = monthDays(oldest).from;
  return {
    ...monthPeriod(newest, now),
    label: `${shortMonth(oldest)} – ${shortMonth(newest)} ${newest.slice(0, 4)}`,
    month: null,
    days: { from, to: monthDays(newest).to },
    previous: { from: monthDays(shiftMonth(oldest, -3)).from, to: shiftDateKey(from, -1) },
    minClasses: minClassesFor(months.reduce((days, m) => days + daysInMonth(m), 0)),
  };
}

/** The days whose student feedback counts for a period: its last month and the ones before it, up to the period's end */
export function feedbackDays(period: LeaderboardPeriod): DayRange {
  return { from: `${shiftMonth(period.days.to.slice(0, 7), 1 - FEEDBACK_MONTHS)}-01`, to: period.days.to };
}

/* ───────────────────────── routine classes ───────────────────────── */

/** The days of `range` a student was with a teacher, by the same rule as the salary calculator (month by month) */
export function assignedDays(
  student: StudentAssignmentLike,
  teacherId: string,
  range: DayRange,
  currentMonth: string,
  hadClass: boolean
): DayRange[] {
  const days: DayRange[] = [];
  for (let month = range.from.slice(0, 7); month <= range.to.slice(0, 7); month = shiftMonth(month, 1)) {
    const { first, last } = monthBounds(month);
    const { periods } = evaluateTeacherStudentMonth(student, teacherId, month, month >= currentMonth, hadClass);
    for (const period of periods) {
      const start = period.from ?? first;
      const end = period.until ?? last;
      const from = start > range.from ? start : range.from;
      const to = end < range.to ? end : range.to;
      if (from <= to) days.push({ from, to });
    }
  }
  return days;
}

/**
 * One student's routine classes on those days: how many were due by `clock` and how many of them were done. A class
 * taken before its time counts as due and done at once, and extra classes never count past the routine.
 */
export function routineCounts(weekly: WeeklyClass[], days: DayRange[], done: number, clock: AcademyClock): { due: number; counted: number } {
  let total = 0;
  let passed = 0;
  for (const range of days) {
    for (let key = range.from; key <= range.to; key = shiftDateKey(key, 1)) {
      const weekday = weekdayOfDateKey(key);
      for (const slot of weekly) {
        if (slot.day !== weekday) continue;
        total++;
        const over = key < clock.dateKey || (key === clock.dateKey && slot.endMins !== null && slot.endMins <= clock.minutes);
        if (over) passed++;
      }
    }
  }
  const counted = Math.min(done, total);
  return { due: Math.max(passed, counted), counted };
}

/* ───────────────────────── score and rank ───────────────────────── */

/** What the records say about one teacher in a period */
export interface TeacherFigures {
  /** The Teacher document's id */
  teacher: string;
  /** The teacher's code, "FAJR-T-0142" */
  teacherId: string;
  fullName: string;
  designation: string;
  /** Students with the teacher in the period */
  students: number;
  /** Every class completed in the period, extra and substitute classes included */
  doneClasses: number;
  /** Routine classes due so far, and how many of them were done */
  dueClasses: number;
  countedClasses: number;
  /** Completed classes with a known start time, and how many were on time and really taught */
  timedClasses: number;
  onTimeClasses: number;
  feedbackCount: number;
  feedbackAverage: number | null;
  previousDue: number;
  previousCounted: number;
}

export interface ScorePart {
  key: ScorePartKey;
  max: number;
  /** null when the part cannot be known and is left out of the score */
  points: number | null;
}

/** Why a teacher has no rank: too few completed classes, or none of them belongs to a weekly routine */
export type UnrankedReason = "few-classes" | "no-routine";

export interface RankedTeacher extends TeacherFigures {
  rank: number | null;
  score: number | null;
  unrankedReason: UnrankedReason | null;
  classPct: number | null;
  onTimePct: number | null;
  previousPct: number | null;
  parts: ScorePart[];
}

const pctOf = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : null);

/** 0 to 1: how much of the improvement points a class percentage earns next to the period before */
export function improvementShare(pct: number, previousPct: number): number {
  if (pct >= STEADY_PCT) return 1;
  return Math.min(1, Math.max(0, 0.5 + (pct - previousPct) / (2 * IMPROVEMENT_STEP)));
}

/** The share (0 to 1) of each part's points the teacher has earned; null for a part that cannot be known */
function partShares(f: TeacherFigures): Record<ScorePartKey, number | null> {
  const classPct = f.dueClasses > 0 ? (f.countedClasses / f.dueClasses) * 100 : null;
  const comparable = classPct !== null && f.previousDue >= MIN_COMPARED_CLASSES;
  return {
    classes: classPct === null ? null : classPct / 100,
    onTime: f.timedClasses > 0 ? f.onTimeClasses / f.timedClasses : null,
    feedback: f.feedbackAverage !== null && f.feedbackCount >= MIN_ANONYMOUS_REVIEWS ? f.feedbackAverage / 5 : null,
    improvement: comparable ? improvementShare(classPct, (f.previousCounted / f.previousDue) * 100) : null,
  };
}

/**
 * Scores and ranks the teachers. The highest score comes first; with the same score, the one who completed more classes.
 * Teachers equal in both share the place. Those without a rank follow, most classes first.
 */
export function rankTeachers(figures: TeacherFigures[], minClasses: number): RankedTeacher[] {
  const scored = figures.map((f): RankedTeacher => {
    const shares = partShares(f);
    const unrankedReason: UnrankedReason | null = f.doneClasses < minClasses ? "few-classes" : shares.classes === null ? "no-routine" : null;
    const known = PART_KEYS.filter((key) => shares[key] !== null);
    const possible = known.reduce((sum, key) => sum + SCORE_WEIGHTS[key], 0);
    const earned = known.reduce((sum, key) => sum + SCORE_WEIGHTS[key] * (shares[key] ?? 0), 0);
    return {
      ...f,
      rank: null,
      score: unrankedReason ? null : Math.round((earned / possible) * 100),
      unrankedReason,
      classPct: pctOf(f.countedClasses, f.dueClasses),
      onTimePct: pctOf(f.onTimeClasses, f.timedClasses),
      previousPct: f.previousDue >= MIN_COMPARED_CLASSES ? pctOf(f.previousCounted, f.previousDue) : null,
      parts: PART_KEYS.map((key) => {
        const share = shares[key];
        return { key, max: SCORE_WEIGHTS[key], points: share === null ? null : Math.round(share * SCORE_WEIGHTS[key] * 10) / 10 };
      }),
    };
  });

  scored.sort(
    (a, b) => (b.score ?? -1) - (a.score ?? -1) || b.doneClasses - a.doneClasses || a.fullName.localeCompare(b.fullName)
  );
  scored.forEach((teacher, i) => {
    if (teacher.score === null) return;
    const above = scored[i - 1];
    const tied = above && above.score === teacher.score && above.doneClasses === teacher.doneClasses;
    teacher.rank = tied ? above.rank : i + 1;
  });
  return scored;
}

/** The top ten, and everyone who shares the tenth place */
export function topRows(ranked: RankedTeacher[]): RankedTeacher[] {
  const withRank = ranked.filter((t) => t.rank !== null);
  const lastRank = withRank[TOP_SIZE - 1]?.rank ?? Infinity;
  return withRank.filter((t) => t.rank! <= lastRank).slice(0, MAX_TOP_ROWS);
}

/** The next place up for a ranked teacher and how many points it is away; null at the top or without a rank */
export function nextPlace(ranked: RankedTeacher[], teacher: RankedTeacher): { rank: number; points: number } | null {
  if (teacher.rank === null) return null;
  const above = ranked.filter((t) => t.rank !== null && t.rank < teacher.rank!).at(-1);
  return above ? { rank: above.rank!, points: above.score! - teacher.score! } : null;
}

/* ───────────────────────── what the API sends ───────────────────────── */

/** One line of the list. Feedback stays out of it: only the teacher sees their own. */
export interface LeaderboardRow {
  _id: string;
  rank: number;
  score: number;
  fullName: string;
  teacherId: string;
  designation: string;
  students: number;
  doneClasses: number;
  dueClasses: number;
  countedClasses: number;
  classPct: number | null;
  onTimePct: number | null;
  totalGems: number;
  tierEmoji: string;
  tierLabel: string;
  isMe: boolean;
}

/** The signed-in teacher's own result, with how it was worked out */
export interface MyLeaderboardResult extends RankedTeacher {
  totalGems: number;
  tierEmoji: string;
  tierLabel: string;
  /** Completed classes still needed to be ranked */
  classesNeeded: number;
  next: { rank: number; points: number } | null;
}

export interface LeaderboardData {
  timeframe: Timeframe;
  label: string;
  state: LeaderboardPeriod["state"];
  finalFrom: string | null;
  minClasses: number;
  rows: LeaderboardRow[];
  /** null when the teacher has no result, such as a month before they joined */
  me: MyLeaderboardResult | null;
  rankedTeachers: number;
  totalTeachers: number;
}
