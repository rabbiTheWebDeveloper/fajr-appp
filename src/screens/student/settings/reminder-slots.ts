import { api } from "@/api/client";
import { academyDateKey, minutesToTime24 } from "@/lib/format";
import { weeklySlotsOf, type ScheduleTimes, type SlotDay } from "@/lib/teacher-slot-shared";
import type { ClassSlot, ReminderPlan } from "@/notifications/reminders";

/** The student's weekly Schedule document, as GET /api/student-portal/schedule returns it (course and teacher populated) */
interface StudentScheduleDoc extends ScheduleTimes {
  _id?: string;
  course?: { _id?: string; title?: string } | string | null;
  teacher?: { _id?: string; fullName?: string; email?: string } | string | null;
  isActive?: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
}

interface ScheduleReply {
  success?: boolean;
  message?: string;
  /** null when the student has no weekly schedule yet */
  schedule?: StudentScheduleDoc | null;
}

/** Schedule documents name their days in words; notifications count from Sunday = 0 */
const DAY_INDEX: Record<SlotDay, number> = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };

function dateKeyOf(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : academyDateKey(date);
}

/**
 * The student's weekly routine as phone notifications: one slot per class per weekday, limited to the
 * schedule's effective dates. A schedule that is switched off gives none.
 */
export async function loadStudentReminderPlan(): Promise<ReminderPlan> {
  const reply = await api.get<ScheduleReply>("/api/student-portal/schedule");
  const schedule = reply.schedule;
  if (!schedule || schedule.isActive === false) return { role: "student", slots: [] };

  const teacherName = schedule.teacher && typeof schedule.teacher === "object" ? (schedule.teacher.fullName ?? "").trim() : "";
  const courseTitle = schedule.course && typeof schedule.course === "object" ? (schedule.course.title ?? "").trim() : "";
  const startsOn = dateKeyOf(schedule.effectiveFrom);
  const endsOn = dateKeyOf(schedule.effectiveTo);

  const slots: ClassSlot[] = weeklySlotsOf(schedule).map((slot) => ({
    dayOfWeek: DAY_INDEX[slot.day],
    time: minutesToTime24(slot.startMins),
    who: teacherName,
    course: courseTitle || undefined,
    key: String(schedule._id ?? "schedule"),
    startsOn,
    endsOn,
  }));
  return { role: "student", slots };
}
