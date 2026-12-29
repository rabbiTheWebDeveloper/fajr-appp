import React from "react";
import { View } from "react-native";

import { openWhatsApp } from "@/lib/device";
import { capitalize, courseTitle, photoUrl, routineText, statusTone, type TeacherStudent } from "@/screens/teacher/students/shared";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, Badge, Card, Icon, IconButton, Row, T, TextLink } from "@/ui";

interface StudentCardProps {
  student: TeacherStudent;
  /** Everything about the student, and unassigning */
  onOpen: () => void;
  onEdit: () => void;
}

/** One assigned student: who they are, when their classes are, and how far this month has come */
export function StudentCard({ student, onOpen, onEdit }: StudentCardProps) {
  const { c } = useTheme();
  const routine = routineText(student.schedule);
  const status = student.status || "active";
  const stats = student.classStats;
  const phone = student.phone;

  return (
    <Card style={{ gap: 13 }} onPress={onOpen}>
      <Row gap={12}>
        <Avatar uri={photoUrl(student.avatar)} name={student.fullName || "S"} size={48} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <T variant="title" numberOfLines={1}>
            {student.fullName}
          </T>
          <T variant="small" color="muted" numberOfLines={2}>
            {courseTitle(student.course) || student.studentId || "No course yet"}
          </T>
        </View>
        {status === "active" ? null : <Badge tone={statusTone(status)} label={capitalize(status)} />}
        {phone ? <IconButton icon="whatsapp" size={42} color={c.success} weight="fill" background={c.successSoft} accessibilityLabel={`WhatsApp ${student.fullName}`} onPress={() => void openWhatsApp(phone)} /> : null}
      </Row>
      <Row gap={8} align="flex-start">
        <Icon name="calendar" size={18} color={c.textFaint} style={{ marginTop: 1 }} />
        <T variant="small" color="muted" style={{ flex: 1 }}>
          {routine || "No class days yet"}
        </T>
      </Row>
      <Row justify="space-between" gap={12}>
        <T variant="small" color="muted" style={{ flex: 1 }}>
          {stats?.total ? `${stats.done ?? 0} done this month, ${stats.remaining ?? 0} left` : "No classes this month"}
        </T>
        <TextLink title={routine ? "Edit schedule" : "Set schedule"} onPress={onEdit} style={{ paddingVertical: 4 }} />
      </Row>
    </Card>
  );
}
