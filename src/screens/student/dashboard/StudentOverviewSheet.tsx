import React from "react";
import { View } from "react-native";

import { copyText } from "@/lib/device";
import { formatMoney } from "@/lib/format";
import type { DashboardStats } from "@/lib/student-dashboard-shared";
import { useNav } from "@/navigation/nav";
import type { RouteName } from "@/navigation/routes";
import type { StudentProfile } from "@/screens/student/StudentContext";
import { Avatar, Button, InfoRow, ListGroup, Row, Section, Sheet, StatTile, T, TextLink, TileGrid } from "@/ui";

interface StudentOverviewSheetProps {
  visible: boolean;
  onClose: () => void;
  student: StudentProfile | null;
  stats: DashboardStats | null;
}

/** The student at a glance: ID, status, attendance, contact details, teacher and fee (the website's "Student Full Overview") */
export default function StudentOverviewSheet({ visible, onClose, student, stats }: StudentOverviewSheetProps) {
  const nav = useNav();

  const open = (route: RouteName) => {
    onClose();
    nav.go(route);
  };

  const weekDays = stats?.week ?? [];
  const weeklyClasses = stats?.weeklyClasses ?? weekDays.reduce((sum, d) => sum + d.planned, 0);
  const attendancePct = stats?.monthlyAttendance?.percentage;
  const parents = [student?.fatherName, student?.motherName].filter(Boolean).join(" and ");
  const ageGender = [student?.age ? `${student.age} years` : null, student?.gender ? student.gender.charAt(0).toUpperCase() + student.gender.slice(1) : null].filter(Boolean).join(", ");

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      full
      footer={
        <Row gap={10}>
          <Button title="My classes" variant="secondary" style={{ flex: 1 }} block onPress={() => open("StudentClasses")} />
          <Button title="Schedule" variant="secondary" style={{ flex: 1 }} block onPress={() => open("StudentSchedule")} />
        </Row>
      }
    >
      <View style={{ alignItems: "center", gap: 3, paddingTop: 8 }}>
        <Avatar uri={student?.avatar} name={student?.fullName} size={84} />
        <T variant="h2" center style={{ marginTop: 6 }}>
          {student?.fullName || "Student"}
        </T>
        {student?.studentId ? <TextLink title={`${student.studentId}, copy`} onPress={() => void copyText(student.studentId, "Student ID copied")} /> : null}
      </View>

      <TileGrid columns={3}>
        <StatTile label="Attendance" value={attendancePct !== null && attendancePct !== undefined ? `${attendancePct}%` : "New"} />
        <StatTile label="A week" value={`${weeklyClasses} class${weeklyClasses === 1 ? "" : "es"}`} />
        <StatTile label="In a row" value={`${stats?.streakCount ?? 0} days`} />
      </TileGrid>

      <Section title="Student" link="Edit" onLink={() => open("StudentSettings")}>
        <ListGroup inset={16}>
          <InfoRow label="Status" value={titleOf(student?.status) || "Active"} />
          <InfoRow label="Course" value={student?.course || "Being arranged"} />
          <InfoRow label="Teacher" value={student?.teacherName || "Being arranged"} />
          {student?.email ? <InfoRow label="Email" value={student.email} /> : null}
          {student?.phone ? <InfoRow label="Phone" value={student.phone} /> : null}
          {student?.whatsappNumber ? <InfoRow label="WhatsApp" value={student.whatsappNumber} /> : null}
          {parents ? <InfoRow label="Parents" value={parents} /> : null}
          {ageGender ? <InfoRow label="Age" value={ageGender} /> : null}
        </ListGroup>
      </Section>

      {student?.monthlyFee || student?.admissionFee ? (
        <Section title="Fees" link="Payments" onLink={() => open("StudentPayments")}>
          <ListGroup inset={16}>
            {student.monthlyFee ? <InfoRow label="Monthly fee" value={formatMoney(student.monthlyFee)} /> : null}
            {student.admissionFee ? <InfoRow label="Admission fee" value={formatMoney(student.admissionFee)} /> : null}
          </ListGroup>
        </Section>
      ) : null}
    </Sheet>
  );
}

function titleOf(value?: string | null): string {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1);
}
