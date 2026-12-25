import React from "react";
import { Text, View } from "react-native";

import { isOpenDuringOnboarding } from "@/config/teacher-onboarding";
import { formatNumber } from "@/lib/format";
import { ROUTE_PATHS } from "@/navigation/routes";
import { MoreMenu, type MoreSection } from "@/screens/shared/MoreMenu";
import { openUpdatesGroup } from "@/screens/teacher/dashboard/WhatsAppGroupCard";
import { useOnboarding, useOnboardingReloadOnFocus } from "@/screens/teacher/shell/onboarding";
import { performanceScoreOf, useTeacher } from "@/screens/teacher/TeacherContext";
import { Button } from "@/ui";

/** The website's colours for the performance score: green from 80, amber from 60, rose below */
function performanceTone(score: number): { ring: string; text: string; pillBg: string; pillText: string } {
  if (score >= 80) return { ring: "#34d399", text: "#0f172a", pillBg: "rgba(16,185,129,0.14)", pillText: "#059669" };
  if (score >= 60) return { ring: "#fbbf24", text: "#0f172a", pillBg: "rgba(245,158,11,0.14)", pillText: "#b45309" };
  return { ring: "#fb7185", text: "#ffffff", pillBg: "rgba(244,63,94,0.14)", pillText: "#e11d48" };
}

// The pages that have no tab of their own, grouped as in the website's sidebar
const SECTIONS: MoreSection[] = [
  {
    title: "Teaching",
    items: [
      { route: "TeacherStudents", label: "My Students", icon: "users", tone: "success" },
      { route: "TeacherTrials", label: "Trial Classes", icon: "zap", tone: "warning" },
      { route: "TeacherMonthlyReport", label: "Monthly Report", icon: "bar-chart-2", tone: "violet" },
      { route: "TeacherLearningMaterials", label: "Learning Materials", icon: "bookmark", tone: "info" },
    ],
  },
  {
    title: "Performance",
    items: [
      { route: "TeacherFeedback", label: "Student Feedback", icon: "heart", tone: "danger" },
      { route: "TeacherLeaderboard", label: "Leaderboard", icon: "award", tone: "warning" },
    ],
  },
  {
    title: "Support & Settings",
    items: [
      { route: "TeacherAnnouncements", label: "Announcements", icon: "bell", tone: "primary" },
      { route: "TeacherHelpdesk", label: "Instructor's Helpdesk", icon: "life-buoy", tone: "warning" },
      { route: "TeacherCeoRequest", label: "CEO Direct Line", icon: "send", tone: "violet" },
      { route: "TeacherSettings", label: "Settings", icon: "settings", tone: "neutral" },
    ],
  },
];

export default function TeacherMoreScreen() {
  const { profile, gems, refreshProfile, refreshGems } = useTeacher();
  const { gate } = useOnboarding();
  // Coming back from Settings or My Students may have finished a step: check the locks again
  useOnboardingReloadOnFocus();

  // While "Get Started" is unfinished, the pages it does not use carry a lock (as in the website's sidebar)
  const sections = SECTIONS.map((section) => ({
    ...section,
    items: section.items.map((item) => ({ ...item, locked: gate === "locked" && !isOpenDuringOnboarding(ROUTE_PATHS[item.route]) })),
  }));

  // The performance score (out of 100) the office's notes give; shown as a ring round the avatar and a pill, as in
  // the website's sidebar. The complaints behind it are not sent to the teacher.
  const score = performanceScoreOf(profile);
  const tone = performanceTone(score);

  const pills = (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 4 }}>
      {gems ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: "rgba(16,185,129,0.14)" }}>
          <Text style={{ fontSize: 12 }}>{gems.tierEmoji}</Text>
          <Text style={{ fontSize: 12, fontWeight: "800", color: "#059669" }}>{formatNumber(gems.totalGems)} gems</Text>
        </View>
      ) : null}
      {profile ? (
        <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: tone.pillBg }}>
          <Text style={{ fontSize: 12, fontWeight: "800", color: tone.pillText }}>{score}/100</Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <MoreMenu
      idLine={profile?.teacherId || "Instructor Portal"}
      profileExtra={pills}
      avatarRing={profile ? { percent: score, color: tone.ring, textColor: tone.text, label: `Performance score ${score} out of 100` } : undefined}
      settingsRoute="TeacherSettings"
      sections={sections}
      footer={<Button title="Join WhatsApp Group" icon="message-circle" iconRight="external-link" variant="success" block onPress={openUpdatesGroup} />}
      onRefresh={async () => {
        await Promise.all([refreshProfile(), refreshGems()]);
      }}
    />
  );
}
