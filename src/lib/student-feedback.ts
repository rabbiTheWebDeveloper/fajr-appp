// Shared by the student feedback page and /api/student-portal/feedback.
// Months are Asia/Dhaka calendar months (a fixed UTC+6, no daylight saving).

export const RATING_KEYS = [
  "teachingClarity",
  "punctuality",
  "subjectKnowledge",
  "behaviorPatience",
  "classEngagement",
  "useOfClassTime",
  "rating",
] as const;

export type RatingKey = (typeof RATING_KEYS)[number];
export type Ratings = Record<RatingKey, number>;

/** What each rating asks the student, in the order the form shows them. `rating` is the overall score. */
export const RATING_CRITERIA: { key: RatingKey; label: string; hint: string }[] = [
  { key: "teachingClarity", label: "Teaching clarity", hint: "Explains lessons so you can understand them" },
  { key: "punctuality", label: "Punctuality", hint: "Joins on time and starts the class promptly" },
  { key: "subjectKnowledge", label: "Subject knowledge", hint: "Knows the topic well and answers your questions" },
  { key: "behaviorPatience", label: "Behaviour & patience", hint: "Is polite, kind and patient with you" },
  { key: "classEngagement", label: "Class engagement", hint: "Keeps you active and involved during class" },
  { key: "useOfClassTime", label: "Use of class time", hint: "Uses the full class time well" },
  { key: "rating", label: "Overall satisfaction", hint: "Your overall experience this month" },
];

/** The meaning of each score, 1 to 5 */
export const SCALE_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

export const TEXT_FIELDS = ["likeMost", "couldImprove", "issuesConcerns"] as const;
export type TextField = (typeof TEXT_FIELDS)[number];

/** The longest answer each written question accepts */
export const TEXT_MAX_LENGTH = 1000;

export const EMPTY_RATINGS: Ratings = {
  teachingClarity: 0,
  punctuality: 0,
  subjectKnowledge: 0,
  behaviorPatience: 0,
  classEngagement: 0,
  useOfClassTime: 0,
  rating: 0,
};

export const isScore = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5;

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

/** "YYYY-MM" of the Dhaka month that `now` falls in */
export const academyPeriod = (now: Date = new Date()) =>
  new Date(now.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 7);

/** The instants a Dhaka month starts (inclusive) and ends (exclusive) */
export function periodRange(period: string): { start: Date; end: Date } {
  const [year, month] = period.split("-").map(Number);
  return {
    start: new Date(Date.UTC(year, month - 1, 1) - DHAKA_OFFSET_MS),
    end: new Date(Date.UTC(year, month, 1) - DHAKA_OFFSET_MS),
  };
}

/** "December 2026" */
export const periodLabel = (period: string) =>
  new Date(`${period}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/** "15 Dec 2026", the Dhaka day of an instant */
export const dhakaDayLabel = (iso: string) =>
  new Date(new Date(iso).getTime() + DHAKA_OFFSET_MS).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

/** Short names for tight spaces (charts, PDF tables) */
export const CRITERIA_SHORT: Record<RatingKey, string> = {
  teachingClarity: "Clarity",
  punctuality: "Punctuality",
  subjectKnowledge: "Knowledge",
  behaviorPatience: "Patience",
  classEngagement: "Engagement",
  useOfClassTime: "Time use",
  rating: "Overall",
};

/**
 * A teacher sees a summary only when it is built from at least this many evaluations, so no single student's
 * answers can be picked out of it.
 */
export const MIN_ANONYMOUS_REVIEWS = 3;

/** True for "YYYY-MM" */
export const isPeriod = (value: unknown): value is string => typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);

/** The month `months` months after `period` (before it when negative) */
export function shiftPeriod(period: string, months: number): string {
  const [year, month] = period.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1 + months, 1));
  return d.toISOString().slice(0, 7);
}

/** "Dec 26" */
export const shortPeriodLabel = (period: string) =>
  new Date(`${period}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });

/** "Oct 2026 – Dec 2026", or one month, or "All time" */
export function rangeLabel(from?: string | null, to?: string | null): string {
  if (!from && !to) return "All time";
  if (from && to && from === to) return periodLabel(from);
  if (from && to) return `${periodLabel(from)} – ${periodLabel(to)}`;
  return from ? `From ${periodLabel(from)}` : `Until ${periodLabel(to as string)}`;
}

// ── Analytics shapes (admin dashboard, teacher summary, PDF) ─────────────────

export interface FeedbackSummary {
  count: number;
  /** Average of every score, keyed like the evaluation fields; null when there are no evaluations */
  averages: Record<RatingKey, number | null>;
  /** Share (0–100) of evaluations that would recommend the teacher */
  recommendRate: number | null;
  /** Evaluations that reported a problem */
  issuesCount: number;
  students: number;
}

export interface FeedbackTrendPoint {
  period: string;
  count: number;
  avgRating: number;
  recommendRate: number;
}

export interface FeedbackGroupRow {
  id: string;
  name: string;
  count: number;
  avgRating: number;
  averages: Record<RatingKey, number>;
  recommendRate: number;
  issuesCount: number;
}

export interface FeedbackAnalytics {
  summary: FeedbackSummary;
  /** Evaluations with each overall score, index 0 = 1 star */
  distribution: number[];
  trend: FeedbackTrendPoint[];
  teachers: FeedbackGroupRow[];
  courses: FeedbackGroupRow[];
}

export interface AdminFeedbackItem extends Ratings {
  _id: string;
  student: { _id: string; fullName: string; studentId?: string } | null;
  course: { _id: string; title: string } | null;
  teacher: { _id: string; fullName: string } | null;
  likeMost: string;
  couldImprove: string;
  issuesConcerns: string;
  recommend: boolean;
  period: string;
  createdAt: string;
}

export interface FeedbackComment {
  period: string;
  course: string;
  text: string;
}

/** Everything the teacher summary PDF prints */
export interface TeacherFeedbackReport {
  teacher: { _id: string; fullName: string; teacherId: string; designation: string; email: string };
  range: { from: string | null; to: string | null };
  analytics: FeedbackAnalytics;
  comments: { likeMost: FeedbackComment[]; couldImprove: FeedbackComment[]; issuesConcerns: FeedbackComment[] };
}

/** What a teacher sees about themselves: averages and anonymous comments, never who wrote them */
export interface TeacherFeedbackSummary {
  range: { from: string | null; to: string | null };
  /** False when fewer than MIN_ANONYMOUS_REVIEWS evaluations fall in the range: nothing else is sent then */
  enough: boolean;
  count: number;
  summary: FeedbackSummary | null;
  distribution: number[];
  /** Only months with at least MIN_ANONYMOUS_REVIEWS evaluations */
  trend: FeedbackTrendPoint[];
  comments: { likeMost: string[]; couldImprove: string[] };
}

// ── API shapes ───────────────────────────────────────────────────────────────

export interface FeedbackCourse {
  _id: string;
  title: string;
}

export interface FeedbackTeacher {
  _id: string;
  name: string;
  avatar: string;
}

export interface FeedbackHistoryItem extends Ratings {
  _id: string;
  course: { title: string } | null;
  teacher: { fullName: string } | null;
  likeMost?: string;
  couldImprove?: string;
  issuesConcerns?: string;
  recommend?: boolean;
  period?: string;
  createdAt: string;
}

export interface FeedbackPortalData {
  teacher: FeedbackTeacher | null;
  courses: FeedbackCourse[];
  history: FeedbackHistoryItem[];
  /** Courses already evaluated in the current month */
  submittedCourseIds: string[];
  /** The current Dhaka month, "YYYY-MM" */
  period: string;
}
