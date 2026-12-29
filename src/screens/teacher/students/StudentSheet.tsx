import React from "react";

import { copyText } from "@/lib/device";
import { formatDate } from "@/lib/format";
import { capitalize, courseTitle, routineText, useLast, type TeacherStudent } from "@/screens/teacher/students/shared";
import { InfoRow, ListGroup, ListItem, Sheet } from "@/ui";

interface StudentSheetProps {
  /** The student to show; null closes the sheet */
  student: TeacherStudent | null;
  onClose: () => void;
  onEdit: (student: TeacherStudent) => void;
  onUnassign: (student: TeacherStudent) => void;
}

/** What the card leaves out: ID, number, start, this month's classes, and giving the student back */
export function StudentSheet({ student, onClose, onEdit, onUnassign }: StudentSheetProps) {
  const shown = useLast(student);
  if (!shown) return null;
  const { schedule, classStats, phone, studentId } = shown;
  const routine = routineText(schedule);
  const perWeek = schedule?.weekly_days_list?.length ?? 0;
  const then = (action: (student: TeacherStudent) => void) => () => {
    onClose();
    action(shown);
  };

  return (
    <Sheet visible={student !== null} onClose={onClose} title={shown.fullName || "Student"} subtitle={courseTitle(shown.course) || undefined}>
      <ListGroup inset={16}>
        <InfoRow label="Status" value={capitalize(shown.status || "active")} />
        {shown.gender ? <InfoRow label="Gender" value={capitalize(shown.gender)} /> : null}
        {shown.classStartingDate ? <InfoRow label="Started" value={formatDate(shown.classStartingDate, "short")} /> : null}
        <InfoRow label="Class days" value={routine || "Not set"} />
        {perWeek && schedule?.duration ? <InfoRow label="Each week" value={`${perWeek} ${perWeek === 1 ? "class" : "classes"} of ${schedule.duration} min`} /> : null}
        {schedule?.type ? <InfoRow label="Type" value={capitalize(schedule.type)} /> : null}
        <InfoRow label="This month" value={`${classStats?.total ?? 0} classes, ${classStats?.done ?? 0} done, ${classStats?.remaining ?? 0} left`} />
      </ListGroup>
      <ListGroup>
        <ListItem icon="calendar" title={routine ? "Edit schedule" : "Set schedule"} onPress={then(onEdit)} />
        {phone ? <ListItem icon="phone" title="Copy phone number" subtitle={phone} chevron={false} onPress={() => void copyText(phone, "Phone number copied")} /> : null}
        {studentId ? <ListItem icon="copy" title="Copy student ID" subtitle={studentId} chevron={false} onPress={() => void copyText(studentId, "Student ID copied")} /> : null}
      </ListGroup>
      <ListGroup>
        <ListItem icon="user-minus" iconTone="danger" title="Unassign student" subtitle="They leave your list. The office can see it." chevron={false} onPress={then(onUnassign)} />
      </ListGroup>
    </Sheet>
  );
}
