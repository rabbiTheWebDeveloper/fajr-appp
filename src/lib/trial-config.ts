// Copied from the website (src/lib/trial/config.ts); re-copy when the original changes. The one change for the app is
// the guarded ADMISSION_WHATSAPP line. The *_META badge classes are the website's (Tailwind) and are not used here.
//
// Trial users: people who want a free trial class before deciding on admission. Shared by the server, the admin
// pages, the teacher portal and the trial portal, so no database or Node imports here.

// ── Trial accounts ───────────────────────────────────────────────────────────

/**
 * - active: can sign in to the trial portal and book trials
 * - converted: took admission; a Student was created from this account and the trial sign-in is closed
 * - archived: the office closed the account (not interested, duplicate, unreachable); can be restored
 */
export const TRIAL_USER_STATUSES = ["active", "converted", "archived"] as const;
export type TrialUserStatus = (typeof TRIAL_USER_STATUSES)[number];

export const TRIAL_USER_STATUS_META: Record<TrialUserStatus, { label: string; badge: string }> = {
  active: { label: "Active", badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900" },
  converted: { label: "Admitted", badge: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900" },
  archived: { label: "Archived", badge: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700" },
};

export const isTrialUserStatus = (value: unknown): value is TrialUserStatus =>
  typeof value === "string" && (TRIAL_USER_STATUSES as readonly string[]).includes(value);

export const TRIAL_SOURCES = ["website", "facebook", "whatsapp", "referral", "walk-in", "other"] as const;
export type TrialSource = (typeof TRIAL_SOURCES)[number];
export const TRIAL_SOURCE_LABELS: Record<TrialSource, string> = {
  website: "Website",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  referral: "Referral",
  "walk-in": "Walk-in / Call",
  other: "Other",
};
export const isTrialSource = (value: unknown): value is TrialSource =>
  typeof value === "string" && (TRIAL_SOURCES as readonly string[]).includes(value);

export const TRIAL_GENDERS = ["male", "female", "other"] as const;
export type TrialGender = (typeof TRIAL_GENDERS)[number];

export const TEACHER_PREFERENCES = ["any", "male", "female"] as const;
export type TeacherPreference = (typeof TEACHER_PREFERENCES)[number];

export const TRIAL_LANGUAGES = ["", "bangla", "english", "arabic"] as const;
export type TrialLanguage = (typeof TRIAL_LANGUAGES)[number];

// ── Trial classes ────────────────────────────────────────────────────────────

/**
 * - requested: the trial user asked for a trial from the portal; the office still has to pick a teacher and a time
 * - scheduled: a teacher and a time are set; the teacher sees it in their portal
 * - completed: the teacher held it (and may have written an assessment)
 * - missed: the trial user did not join
 * - cancelled: called off by the office or the trial user
 */
export const TRIAL_SESSION_STATUSES = ["requested", "scheduled", "completed", "missed", "cancelled"] as const;
export type TrialSessionStatus = (typeof TRIAL_SESSION_STATUSES)[number];

export const TRIAL_SESSION_STATUS_META: Record<TrialSessionStatus, { label: string; badge: string; dot: string }> = {
  requested: { label: "Requested", badge: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900", dot: "bg-amber-500" },
  scheduled: { label: "Scheduled", badge: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900", dot: "bg-sky-500" },
  completed: { label: "Completed", badge: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900", dot: "bg-emerald-500" },
  missed: { label: "Missed", badge: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900", dot: "bg-rose-500" },
  cancelled: { label: "Cancelled", badge: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700", dot: "bg-slate-400" },
};

export const isTrialSessionStatus = (value: unknown): value is TrialSessionStatus =>
  typeof value === "string" && (TRIAL_SESSION_STATUSES as readonly string[]).includes(value);

/** Trials still to happen: they count against a trial user's open-trial limit and a teacher's free time */
export const OPEN_SESSION_STATUSES: readonly TrialSessionStatus[] = ["requested", "scheduled"];

export const ASSESSED_LEVELS = ["", "beginner", "intermediate", "advanced"] as const;
export type AssessedLevel = (typeof ASSESSED_LEVELS)[number];
export const ASSESSED_LEVEL_LABELS: Record<AssessedLevel, string> = {
  "": "Not assessed",
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const TRIAL_DURATIONS = [20, 30, 45, 60] as const;
export const DEFAULT_TRIAL_MINUTES = 30;
/** A trial user may have at most this many requested or scheduled trials at once */
export const MAX_OPEN_TRIALS = 2;
/** How long before a trial the teacher and the trial user get a reminder */
export const TRIAL_REMINDER_MINUTES = 30;
/** When the person in charge of the trial user is reminded: this many minutes before each trial */
export const IN_CHARGE_REMINDER_MINUTES = [30, 20, 10] as const;

export const MAX_NOTE = 2000;
export const MAX_REVIEW = 1000;

// ── Time: the academy works in Bangladesh time (UTC+6, no daylight saving) ──

export const ACADEMY_TIME_ZONE = "Asia/Dhaka";
const DHAKA_OFFSET_MINUTES = 6 * 60;
const LOCAL_INPUT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** A `datetime-local` value typed in Dhaka time ("2026-12-24T17:30") as an absolute instant, or null when unusable. */
export function dhakaInputToDate(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const match = LOCAL_INPUT.exec(value.trim());
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const date = new Date(Date.UTC(y, mo - 1, d, h, mi) - DHAKA_OFFSET_MINUTES * 60_000);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** An instant as a `datetime-local` value in Dhaka time, for filling an input. */
export function dateToDhakaInput(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const shifted = new Date(date.getTime() + DHAKA_OFFSET_MINUTES * 60_000);
  return shifted.toISOString().slice(0, 16);
}

/** "Tue, 24 Dec 2026, 5:30 PM" in Dhaka time */
export function formatDhaka(value: string | Date | null | undefined, options: Intl.DateTimeFormatOptions = {}): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: ACADEMY_TIME_ZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    ...options,
  }).format(date);
}

/** Only the time, "5:30 PM", in Dhaka time */
export const formatDhakaTime = (value: string | Date | null | undefined) =>
  formatDhaka(value, { weekday: undefined, day: undefined, month: undefined, year: undefined });

/** "YYYY-MM-DD" of an instant in Dhaka */
export function dhakaDayKey(value: string | Date): string {
  return dateToDhakaInput(value).slice(0, 10);
}

/** A readable "in 2 h 10 min" / "5 min ago" relative to now */
export function relativeFromNow(value: string | Date | null | undefined, now = Date.now()): string {
  if (!value) return "";
  const diff = new Date(value).getTime() - now;
  const past = diff < 0;
  let minutes = Math.round(Math.abs(diff) / 60_000);
  if (minutes < 1) return past ? "just now" : "starting now";
  const days = Math.floor(minutes / 1440);
  minutes -= days * 1440;
  const hours = Math.floor(minutes / 60);
  minutes -= hours * 60;
  const text = days > 0 ? `${days} d${hours ? ` ${hours} h` : ""}` : hours > 0 ? `${hours} h${minutes ? ` ${minutes} min` : ""}` : `${minutes} min`;
  return past ? `${text} ago` : `in ${text}`;
}

/** Whether a meeting link is a plain https address (the only kind stored) */
export function isSafeMeetLink(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 500) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

// ── What the APIs send ───────────────────────────────────────────────────────

export interface TrialTeacherCard {
  _id: string;
  fullName: string;
  teacherId: string;
  designation: string;
  avatar: string;
  gender: string;
  bio: string;
  languages: string[];
  rating: number;
  totalRatings: number;
}

/**
 * A teacher's portfolio as the trial portal shows it: the same story as the public teacher portfolio, without
 * the staff ID, contact details or outside links, and without a photo for female teachers.
 */
export interface TrialTeacherProfile {
  _id: string;
  fullName: string;
  gender: string;
  avatar: string;
  category: string;
  rating: number;
  totalRatings: number;
  bio: string;
  headline: string;
  keyExpertise: string[];
  currentService: string;
  impact: string;
  qualifications: { degree: string; institute: string; passingYear: number | null }[];
  experiences: { institute: string; position: string; time: string; description: string }[];
  achievements: { title: string; year: string; description: string }[];
}

export interface TrialCourseRef {
  _id: string;
  title: string;
  courseId?: string;
}

/** A trial user's review and a teacher's trial report can be changed for this long after they are first sent */
export const EDIT_WINDOW_MINUTES = 15;

/** Whether something first sent at `sentAt` can still be changed at `now` (ms). Not sent yet: it can. */
export function canStillEdit(sentAt: string | Date | null | undefined, now: number): boolean {
  if (!sentAt) return true;
  const sent = new Date(sentAt).getTime();
  return !Number.isNaN(sent) && now <= sent + EDIT_WINDOW_MINUTES * 60_000;
}

/**
 * When the teacher's report on a trial was first sent, which starts its edit window. Null: there is no report yet,
 * so the teacher may write one (the office marked the trial as held, or changed its status).
 * Trials reported before `teacherReportedAt` existed have no such field at all (not even null): for those the report
 * counts as sent when the trial was marked held, so they are final too.
 */
export function teacherReportSentAt(trial: {
  teacherReportedAt?: string | Date | null;
  teacherFeedback?: unknown;
  status?: unknown;
  completedAt?: string | Date | null;
  updatedAt?: string | Date | null;
}): string | Date | null {
  if (trial.teacherReportedAt !== undefined) return trial.teacherReportedAt;
  if (!trial.teacherFeedback && trial.status !== "missed") return null;
  return trial.completedAt ?? trial.updatedAt ?? null;
}

/** Whole minutes left to change something sent at `sentAt` (at least 1 while it can be), 0 once it is final */
export function editMinutesLeft(sentAt: string | Date | null | undefined, now: number): number {
  if (!sentAt || !canStillEdit(sentAt, now)) return 0;
  return Math.max(1, Math.ceil((new Date(sentAt).getTime() + EDIT_WINDOW_MINUTES * 60_000 - now) / 60_000));
}

export interface TrialReview {
  rating: number;
  comment: string;
  /** Last saved */
  at: string;
  /** First sent: the edit window runs from here */
  submittedAt: string;
}

export interface TrialSessionRow {
  _id: string;
  status: TrialSessionStatus;
  scheduledAt: string | null;
  preferredAt: string | null;
  durationMinutes: number;
  meetLink: string;
  requestNote: string;
  adminNote?: string;
  teacherFeedback: string;
  assessedLevel: AssessedLevel;
  /** When the teacher first sent their report: the edit window runs from here */
  teacherReportedAt: string | null;
  cancelReason: string;
  completedAt: string | null;
  createdVia: "admin" | "portal";
  review: TrialReview | null;
  teacher: TrialTeacherCard | null;
  course: TrialCourseRef | null;
  /** Who the trial is for. `trialUserId` and `phone` are sent to the office only, never to the teacher */
  trialUser?: { _id: string; fullName: string; trialUserId?: string; gender: string; age: number | null; phone?: string; country: string };
  createdAt: string;
}

export interface TrialUserRow {
  _id: string;
  trialUserId: string;
  fullName: string;
  guardianName: string;
  email: string;
  phone: string;
  whatsappNumber: string;
  gender: TrialGender;
  age: number | null;
  country: string;
  preferredCourse: TrialCourseRef | null;
  preferredLanguage: TrialLanguage;
  preferredTeacherGender: TeacherPreference;
  source: TrialSource;
  notes: string;
  status: TrialUserStatus;
  archiveReason: string;
  archivedAt: string | null;
  convertedAt: string | null;
  convertedStudent: { _id: string; studentId: string; fullName: string } | null;
  /** How the admission happened: by the office, or by the person paying online */
  convertedVia: "office" | "online-payment" | null;
  /** The admission fees the office set for this person (null: not set yet) */
  fees: TrialFees;
  lead: string | null;
  /** The office person looking after them. Only they can release it; nobody else can change it. */
  inCharge: TrialInCharge | null;
  lastLogin: string | null;
  createdAt: string;
  createdByName?: string;
  /** Counts over this person's trials, for the list */
  stats?: { total: number; open: number; completed: number; missed: number; nextAt: string | null; lastAt: string | null };
}

export interface TrialInCharge {
  _id: string;
  fullName: string;
  since: string | null;
  assignedByName: string;
  /** Sent with one trial user's details: false when the in-charge cannot open Trial Users (a super admin may then change it) */
  canOpenTrialUsers?: boolean;
  /** Sent with one trial user's details: false when the in-charge's account is switched off (then anyone may reassign) */
  active?: boolean;
}

/** Someone who can be put in charge of trial users: any active account of the User model */
export interface InChargeOption {
  _id: string;
  fullName: string;
  role: string;
  designation: string;
}

/** The "In charge" filter of the trial user list; the API also takes one office account's id in its place */
export const IN_CHARGE_FILTERS = ["all", "mine", "unassigned"] as const;
export type InChargeFilter = (typeof IN_CHARGE_FILTERS)[number];

// ── Date filters on the office lists: one day, a range of days or a month, as Dhaka days ──

/** What the date filter is set to. Days are "YYYY-MM-DD", months "YYYY-MM", both Dhaka time. */
export type DateFilter =
  | { mode: "any" }
  | { mode: "day"; day: string }
  | { mode: "range"; from: string; to: string }
  | { mode: "month"; month: string };

export const ANY_DATE: DateFilter = { mode: "any" };
const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_KEY = /^(\d{4})-(\d{2})$/;

const isDayKey = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  const match = DAY_KEY.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};

/**
 * The days a date filter covers, both included, as the `from` / `to` the list APIs take.
 * A range may be open on one side; null when the filter is off or not filled in yet.
 */
export function dateFilterToDays(filter: DateFilter): { from?: string; to?: string } | null {
  switch (filter.mode) {
    case "day":
      return isDayKey(filter.day) ? { from: filter.day, to: filter.day } : null;
    case "range": {
      const from = isDayKey(filter.from) ? filter.from : undefined;
      const to = isDayKey(filter.to) ? filter.to : undefined;
      if (!from && !to) return null;
      // Typed the wrong way round: read it as the range they meant
      if (from && to && from > to) return { from: to, to: from };
      return { from, to };
    }
    case "month": {
      const match = MONTH_KEY.exec(filter.month);
      if (!match) return null;
      const [, y, m] = match.map(Number);
      if (m < 1 || m > 12) return null;
      const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
      return { from: `${filter.month}-01`, to: `${filter.month}-${String(last).padStart(2, "0")}` };
    }
    default:
      return null;
  }
}

/**
 * `from` / `to` query values (Dhaka days, both included) as instants for a Mongo range:
 * `start` is midnight Dhaka time at the start of `from`, `end` midnight after `to` (exclusive).
 * Unusable values are ignored; null when neither is usable.
 */
export function dhakaDayBounds(from: string | null | undefined, to: string | null | undefined): { start?: Date; end?: Date } | null {
  let first = isDayKey(from) ? from : undefined;
  let last = isDayKey(to) ? to : undefined;
  if (!first && !last) return null;
  if (first && last && first > last) [first, last] = [last, first];
  const start = first ? (dhakaInputToDate(`${first}T00:00`) ?? undefined) : undefined;
  const lastStart = last ? dhakaInputToDate(`${last}T00:00`) : null;
  const end = lastStart ? new Date(lastStart.getTime() + 24 * 60 * 60_000) : undefined;
  return { start, end };
}

/** A Mongo condition for a date field from `dhakaDayBounds` */
export function boundsToRange(bounds: { start?: Date; end?: Date }): Record<string, Date> {
  return { ...(bounds.start ? { $gte: bounds.start } : {}), ...(bounds.end ? { $lt: bounds.end } : {}) };
}

export interface TrialOverview {
  total: number;
  active: number;
  converted: number;
  archived: number;
  requested: number;
  upcoming: number;
  completed: number;
  /** Converted share of everyone who finished at least one trial, 0-100 */
  conversionRate: number;
  /** Online admission payments the office must look at (risky, mismatched, failed admission, paid twice) */
  paymentsToReview: number;
}

// ── Contact ──────────────────────────────────────────────────────────────────

/**
 * The WhatsApp number (digits, with country code) a trial user messages to take admission. Set
 * NEXT_PUBLIC_ADMISSION_WHATSAPP to change it; otherwise the academy's primary support desk is used.
 */
// App copy: the website's env setting does not reach the phone, so it is read only when there is one
export const ADMISSION_WHATSAPP = ((typeof process !== "undefined" && process.env?.NEXT_PUBLIC_ADMISSION_WHATSAPP) || "8801410764581").replace(/\D/g, "");

export const admissionWhatsAppLink = (message: string) => `https://wa.me/${ADMISSION_WHATSAPP}?text=${encodeURIComponent(message)}`;

// ── Admission payment (SSLCommerz) ───────────────────────────────────────────

/** SSLCommerz takes one payment of 10 to 500,000 BDT */
export const ADMISSION_MIN_TOTAL = 10;
export const ADMISSION_MAX_TOTAL = 500_000;
/** The largest single fee the office can set */
export const MAX_FEE = ADMISSION_MAX_TOTAL;

export interface TrialFees {
  admissionFee: number | null;
  monthlyFee: number | null;
  updatedAt: string | null;
}

/** Whole taka, as the academy writes it: ৳9,000 */
export const formatTaka = (amount: number) => `৳${Math.round(amount).toLocaleString("en-US")}`;

/**
 * One online admission payment. `pending` until the gateway answers; `success` only after the server checked it
 * with SSLCommerz's validation API; `on-hold` when SSLCommerz flagged the payment as risky (the office checks it);
 * `rejected` when the validated amount or currency did not match what was asked.
 */
export const TRIAL_PAYMENT_STATUSES = ["pending", "success", "failed", "cancelled", "on-hold", "rejected"] as const;
export type TrialPaymentStatus = (typeof TRIAL_PAYMENT_STATUSES)[number];

export const TRIAL_PAYMENT_STATUS_META: Record<TrialPaymentStatus, { label: string; badge: string }> = {
  pending: { label: "Processing", badge: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300" },
  success: { label: "Paid", badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300" },
  failed: { label: "Failed", badge: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300" },
  cancelled: { label: "Cancelled", badge: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300" },
  "on-hold": { label: "Under review", badge: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" },
  rejected: { label: "Rejected", badge: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300" },
};

/** What happened to the trial account after a payment: the student account is made once, from one payment */
export const TRIAL_CONVERSION_STATUSES = ["not-started", "converting", "converted", "failed", "duplicate"] as const;
export type TrialConversionStatus = (typeof TRIAL_CONVERSION_STATUSES)[number];

export const TRIAL_CONVERSION_META: Record<TrialConversionStatus, { label: string; badge: string }> = {
  "not-started": { label: "Not admitted", badge: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300" },
  converting: { label: "Admitting…", badge: "bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300" },
  converted: { label: "Admitted", badge: "bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300" },
  failed: { label: "Admission failed", badge: "bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300" },
  duplicate: { label: "Paid twice", badge: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300" },
};

/** Why an attempt did not go through, in words a parent understands */
export const PAYMENT_REASON_TEXT: Record<string, string> = {
  cancelled: "The payment was cancelled before it was completed.",
  failed: "The payment did not go through. No money was taken, or it will be returned by your bank.",
  gateway_unavailable: "The payment page could not be opened. Please try again in a few minutes.",
  amount_mismatch: "The amount paid did not match your admission fees. Our team will contact you.",
  risk_review: "Your payment was received and is being checked by our team. You will hear from us soon.",
};

export interface TrialPaymentRow {
  _id: string;
  transactionId: string;
  status: TrialPaymentStatus;
  conversionStatus: TrialConversionStatus;
  admissionFee: number;
  monthlyFee: number;
  total: number;
  courseTitle: string;
  /** What SSLCommerz confirmed, once it answered */
  paidAmount: number | null;
  paidAt: string | null;
  bankTranId: string;
  cardBrand: string;
  failureReason: string;
  conversionError: string;
  needsReview: boolean;
  reviewNote: string;
  studentId: string;
  createdAt: string;
}

/** A payment in the office's list of all online admission payments */
export interface TrialPaymentListRow extends TrialPaymentRow {
  trialUser: { _id: string; fullName: string; trialUserId: string; phone: string } | null;
}

/** The "Become a student" offer in the trial portal */
export interface AdmissionOffer {
  /** Pay Now works only when this is true */
  eligible: boolean;
  /** Why not, for the portal: "fees-not-set" | "trial-not-completed" | "in-progress" | "under-review" */
  reason: string;
  message: string;
  fees: { admissionFee: number; monthlyFee: number; total: number } | null;
  courseTitle: string;
  lastPayment: { transactionId: string; status: TrialPaymentStatus; failureReason: string; createdAt: string } | null;
}
