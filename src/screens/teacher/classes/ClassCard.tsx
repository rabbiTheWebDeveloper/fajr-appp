import React from "react";
import { View } from "react-native";

import { openExternal } from "@/lib/device";
import { formatDate } from "@/lib/format";
import { PulseDot } from "@/screens/student/dashboard/PulseDot";
import { useClassClock } from "@/screens/teacher/classes/LiveTimer";
import { AttendanceBadge, ClassTypeBadge } from "@/screens/teacher/classes/parts";
import { avatarUri, capitalize, classStudent, time12, type ClassAction, type ClassSession } from "@/screens/teacher/classes/types";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, Badge, Button, Card, IconButton, ProgressBar, Row, T } from "@/ui";

interface ClassCardProps {
  cls: ClassSession;
  /** True while an action on this class is in flight */
  busy: boolean;
  /** In the list of today the weekday need not be said */
  today?: boolean;
  onAction: (action: Exclude<ClassAction, "end">) => void;
  onEndRequest: () => void;
  onEditLink: () => void;
  /** Everything else about the class: ID, type, notes, start over, delete */
  onMore: () => void;
}

/** The status line and the time of a class that is running */
function LiveLine({ cls }: { cls: ClassSession }) {
  const { c } = useTheme();
  const clock = useClassClock(cls.startedAt, cls.duration ?? 45);
  const paused = cls.status === "paused";
  return (
    <View style={{ gap: 11 }}>
      <Row justify="space-between" gap={10}>
        <Row gap={8} style={{ flexShrink: 1 }}>
          {paused ? null : <PulseDot color={c.danger} size={9} />}
          <T variant="smallStrong" color={paused ? "warning" : "danger"}>
            {paused ? "Paused" : "In progress"}
          </T>
        </Row>
        <T variant="title" color={clock.over ? "danger" : "text"} style={{ fontVariant: ["tabular-nums"] }}>
          {clock.text}
        </T>
      </Row>
      <ProgressBar value={clock.percent} tone={paused ? "warning" : "danger"} />
    </View>
  );
}

/** One class: who, what and when, and what can be done with it right now */
export function ClassCard({ cls, busy, today, onAction, onEndRequest, onEditLink, onMore }: ClassCardProps) {
  const { c } = useTheme();
  const student = classStudent(cls);
  const live = cls.status === "in-progress" || cls.status === "paused";
  const minutes = cls.status === "completed" ? (cls.actualDuration ?? cls.duration ?? 45) : (cls.duration ?? 45);
  const held = cls.startedAt || cls.endedAt;
  const day = cls.status === "completed" && held ? formatDate(held, "dayMonth") : today ? "" : capitalize(cls.dayOfWeek?.slice(0, 3));
  const meetLink = cls.meetLink;
  const about = [cls.course?.title, cls.topic].filter(Boolean).join(", ");

  return (
    <Card style={{ gap: 13, borderWidth: live ? 1.5 : 0, borderColor: cls.status === "paused" ? c.warning : c.danger }}>
      {live ? <LiveLine cls={cls} /> : null}

      <Row gap={12} align="flex-start">
        <Avatar uri={avatarUri(student?.avatar)} name={student?.fullName} size={44} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <T variant="title" numberOfLines={1}>
            {student?.fullName || "Student not found"}
          </T>
          <T variant="small" color="muted" numberOfLines={2}>
            {about || "No course set"}
          </T>
          <ClassTypeBadge type={cls.classType} />
        </View>
        {live ? null : (
          <View style={{ alignItems: "flex-end", gap: 1 }}>
            <T variant="bodyStrong">{time12(cls.startTime)}</T>
            <T variant="small" color="muted">
              {[day, `${minutes} min`].filter(Boolean).join(", ")}
            </T>
          </View>
        )}
      </Row>

      <Row gap={8}>
        {cls.status === "scheduled" ? (
          <>
            <Button title="Start class" size="sm" block style={{ flex: 1 }} loading={busy} onPress={() => onAction("start")} />
            {meetLink ? <Button title="Open meeting" variant="secondary" size="sm" block style={{ flex: 1 }} onPress={() => void openExternal(meetLink)} /> : <Button title="Add link" icon="link" variant="soft" size="sm" block style={{ flex: 1 }} onPress={onEditLink} />}
          </>
        ) : live ? (
          <>
            <Button title={cls.status === "paused" ? "Resume" : "Pause"} icon={cls.status === "paused" ? "play" : "pause"} iconWeight="fill" variant="secondary" size="sm" block style={{ flex: 1 }} loading={busy} onPress={() => onAction(cls.status === "paused" ? "resume" : "pause")} />
            <Button title="End class" variant="danger" size="sm" block style={{ flex: 1 }} disabled={busy} onPress={onEndRequest} />
          </>
        ) : (
          <View style={{ flex: 1 }}>{cls.status === "completed" ? <AttendanceBadge status={cls.studentAttendance} /> : <Badge label="Cancelled" tone="neutral" />}</View>
        )}
        {live && meetLink ? <IconButton icon="video" size={40} color={c.primaryText} background={c.primarySoft} accessibilityLabel="Open the meeting" onPress={() => void openExternal(meetLink)} /> : null}
        <IconButton icon="more" size={40} background={c.surfaceAlt} accessibilityLabel={`More about the class with ${student?.fullName || "this student"}`} onPress={onMore} />
      </Row>
    </Card>
  );
}
