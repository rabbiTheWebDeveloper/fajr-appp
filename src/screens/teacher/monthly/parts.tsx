import React from "react";

import { absoluteUrl } from "@/api/client";
import { formatTime12, titleCase } from "@/lib/format";
import type { Tone } from "@/theme/palette";
import { Avatar, Badge, InfoRow, ListGroup, ListItem, Section, Sheet, T } from "@/ui";
import { sessionDateLabel, sessionMinutes, type Session } from "@/screens/teacher/monthly/utils";

/** Student photos are stored as full URLs; a site-relative one is made absolute */
function avatarUri(avatar?: string | null): string | null {
  return avatar ? absoluteUrl(avatar) : null;
}

const STATUS_LOOK: Record<string, { label: string; tone: Tone }> = {
  scheduled: { label: "Scheduled", tone: "neutral" },
  "in-progress": { label: "In progress", tone: "danger" },
  paused: { label: "Paused", tone: "warning" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

/** The one thing worth saying about a class: the attendance once it was held, where it stands until then */
function outcome(s: Session): { label: string; tone: Tone; icon?: "check" | "x" } {
  if (s.studentAttendance === "present") return { label: "Present", tone: "success", icon: "check" };
  if (s.studentAttendance === "absent") return { label: "Absent", tone: "danger", icon: "x" };
  if (s.status === "completed") return { label: "Not marked", tone: "warning" };
  return STATUS_LOOK[s.status] ?? { label: titleCase(s.status), tone: "neutral" };
}

/** One class in a list: whose, what and when, and how it went */
export function SessionRow({ session: s, withDate, onPress }: { session: Session; withDate?: boolean; onPress: () => void }) {
  const look = outcome(s);
  return (
    <ListItem
      left={<Avatar uri={avatarUri(s.student?.avatar)} name={s.student?.fullName} size={40} />}
      title={s.student?.fullName || "Student not found"}
      subtitle={[s.course?.title, withDate ? sessionDateLabel(s) : "", formatTime12(s.startTime), `${sessionMinutes(s)} min`].filter(Boolean).join(", ")}
      right={<Badge label={look.label} tone={look.tone} icon={look.icon} />}
      onPress={onPress}
    />
  );
}

const ATTENDANCE: Record<string, string> = { present: "Present", absent: "Absent" };

/** Everything the report knows about one class. Read only: attendance is marked when the class is ended. */
export function SessionSheet({ session: s, visible, onClose }: { session: Session | null; visible: boolean; onClose: () => void }) {
  if (!s) return null;
  return (
    <Sheet visible={visible} onClose={onClose} title={s.student?.fullName || "Class"} subtitle={s.course?.title}>
      <ListGroup inset={16}>
        <InfoRow label="Date" value={sessionDateLabel(s)} sub={s.dayOfWeek ? titleCase(s.dayOfWeek) : undefined} />
        <InfoRow label="Time" value={`${formatTime12(s.startTime)} to ${formatTime12(s.endTime)}`} />
        <InfoRow label="Length" value={`${sessionMinutes(s)} min`} />
        <InfoRow label="Status" value={STATUS_LOOK[s.status]?.label ?? titleCase(s.status)} />
        <InfoRow label="Attendance" value={ATTENDANCE[s.studentAttendance] ?? "Not marked"} />
        {s.course?.level ? <InfoRow label="Level" value={titleCase(s.course.level)} /> : null}
        {s.student?.studentId ? <InfoRow label="Student ID" value={s.student.studentId} /> : null}
        {s.classId ? <InfoRow label="Class ID" value={s.classId} /> : null}
      </ListGroup>
      {s.notes ? (
        <Section title="Notes">
          <T color="muted">{s.notes}</T>
        </Section>
      ) : null}
    </Sheet>
  );
}
