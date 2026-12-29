import React from "react";
import { View } from "react-native";

import { minutesToTime12 } from "@/lib/format";
import { CREATE_WINDOW_MINUTES, avatarUri, normalizeTime, time12, type Student, type TodayScheduleItem } from "@/screens/teacher/classes/types";
import { Avatar, Badge, Button, Card, Row, T } from "@/ui";

interface TodayStudentCardProps {
  item: TodayScheduleItem;
  /** Minutes since midnight in Bangladesh, refreshed by the screen */
  nowMinutes: number;
  onCreate: (student: Student) => void;
}

/** A student whose weekly schedule has a class today that has not been created yet: it can be, from 30 minutes before */
export function TodayStudentCard({ item, nowMinutes, onCreate }: TodayStudentCardProps) {
  const { student, slot } = item;
  const start = slot.startTime || student.schedule?.startTime;
  const minutes = slot.duration || student.schedule?.duration || 45;
  const normal = normalizeTime(start);
  const startMins = normal ? Number(normal.slice(0, 2)) * 60 + Number(normal.slice(3)) : null;
  // A student whose start time cannot be read is never locked (the server still checks)
  const locked = startMins !== null && startMins - nowMinutes > CREATE_WINDOW_MINUTES;
  const course = typeof student.course === "object" ? student.course?.title : student.courses?.[0]?.title;

  return (
    <Card style={{ gap: 13 }}>
      <Row gap={12} align="flex-start">
        <Avatar uri={avatarUri(student.avatar)} name={student.fullName} size={44} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <T variant="title" numberOfLines={1}>
            {student.fullName}
          </T>
          <T variant="small" color="muted" numberOfLines={2}>
            {course || student.studentId}
          </T>
        </View>
        <View style={{ alignItems: "flex-end", gap: 1 }}>
          <T variant="bodyStrong">{time12(start)}</T>
          <T variant="small" color="muted">
            {minutes} min
          </T>
        </View>
      </Row>
      {locked && startMins !== null ? <Badge label={`You can create it from ${minutesToTime12(startMins - CREATE_WINDOW_MINUTES)}`} tone="neutral" icon="clock" /> : <Button title="Create class" size="sm" block onPress={() => onCreate(student)} />}
    </Card>
  );
}
