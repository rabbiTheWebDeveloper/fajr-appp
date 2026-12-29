import React from "react";
import { View } from "react-native";

import { avatarUri, capitalize, studentStatusTone, type Student } from "@/screens/teacher/classes/types";
import { Avatar, Badge, Row, T } from "@/ui";

/** One assigned student: who, their courses, and how to reach them */
export function StudentRow({ student }: { student: Student }) {
  const phone = student.phone || student.studentNumber;
  const status = student.studentStatus || "active";
  const courses = (student.courses ?? []).map((course) => course.title).filter(Boolean).join(", ");

  return (
    <Row gap={14} align="flex-start" style={{ paddingVertical: 14, paddingHorizontal: 16 }}>
      <Avatar uri={avatarUri(student.avatar)} name={student.fullName} size={44} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <Row gap={8} justify="space-between">
          <T variant="bodyStrong" numberOfLines={2} style={{ flex: 1 }}>
            {student.fullName}
          </T>
          {status === "active" ? null : <Badge label={capitalize(status)} tone={studentStatusTone(status)} />}
        </Row>
        <T variant="small" color="muted">
          {courses || "No course yet"}
        </T>
        <T variant="small" color="faint" selectable>
          {[student.studentId, student.gender ? capitalize(student.gender) : ""].filter(Boolean).join(", ") || "No ID"}
        </T>
        {phone || student.email ? (
          <T variant="small" color="faint" selectable>
            {[phone, student.email].filter(Boolean).join(", ")}
          </T>
        ) : null}
      </View>
    </Row>
  );
}
