import React from "react";
import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";

import { isOpenDuringOnboarding } from "@/config/teacher-onboarding";
import { useNav } from "@/navigation/nav";
import { ROUTE_PATHS, TEACHER_TABS_HOST, tabsHostFor, type RouteName } from "@/navigation/routes";
import { useOnboarding } from "@/screens/teacher/shell/onboarding";
import { EmptyState, Screen, Skeleton } from "@/ui";

/**
 * Wraps every teacher screen. While the Get Started steps are unfinished, only the screens those steps are
 * done on (dashboard, Settings, My Students) render; the rest show a lock notice instead. This is a
 * screen-level lock: the screens' own data endpoints are not blocked.
 */
export function OnboardingGate({ route, children }: { route: RouteName; children: React.ReactNode }) {
  const { gate, state } = useOnboarding();
  const nav = useNav();
  const navigation = useNavigation<{ popTo?: (name: string, params?: object) => void }>();

  if (gate === "open" || isOpenDuringOnboarding(ROUTE_PATHS[route])) return <>{children}</>;

  if (gate === "checking") {
    return (
      <Screen>
        <View accessibilityLabel="Loading page" style={{ gap: 16 }}>
          <Skeleton width={220} height={30} />
          <Skeleton height={160} rounded={16} />
        </View>
      </Screen>
    );
  }

  const stepsLeft = state ? state.steps.filter((step) => step.blocksDashboard && !step.done).length : 0;

  const goToGetStarted = () => {
    // A page opened on top of the tabs steps back down to them instead of stacking a second dashboard
    if (!tabsHostFor(route) && typeof navigation.popTo === "function") {
      navigation.popTo(TEACHER_TABS_HOST, { screen: "TeacherDashboard" });
      return;
    }
    nav.go("TeacherDashboard");
  };

  return (
    <Screen contentStyle={{ flexGrow: 1, justifyContent: "center" }}>
      <EmptyState
        icon="lock"
        title="This page is locked"
        message={`Finish the Get started steps on your home page to open every page${stepsLeft > 0 ? `. ${stepsLeft} ${stepsLeft === 1 ? "step" : "steps"} left` : ""}.`}
        actionLabel="Go to Get started"
        onAction={goToGetStarted}
      />
    </Screen>
  );
}
