import { api } from "@/api/client";
import { DAY_SHORT, MONTH_SHORT, formatClock, formatDate } from "@/lib/format";
import { TRIAL_SESSION_STATUS_META, dhakaInputToDate, type TeacherPreference, type TrialCourseRef, type TrialLanguage, type TrialSessionRow, type TrialSessionStatus } from "@/lib/trial-config";
import type { ReminderPlan } from "@/notifications/reminders";
import type { Tone } from "@/theme/palette";

/**
 * What the trial portal's screens share: the shapes the /api/trial-portal routes answer with, and the time
 * formatting. Times are shown in Bangladesh time like the rest of the academy, with the phone's own time next to
 * them when the phone is set to another time zone. (No Intl time zones here: Android's JavaScript engine does
 * not support them everywhere, so the academy-time helpers in lib/format do the work.)
 */

/** GET /api/trial-portal/me → data */
export interface TrialMe {
  profile: {
    _id: string;
    trialUserId: string;
    fullName: string;
    guardianName: string;
    email: string;
    phone: string;
    whatsappNumber: string;
    gender: string;
    age: number | null;
    country: string;
    preferredCourse: TrialCourseRef | null;
    preferredLanguage: TrialLanguage;
    preferredTeacherGender: TeacherPreference;
    memberSince: string;
  };
  next: TrialSessionRow | null;
  counts: { requested: number; scheduled: number; completed: number; missed: number; cancelled: number; toReview: number };
}

/** GET /api/trial-portal/courses → items */
export interface TrialCourse {
  _id: string;
  courseId: string;
  title: string;
  description: string;
  level: string;
  language: string;
  thumbnail: string;
  activeStudents: number;
  isPreferred: boolean;
}

/** GET /api/trial-portal/reviews */
export interface TrialReviewsData {
  summary: { average: number; count: number; recommendPercent: number | null };
  items: { _id: string; kind: "student" | "trial"; rating: number; text: string; course: string; at: string }[];
  mine: { _id: string; rating: number; comment: string; at: string; teacher: string; course: string; scheduledAt: string | null }[];
}

/** How each trial status looks in the app */
export const STATUS_TONE: Record<TrialSessionStatus, Tone> = {
  requested: "warning",
  scheduled: "info",
  completed: "success",
  missed: "danger",
  cancelled: "neutral",
};

export const statusLabel = (status: TrialSessionStatus) => TRIAL_SESSION_STATUS_META[status]?.label ?? status;

/** "Tue, 24 Dec 2026, 5:30 PM" in Bangladesh time */
export function formatWhen(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const day = formatDate(value, "weekday", "");
  return day ? `${day}, ${formatClock(value)}` : "—";
}

/** "Tue, 24 Dec 2026" in Bangladesh time */
export const formatDay = (value: string | Date | null | undefined) => formatDate(value ?? null, "weekday");

/** Bangladesh is UTC+6 all year: a phone whose clock is 360 minutes ahead of UTC already shows academy time */
const DHAKA_OFFSET = -360;

/**
 * The same moment on the phone's own clock ("Tue, 24 Dec, 6:30 AM"), when the phone is in another time zone;
 * null when it is in Bangladesh time. Accepts an instant or a "YYYY-MM-DDTHH:mm" typed in Bangladesh time.
 */
export function localPreview(value: string | Date | null | undefined): string | null {
  if (!value) return null;
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? dhakaInputToDate(value) : new Date(value);
  if (!date || Number.isNaN(date.getTime()) || date.getTimezoneOffset() === DHAKA_OFFSET) return null;
  const hours = date.getHours();
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${DAY_SHORT[date.getDay()]}, ${date.getDate()} ${MONTH_SHORT[date.getMonth()]}, ${h12}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
}

/** A trial's join link opens from 15 minutes before the start until it is over */
export function isJoinable(session: TrialSessionRow, now: number): boolean {
  if (session.status !== "scheduled" || !session.scheduledAt || !session.meetLink) return false;
  const start = new Date(session.scheduledAt).getTime();
  return now >= start - 15 * 60_000 && now <= start + session.durationMinutes * 60_000;
}

/** A request, or a scheduled trial more than an hour away, can be cancelled from the app (the server checks too) */
export function isCancellable(session: TrialSessionRow, now: number): boolean {
  if (session.status === "requested") return true;
  return session.status === "scheduled" && !!session.scheduledAt && new Date(session.scheduledAt).getTime() - now > 60 * 60_000;
}

/** The trial student's scheduled trials, for the phone's own reminders (10 minutes before and at the start) */
export async function loadTrialReminderPlan(): Promise<ReminderPlan> {
  const reply = await api.get<{ success?: boolean; items?: TrialSessionRow[] }>("/api/trial-portal/sessions");
  const now = Date.now();
  const trials = (reply.items ?? [])
    .filter((s) => s.status === "scheduled" && s.scheduledAt && new Date(s.scheduledAt).getTime() > now)
    .map((s) => ({ at: s.scheduledAt as string, who: s.teacher?.fullName ?? "", course: s.course?.title }));
  return { role: "trial", slots: [], trials };
}
