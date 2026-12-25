import React from "react";

import { MoreMenu, type MoreSection } from "@/screens/shared/MoreMenu";
import { useStudent } from "@/screens/student/StudentContext";

// The pages that have no tab of their own, in the website's order
const SECTIONS: MoreSection[] = [
  {
    items: [
      { route: "StudentPayments", label: "Payments", icon: "credit-card", tone: "success" },
      { route: "StudentCertificate", label: "Certificate", icon: "award", tone: "warning" },
      { route: "StudentFeedback", label: "Feedback", icon: "file-text", tone: "violet" },
      { route: "StudentLeaderboard", label: "Leaderboard", icon: "bar-chart-2", tone: "primary" },
      { route: "StudentSettings", label: "Settings", icon: "settings", tone: "neutral" },
    ],
  },
];

export default function StudentMoreScreen() {
  const { student, refreshStudent } = useStudent();
  return <MoreMenu idLine={student?.studentId || "Student Portal"} settingsRoute="StudentSettings" sections={SECTIONS} onRefresh={refreshStudent} />;
}
