// What earns and costs a teacher gems, and when a finished class counts as a real one. Shared by the class API, the
// gems service, the teacher leaderboard (on-time points) and the pages that explain the rules: no database imports here.

/** Gem values per action (negative = deduction) */
export const GEM_VALUES: Record<string, number> = {
  class_scheduled: 1,
  class_completed: 3,
  student_present: 2,
  student_absent: -1,
  notes_bonus: 1, // the teacher wrote what was taught when ending the class
  class_cancelled: -2,
  class_reset: -1,
  streak_7: 5,
  streak_30: 20,
  early_start_penalty: -10, // started 10+ min before scheduled time
  not_ended_penalty: -20, // class not ended within 10 min after scheduled end time
};

/** Gems a meeting request to the CEO costs: the only thing gems are spent on today */
export const CEO_MEETING_GEMS = 10;

/** A class is on time when it starts less than this many minutes early and no more than this many late */
export const ON_TIME_MINS = 10;

/** How long the teacher waits for a student who never comes before the class counts */
export const MIN_ABSENT_WAIT_MINS = 10;

const DEFAULT_CLASS_MINS = 45;

/** The least a class must run to earn gems and on-time points: half its planned time, or the wait for an absent student */
export function minClassMinutes(plannedMins: unknown, attendance: unknown): number {
  if (attendance === "absent") return MIN_ABSENT_WAIT_MINS;
  return Math.ceil((Number(plannedMins) || DEFAULT_CLASS_MINS) / 2);
}

/** The topic a class gets when the system creates it from the routine, before the teacher writes a real one */
export function autoClassTopic(courseTitle?: string | null, studentName?: string | null): string {
  return `${courseTitle || "Class Session"} - ${studentName ?? ""}`;
}
