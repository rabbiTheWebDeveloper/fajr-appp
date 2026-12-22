import React from "react";
import { Text, View } from "react-native";

import { isOpenDuringOnboarding } from "@/config/teacher-onboarding";
import { formatNumber } from "@/lib/format";
import { ROUTE_PATHS } from "@/navigation/routes";
import { MoreMenu, type MoreItem } from "@/screens/shared/MoreMenu";
import { useOnboarding, useOnboardingReloadOnFocus } from "@/screens/teacher/shell/onboarding";
import { performanceScoreOf, useTeacher } from "@/screens/teacher/TeacherContext";

/** The website's colours for the performance score: green from 80, amber from 60, rose below */
function performanceTone(score: number): { ring: string; text: string; pillBg: string; pillText: string } {
  if (score >= 80) return { ring: "#34d399", text: "#0f172a", pillBg: "rgba(16,185,129,0.14)", pillText: "#059669" };
  if (score >= 60) return { ring: "#fbbf24", text: "#0f172a", pillBg: "rgba(245,158,11,0.14)", pillText: "#b45309" };
  return { ring: "#fb7185", text: "#ffffff", pillBg: "rgba(244,63,94,0.14)", pillText: "#e11d48" };
}

// The pages that have no tab of their own, in the website sidebar's order
const ITEMS: MoreItem[] = [
  { route: "TeacherMonthlyReport", label: "Monthly Report", icon: "bar-chart-2" },
  { route: "TeacherStudents", label: "My Students", icon: "users" },
  { route: "TeacherTrials", label: "Trial Classes", icon: "zap" },
  { route: "TeacherLearningMaterials", label: "Learning Materials", icon: "bookmark" },
  { route: "TeacherHelpdesk", label: "Teacher's Helpdesk", icon: "life-buoy" },
  { route: "TeacherCeoRequest", label: "CEO Direct Line", icon: "send" },
  { route: "TeacherFeedback", label: "Student Feedback", icon: "heart" },
  { route: "TeacherLeaderboard", label: "Leaderboard", icon: "award" },
  { route: "TeacherAnnouncements", label: "Announcements", icon: "bell" },
  { route: "TeacherSettings", label: "Settings", icon: "settings" },
];

export default function TeacherMoreScreen() {
  const { profile, gems, refreshProfile, refreshGems } = useTeacher();
  const { gate } = useOnboarding();
  // Coming back from Settings or My Students may have finished a step: check the locks again
  useOnboardingReloadOnFocus();

  // While "Get Started" is unfinished, the pages it does not use carry a lock (as in the website's sidebar)
  const items = ITEMS.map((item) => ({ ...item, locked: gate === "locked" && !isOpenDuringOnboarding(ROUTE_PATHS[item.route]) }));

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
      idLine={profile?.teacherId || "Teacher Portal"}
      profileExtra={pills}
      avatarRing={profile ? { percent: score, color: tone.ring, textColor: tone.text, label: `Performance score ${score} out of 100` } : undefined}
      settingsRoute="TeacherSettings"
      items={items}
      onRefresh={async () => {
        await Promise.all([refreshProfile(), refreshGems()]);
      }}
    />
  );
}
