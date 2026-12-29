import React from "react";
import { View } from "react-native";

import { formatDate } from "@/lib/format";
import { AttendanceBadge } from "@/screens/teacher/classes/parts";
import { CLASS_TYPE_LABELS, avatarUri, capitalize, classStudent, time12, type ClassSession, type StudentAttendanceRow } from "@/screens/teacher/classes/types";
import { Avatar, Chip, ListItem, ProgressBar, Row, StatTile, T, TileGrid } from "@/ui";

export type AttendanceTab = "classes" | "students";

/** Green from 75%, amber from 50%, red below */
function rateTone(pct: number): "success" | "warning" | "danger" {
  return pct >= 75 ? "success" : pct >= 50 ? "warning" : "danger";
}

interface AttendanceSummaryProps {
  totalDone: number;
  totalPresent: number;
  totalAbsent: number;
  attendancePct: number;
  tab: AttendanceTab;
  onTabChange: (tab: AttendanceTab) => void;
}

/** The attendance figures of the month and the choice of what the list below goes by */
export function AttendanceSummary({ totalDone, totalPresent, totalAbsent, attendancePct, tab, onTabChange }: AttendanceSummaryProps) {
  return (
    <View style={{ gap: 14 }}>
      <TileGrid columns={4}>
        <StatTile label="Classes" value={totalDone} />
        <StatTile label="Present" value={totalPresent} />
        <StatTile label="Absent" value={totalAbsent} />
        <StatTile label="Rate" value={`${attendancePct}%`} tone={totalDone ? rateTone(attendancePct) : undefined} />
      </TileGrid>
      <Row gap={8}>
        <Chip label="By student" selected={tab === "students"} onPress={() => onTabChange("students")} />
        <Chip label="By class" selected={tab === "classes"} onPress={() => onTabChange("classes")} />
      </Row>
    </View>
  );
}

/** One completed class with the attendance that was marked */
export function AttendanceClassRow({ cls }: { cls: ClassSession }) {
  const student = classStudent(cls);
  const held = cls.startedAt || cls.endedAt || cls.createdAt;
  const type = cls.classType && cls.classType !== "regular" ? CLASS_TYPE_LABELS[cls.classType] : "";
  return (
    <ListItem
      left={<Avatar uri={avatarUri(student?.avatar)} name={student?.fullName} size={42} />}
      title={student?.fullName || "Student not found"}
      subtitle={[`${held ? formatDate(held, "dayMonth") : capitalize(cls.dayOfWeek)}, ${time12(cls.startTime)}, ${cls.actualDuration ?? cls.duration ?? 45} min`, [cls.course?.title, type].filter(Boolean).join(", ")].filter(Boolean).join("\n")}
      subtitleLines={3}
      right={<AttendanceBadge status={cls.studentAttendance} />}
    />
  );
}

/** One student's attendance over the completed classes */
export function AttendanceStudentRow({ row }: { row: StudentAttendanceRow }) {
  const pct = row.total > 0 ? Math.round((row.present / row.total) * 100) : 0;
  const name = row.student?.fullName || "Student not found";
  return (
    <View accessible accessibilityLabel={`${name}: present in ${row.present} of ${row.total} classes, ${pct}%`}>
      <Row gap={14} style={{ paddingVertical: 13, paddingHorizontal: 16 }}>
        <Avatar uri={avatarUri(row.student?.avatar)} name={row.student?.fullName} size={42} />
        <View style={{ flex: 1, minWidth: 0, gap: 7 }}>
          <T variant="bodyStrong" numberOfLines={1}>
            {name}
          </T>
          <ProgressBar value={pct} tone={rateTone(pct)} />
        </View>
        <View style={{ alignItems: "flex-end", minWidth: 62 }}>
          <T variant="bodyStrong">{pct}%</T>
          <T variant="small" color="faint">
            {row.present} of {row.total}
          </T>
          {row.notMarked > 0 ? (
            <T variant="caption" color="faint">
              {row.notMarked} not marked
            </T>
          ) : null}
        </View>
      </Row>
    </View>
  );
}
