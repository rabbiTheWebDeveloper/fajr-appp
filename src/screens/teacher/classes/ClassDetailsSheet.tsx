import React from "react";

import { copyText, openExternal } from "@/lib/device";
import { GEM_VALUES } from "@/lib/gem-rules";
import { useLast } from "@/screens/teacher/classes/parts";
import { CLASS_TYPE_LABELS, STATUS_LABELS, capitalize, classStudent, formatDT, time12, type ClassSession } from "@/screens/teacher/classes/types";
import { InfoRow, ListGroup, ListItem, Section, Sheet, T } from "@/ui";

interface ClassDetailsSheetProps {
  /** The class to show; null closes the sheet */
  cls: ClassSession | null;
  onClose: () => void;
  onChangeType: (cls: ClassSession) => void;
  onEditLink: (cls: ClassSession) => void;
  onReset: (cls: ClassSession) => void;
  onDelete: (cls: ClassSession) => void;
}

/** Everything about one class that its card leaves out, and the things done with it only now and then */
export function ClassDetailsSheet({ cls, onClose, onChangeType, onEditLink, onReset, onDelete }: ClassDetailsSheetProps) {
  const shown = useLast(cls);
  if (!shown) return null;
  const student = classStudent(shown);
  const live = shown.status === "in-progress" || shown.status === "paused";
  const waiting = shown.status === "scheduled";
  const pick = (action: (cls: ClassSession) => void) => () => {
    onClose();
    action(shown);
  };

  return (
    <Sheet visible={cls !== null} onClose={onClose} title={student?.fullName || "Class"} subtitle={[shown.course?.title, shown.topic].filter(Boolean).join(", ") || undefined}>
      <ListGroup inset={16}>
        <InfoRow label="Status" value={STATUS_LABELS[shown.status] ?? shown.status} />
        <InfoRow label="Time" value={`${capitalize(shown.dayOfWeek)}, ${time12(shown.startTime)} to ${time12(shown.endTime)}`} />
        {shown.course?.level ? <InfoRow label="Level" value={capitalize(shown.course.level)} /> : null}
        {student?.studentId ? <InfoRow label="Student ID" value={student.studentId} /> : null}
        <InfoRow label="Created" value={formatDT(shown.createdAt)} />
        {shown.updatedAt && shown.updatedAt !== shown.createdAt ? <InfoRow label="Changed" value={formatDT(shown.updatedAt)} /> : null}
      </ListGroup>

      {shown.notes ? (
        <Section title="Notes">
          <T color="muted">{shown.notes}</T>
        </Section>
      ) : null}

      <ListGroup>
        {shown.classId ? <ListItem icon="copy" title="Copy class ID" subtitle={shown.classId} chevron={false} onPress={() => void copyText(shown.classId, "Class ID copied")} /> : null}
        {/* The type can be changed until the class starts */}
        {waiting ? <ListItem icon="layers" title="Class type" subtitle={CLASS_TYPE_LABELS[shown.classType || "regular"]} onPress={pick(onChangeType)} /> : <ListItem icon="layers" title="Class type" subtitle={CLASS_TYPE_LABELS[shown.classType || "regular"]} />}
        {shown.meetLink ? <ListItem icon="video" title="Open the meeting" subtitle={shown.meetLink} subtitleLines={1} onPress={() => void openExternal(shown.meetLink)} /> : null}
        {shown.meetLink ? <ListItem icon="copy" title="Copy the meeting link" chevron={false} onPress={() => void copyText(shown.meetLink ?? "", "Meeting link copied")} /> : null}
        {waiting || shown.status === "in-progress" ? <ListItem icon="link" title={shown.meetLink ? "Change the meeting link" : "Add a meeting link"} onPress={pick(onEditLink)} /> : null}
      </ListGroup>

      {live || waiting ? (
        <ListGroup>
          {live ? <ListItem icon="rotate-ccw" iconTone="warning" title="Stop and schedule again" subtitle={`The class goes back to Scheduled. Costs ${Math.abs(GEM_VALUES.class_reset)} gems.`} chevron={false} onPress={pick(onReset)} /> : null}
          <ListItem icon="trash-2" iconTone="danger" title="Delete class" chevron={false} onPress={pick(onDelete)} />
        </ListGroup>
      ) : null}
    </Sheet>
  );
}
