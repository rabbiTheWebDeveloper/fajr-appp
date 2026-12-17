import { api } from "@/api/client";
import { DAY_NAMES, academyDateKey, minutesToTime24, timeToMinutes } from "@/lib/format";
import { SLOT_DAYS, parseTimeToMins } from "@/lib/teacher-slot-shared";
import type { ClassSlot, ReminderPlan } from "@/notifications/reminders";
import { schedulesForDay, type ScheduleReply } from "@/screens/teacher/schedule/schedule-utils";

interface TodayClassesReply {
  success?: boolean;
  classes?: { status?: string; student?: { _id?: string } | string | null }[];
}

/** The students whose class of today the teacher has already created (or started, or finished) */
async function handledToday(): Promise<string[]> {
  try {
    const reply = await api.get<TodayClassesReply>("/api/teacher-portal/class", { all: true, date: academyDateKey() });
    if (!reply.success || !Array.isArray(reply.classes)) return [];
    return reply.classes
      .filter((cl) => cl.status !== "cancelled")
      .map((cl) => (cl.student && typeof cl.student === "object" ? String(cl.student._id ?? "") : String(cl.student ?? "")))
      .filter(Boolean);
  } catch {
    // Offline: every class keeps its reminders
    return [];
  }
}

/**
 * The teacher's weekly class routine as phone notifications: one slot per class per weekday,
 * plus today's classes that are already created (they need no "create the class" reminder).
 * Throws when the routine cannot be loaded, so the settings screen can say so.
 */
export async function loadTeacherReminderPlan(): Promise<ReminderPlan> {
  const [reply, handled] = await Promise.all([api.get<ScheduleReply>("/api/teacher-portal/schedule"), handledToday()]);
  if (!reply.success || !Array.isArray(reply.schedules)) {
    throw new Error(reply.message || "Could not load your class routine.");
  }

  const slots: ClassSlot[] = [];
  for (const dayKey of SLOT_DAYS) {
    const dayOfWeek = DAY_NAMES.findIndex((name) => name.toLowerCase() === dayKey);
    for (const item of schedulesForDay(reply.schedules, dayKey)) {
      if (item.isActive === false) continue;
      // A class with no usable start time cannot have a reminder
      const startMins = timeToMinutes(item.startTime) ?? parseTimeToMins(item.startTime);
      if (startMins === null || startMins >= 1440) continue;

      slots.push({
        dayOfWeek,
        time: minutesToTime24(startMins),
        who: item.student?.fullName?.trim() || "Student",
        course: item.course?.title?.trim() || undefined,
        key: String(item.student?._id ?? item._id),
      });
    }
  }
  return { role: "teacher", slots, handledToday: handled };
}
