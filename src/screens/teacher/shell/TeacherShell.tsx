import React from "react";
import { View } from "react-native";

import type { RouteName } from "@/navigation/routes";
import { NoticeModal } from "@/screens/teacher/shell/NoticeModal";
import { TeacherOnboardingProvider, useOnboardingReloadOnFocus } from "@/screens/teacher/shell/onboarding";
import { OnboardingGate } from "@/screens/teacher/shell/OnboardingGate";
import { SalaryLockBanner } from "@/screens/teacher/shell/SalaryLockBanner";
import { WarningTicker } from "@/screens/teacher/shell/WarningTicker";
import { useTheme } from "@/theme/ThemeContext";

export { useOnboarding } from "@/screens/teacher/shell/onboarding";

/** State shared by every teacher screen: the "Get Started" checklist and the lock that follows from it */
export function TeacherShellProvider({ children }: { children: React.ReactNode }) {
  return <TeacherOnboardingProvider>{children}</TeacherOnboardingProvider>;
}

/**
 * Wraps each teacher screen: the warning strip on top (on every teacher page, as on the website), the salary lock
 * notice under it while a salary month is locked, and the "Get Started" lock while onboarding. `route` tells which
 * website page the screen stands for.
 */
export function TeacherPage({ route, children }: { route: RouteName; children: React.ReactNode }) {
  const { c } = useTheme();
  // Steps are finished on other screens, so each screen coming into view checks the list again
  useOnboardingReloadOnFocus();

  // The home page opens with the sky, so it places the notices itself
  if (route === "TeacherDashboard") return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <WarningTicker />
      <SalaryLockBanner onSalaryPage={route === "TeacherSalary"} />
      <View style={{ flex: 1 }}>
        <OnboardingGate route={route}>{children}</OnboardingGate>
      </View>
    </View>
  );
}

/** The same two notices inside the home page */
export function ShellNotices() {
  return (
    <View style={{ gap: 10 }}>
      <WarningTicker inPage />
      <SalaryLockBanner inPage />
    </View>
  );
}

/** The pop-up for an active notice from the academy */
export function TeacherNoticeModal() {
  return <NoticeModal />;
}
