import React from "react";

import type { HelpDesk } from "@/screens/shared/HelpSheet";
import { MoreMenu, type MoreSection } from "@/screens/shared/MoreMenu";
import { useStudent } from "@/screens/student/StudentContext";

const SECTIONS: MoreSection[] = [
  {
    items: [
      { route: "StudentPayments", label: "Payments", icon: "wallet" },
      { route: "StudentSettings", params: { tab: "idcard" }, label: "ID card", icon: "id-card" },
      { route: "StudentCertificate", label: "Certificate", icon: "certificate" },
    ],
  },
  {
    title: "Learning",
    items: [
      { route: "StudentLeaderboard", label: "Leaderboard", icon: "trophy" },
      { route: "StudentFeedback", label: "Rate your teacher", icon: "message-square" },
    ],
  },
];

// The same three desks as the website's student portal
const DESKS: HelpDesk[] = [
  { title: "General questions", text: "Quick help with anything", whatsapp: "8801410764581" },
  { title: "Classes and teacher", text: "Schedule, teacher and course", whatsapp: "8801347527536" },
  { title: "Payments and login", text: "Fees and technical help", whatsapp: "8801857381244" },
];

export default function StudentMoreScreen() {
  const { student, refreshStudent } = useStudent();
  const who = student?.fullName ? ` I am ${student.fullName}${student.studentId ? ` (ID: ${student.studentId})` : ""}.` : "";
  return (
    <MoreMenu
      about={student?.studentId || "Student"}
      settingsRoute="StudentSettings"
      sections={SECTIONS}
      help={{ desks: DESKS, message: `Assalamu Alaikum Fajr Academy Support!${who} I need assistance with my student portal.` }}
      onRefresh={refreshStudent}
    />
  );
}
