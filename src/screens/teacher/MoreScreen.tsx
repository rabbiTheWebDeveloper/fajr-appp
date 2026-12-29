import React from "react";

import { isOpenDuringOnboarding } from "@/config/teacher-onboarding";
import { formatNumber } from "@/lib/format";
import { ROUTE_PATHS } from "@/navigation/routes";
import type { HelpDesk } from "@/screens/shared/HelpSheet";
import { MoreMenu, type MoreSection } from "@/screens/shared/MoreMenu";
import { openUpdatesGroup } from "@/screens/teacher/dashboard/updates-group";
import { useOnboarding, useOnboardingReloadOnFocus } from "@/screens/teacher/shell/onboarding";
import { performanceScoreOf, useTeacher } from "@/screens/teacher/TeacherContext";
import { ListItem } from "@/ui";

// The pages that have no tab of their own, grouped as in the website's sidebar
const SECTIONS: MoreSection[] = [
  {
    title: "Teaching",
    items: [
      { route: "TeacherStudents", label: "My students", icon: "student" },
      { route: "TeacherTrials", label: "Trial classes", icon: "sun-horizon" },
      { route: "TeacherMonthlyReport", label: "Monthly report", icon: "bar-chart-2" },
      { route: "TeacherLearningMaterials", label: "Learning materials", icon: "folder" },
    ],
  },
  {
    title: "Performance",
    items: [
      { route: "TeacherFeedback", label: "Student feedback", icon: "star" },
      { route: "TeacherLeaderboard", label: "Leaderboard", icon: "trophy" },
    ],
  },
  {
    title: "Support",
    items: [
      { route: "TeacherAnnouncements", label: "Announcements", icon: "megaphone" },
      { route: "TeacherHelpdesk", label: "Helpdesk", icon: "life-buoy" },
      { route: "TeacherCeoRequest", label: "CEO direct line", icon: "phone-call" },
    ],
  },
];

const DESKS: HelpDesk[] = [{ title: "App support", text: "Login, classes and the app itself", whatsapp: "8801641028312", phone: "01857381244" }];

export default function TeacherMoreScreen() {
  const { profile, gems, refreshProfile, refreshGems } = useTeacher();
  const { gate } = useOnboarding();
  // Coming back from Settings or My students may have finished a step: check the locks again
  useOnboardingReloadOnFocus();

  // While "Get Started" is unfinished, the pages it does not use carry a lock (as in the website's sidebar)
  const sections = SECTIONS.map((section) => ({
    ...section,
    items: section.items.map((item) => ({ ...item, locked: gate === "locked" && !isOpenDuringOnboarding(ROUTE_PATHS[item.route]) })),
  }));

  // The performance score (out of 100) comes from the office's notes. The complaints behind it are not sent to the teacher.
  const about = [profile?.teacherId || "Teacher", profile ? `score ${performanceScoreOf(profile)} of 100` : "", gems ? `${formatNumber(gems.totalGems)} gems` : ""].filter(Boolean).join(", ");

  return (
    <MoreMenu
      about={about}
      settingsRoute="TeacherSettings"
      sections={sections}
      help={{ desks: DESKS, message: "Hello Fajr Academy Support, I need assistance with the Fajr Academy app." }}
      appRows={<ListItem icon="users" title="Teachers' WhatsApp group" subtitle="Updates from the academy" onPress={openUpdatesGroup} />}
      onRefresh={async () => {
        await Promise.all([refreshProfile(), refreshGems()]);
      }}
    />
  );
}
