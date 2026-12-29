import { ApiError, apiRaw } from "@/api/client";
import { DAY_SHORT, MONTH_SHORT, academyClock, academyDateKey, formatClock, shiftDateKey } from "@/lib/format";
import type { Tone } from "@/theme/palette";
import type { IconName, Option } from "@/ui";

/* ═══════════════════════════════ Types ═══════════════════════════════ */

export type TicketStatus = "open" | "in-progress" | "resolved" | "closed" | "on-hold";
export type Priority = "low" | "medium" | "high" | "urgent";
export type StatusTab = "all" | TicketStatus;

export interface TicketAttachment {
  _id?: string;
  title?: string;
  url?: string;
}

export interface TicketMessage {
  _id?: string;
  sender?: string;
  senderName?: string;
  senderModel?: "User" | "Teacher" | "Student" | string;
  content: string;
  sentAt: string;
  isInternal?: boolean;
  attachments?: TicketAttachment[];
}

export interface TicketItem {
  _id: string;
  ticketId: string;
  title: string;
  description: string;
  category: string;
  priority?: Priority;
  status: TicketStatus;
  raisedByName?: string;
  raisedByEmail?: string;
  assignedToName?: string;
  assignedTo?: { fullName?: string; email?: string } | string | null;
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string | null;
  closedAt?: string | null;
  messages?: TicketMessage[];
  tags?: string[];
  feedback?: { rating?: number | null; comment?: string; submittedAt?: string | null };
  resolutionNote?: string;
}

export interface Category {
  /** Exact label: the API stores it in `tags[0]`, do not rename */
  label: string;
  short: string;
  icon: IconName;
  desc: string;
}

/** GET /api/teacher-portal/tickets */
export interface TicketsReply {
  success?: boolean;
  message?: string;
  tickets?: TicketItem[];
  total?: number;
  page?: number;
  totalPages?: number;
  statusCounts?: Record<TicketStatus, number>;
}

/** POST / PUT / PATCH /api/teacher-portal/tickets */
export interface TicketMutationReply {
  success?: boolean;
  message?: string;
  ticket?: TicketItem;
  activeTicketId?: string;
}

/* ═══════════════════════════════ Constants ═══════════════════════════════ */

export const TICKETS_PATH = "/api/teacher-portal/tickets";

export const CATEGORIES: Category[] = [
  { label: "Class & Schedule Issue", short: "Class and schedule", icon: "calendar", desc: "Rescheduling, overlaps, class links" },
  { label: "Student Issue", short: "Student", icon: "student", desc: "Attendance, behaviour, level, progress" },
  { label: "Salary Issue", short: "Salary", icon: "wallet", desc: "Calculations, deductions, payouts" },
  { label: "IT & Portal Support", short: "App and portal", icon: "smartphone", desc: "Login, mic or camera, app problems" },
  { label: "HR & Leave Inquiry", short: "HR and leave", icon: "briefcase", desc: "Leave requests, documents" },
  { label: "Head of Curriculum and Teacher Development", short: "Curriculum and training", icon: "book-open", desc: "Syllabus, teaching methods, training" },
  { label: "Academic Support", short: "Academic", icon: "graduation-cap", desc: "Exam materials, course guidelines" },
  { label: "Payment & Fee Issue", short: "Student fees", icon: "receipt", desc: "A student's payment or invoice" },
  { label: "General Feedback & Other", short: "Something else", icon: "message-square", desc: "Other questions and suggestions" },
];

export const STATUS_META: Record<TicketStatus, { label: string; tone: Tone }> = {
  open: { label: "Sent", tone: "primary" },
  "in-progress": { label: "In review", tone: "warning" },
  "on-hold": { label: "On hold", tone: "neutral" },
  resolved: { label: "Resolved", tone: "success" },
  closed: { label: "Closed", tone: "neutral" },
};

export const PRIORITIES: (Option<Priority> & { description: string })[] = [
  { value: "low", label: "Low", description: "Whenever it suits" },
  { value: "medium", label: "Normal", description: "Within a working day" },
  { value: "high", label: "High", description: "It affects my classes" },
  { value: "urgent", label: "Urgent", description: "A class cannot go on" },
];

export const STATUS_TABS: { key: StatusTab; label: string }[] = [
  { key: "all", label: "All" },
  { key: "open", label: "Sent" },
  { key: "in-progress", label: "In review" },
  { key: "on-hold", label: "On hold" },
  { key: "resolved", label: "Resolved" },
  { key: "closed", label: "Closed" },
];

export const FAQ_ITEMS = [
  { q: "How fast will I get a reply?", a: "Coordinators work Saturday to Thursday. They look at a ticket within 2 to 4 working hours, and most are solved within 24 hours." },
  { q: "Why can I have only one open ticket?", a: "So that each matter gets full attention and nothing is asked twice. You can write as many replies in it as you need, and start a new one as soon as it is resolved." },
  { q: "How do I report a student who is absent or not assigned?", a: "Choose Student, and write the student's full name, the course, and the date or the problem. The coordinator then speaks to the guardian." },
  { q: "When is the salary worked out and paid?", a: "Accounts does it between the 1st and the 7th of every month. If your class count looks wrong, send a Salary ticket before the 5th." },
  { q: "Can I open a resolved ticket again?", a: "No, a resolved or closed ticket is final. You can still read it and rate the help you got. For something new, start a new ticket." },
];

export const QUICK_REPLIES = ["Thank you for the update.", "It is solved now, thank you.", "Understood, I will wait.", "Please see the new details above."];

export const RATING_LABELS = ["", "Poor", "Fair", "Good", "Great", "Excellent"];
export const PAGE_SIZE = 10;
export const EMPTY_COUNTS: Record<TicketStatus, number> = { open: 0, "in-progress": 0, resolved: 0, closed: 0, "on-hold": 0 };

/* ═══════════════════════════════ Helpers ═══════════════════════════════ */

export const isActiveStatus = (s?: string) => s === "open" || s === "in-progress" || s === "on-hold";
export const isFinalStatus = (s?: string) => s === "resolved" || s === "closed";
export const statusMeta = (s?: string) => STATUS_META[s as TicketStatus] ?? STATUS_META.open;
export const priorityMeta = (p?: string) => PRIORITIES.find((x) => x.value === p) ?? PRIORITIES[1];
export const ticketCode = (t: TicketItem) => t.ticketId || t._id.slice(-6).toUpperCase();
export const isOwnMessage = (m: TicketMessage) => m.senderModel === "Teacher";

export function assigneeName(t: TicketItem): string {
  if (t.assignedToName) return t.assignedToName;
  if (t.assignedTo && typeof t.assignedTo === "object") return t.assignedTo.fullName || "";
  return "";
}

/** Older tickets carry their category with the word "instructor" for a teacher */
const currentWording = (label?: string) => (label ?? "").replace(/instructor/g, "teacher").replace(/Instructor/g, "Teacher");

export function resolveCategory(t: Pick<TicketItem, "tags" | "category" | "title">): Category {
  const tag = currentWording(t.tags?.[0]);
  const byTag = CATEGORIES.find((c) => c.label === tag);
  if (byTag) return byTag;
  const byLabel = CATEGORIES.find((c) => c.label.toLowerCase() === currentWording(t.category).toLowerCase() || c.label === t.title);
  if (byLabel) return byLabel;
  const raw = currentWording(t.category) || "general";
  const name = raw.charAt(0).toUpperCase() + raw.slice(1);
  return { label: name, short: name, icon: "message-square", desc: "" };
}

/** Removes staff-only notes and the auto-copied description that the API stores as the first message. */
export function visibleMessages(t: TicketItem): TicketMessage[] {
  const msgs = (t.messages || []).filter((m) => !m.isInternal);
  if (msgs[0] && isOwnMessage(msgs[0]) && (msgs[0].content || "").trim() === (t.description || "").trim()) return msgs.slice(1);
  return msgs;
}

export function lastActivity(t: TicketItem): string | undefined {
  const msgs = visibleMessages(t);
  return msgs.length ? msgs[msgs.length - 1].sentAt : t.updatedAt || t.createdAt;
}

/** A staff reply is the latest message on an active ticket → teacher should look. */
export function hasNewStaffReply(t: TicketItem): boolean {
  if (!isActiveStatus(t.status)) return false;
  const msgs = visibleMessages(t);
  return msgs.length > 0 && !isOwnMessage(msgs[msgs.length - 1]);
}

export function mergeTicket(old: TicketItem | undefined | null, upd: TicketItem): TicketItem {
  if (!old) return upd;
  return {
    ...old,
    ...upd,
    // Mutation endpoints return an un-populated `assignedTo` (ObjectId string): keep the populated copy
    assignedTo: upd.assignedTo && typeof upd.assignedTo === "object" ? upd.assignedTo : old.assignedTo,
  };
}

/** "2:30 PM" (academy time) */
export function formatTicketTime(iso?: string | null): string {
  return formatClock(iso, "");
}

/** The day separator of the conversation: "Today", "Yesterday" or "Thu, 5 Nov" (with the year when it is not this year) */
export function dayLabel(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const key = academyDateKey(date);
  const today = academyDateKey();
  if (key === today) return "Today";
  if (key === shiftDateKey(today, -1)) return "Yesterday";
  const clock = academyClock(date);
  const year = clock.getUTCFullYear();
  return `${DAY_SHORT[clock.getUTCDay()]}, ${clock.getUTCDate()} ${MONTH_SHORT[clock.getUTCMonth()]}${year !== Number(today.slice(0, 4)) ? ` ${year}` : ""}`;
}

/**
 * A ticket mutation, read the way the website reads it: the reply's own `success` flag decides,
 * and the server's `message` is the error text whatever the HTTP status was.
 */
export async function ticketMutation(method: "POST" | "PUT" | "PATCH", body: Record<string, unknown>, fallback: string): Promise<{ data?: TicketMutationReply; error?: string }> {
  try {
    const reply = await apiRaw<TicketMutationReply>(TICKETS_PATH, { method, body });
    if (reply.data?.success) return { data: reply.data };
    return { error: reply.data?.message || fallback };
  } catch (e) {
    return { error: e instanceof ApiError && e.message ? e.message : "No internet connection. Please try again." };
  }
}
