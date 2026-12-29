import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator, type NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppHeader } from "@/navigation/AppHeader";
import { ROUTE_TITLES, TEACHER_TABS_HOST, type RouteName } from "@/navigation/routes";
import { inTabs, tabBarOptions, tabListeners, tabOptions, useStackOptions } from "@/navigation/shared";
import { NotificationsProvider } from "@/notifications/NotificationsContext";
import { useReminderSync } from "@/notifications/useReminderSync";
import NotificationsScreen from "@/screens/shared/NotificationsScreen";
import AnnouncementsScreen from "@/screens/teacher/AnnouncementsScreen";
import CeoRequestScreen from "@/screens/teacher/CeoRequestScreen";
import ClassesScreen from "@/screens/teacher/ClassesScreen";
import DashboardScreen from "@/screens/teacher/DashboardScreen";
import FeedbackScreen from "@/screens/teacher/FeedbackScreen";
import HelpdeskScreen from "@/screens/teacher/HelpdeskScreen";
import LeaderboardScreen from "@/screens/teacher/LeaderboardScreen";
import LearningMaterialsScreen from "@/screens/teacher/LearningMaterialsScreen";
import MonthlyReportScreen from "@/screens/teacher/MonthlyReportScreen";
import MoreScreen from "@/screens/teacher/MoreScreen";
import SalaryScreen from "@/screens/teacher/SalaryScreen";
import ScheduleScreen from "@/screens/teacher/ScheduleScreen";
import { loadTeacherReminderPlan } from "@/screens/teacher/schedule/reminder-slots";
import SettingsScreen from "@/screens/teacher/SettingsScreen";
import StudentsScreen from "@/screens/teacher/StudentsScreen";
import { TeacherNoticeModal, TeacherPage, TeacherShellProvider } from "@/screens/teacher/shell/TeacherShell";
import { TeacherProvider } from "@/screens/teacher/TeacherContext";
import TeachingSlotsScreen from "@/screens/teacher/TeachingSlotsScreen";
import TrialsScreen from "@/screens/teacher/TrialsScreen";
import { useTheme } from "@/theme/ThemeContext";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

/** Every teacher screen sits inside TeacherPage: the warning strip on top and the "Get Started" lock while onboarding */
function page(route: RouteName, Component: React.ComponentType): React.ComponentType {
  function Page() {
    return (
      <TeacherPage route={route}>
        <Component />
      </TeacherPage>
    );
  }
  Page.displayName = `TeacherPage(${route})`;
  return Page;
}

const TabDashboard = inTabs(page("TeacherDashboard", DashboardScreen));
const TabClasses = inTabs(page("TeacherClasses", ClassesScreen));
const TabSchedule = inTabs(page("TeacherSchedule", ScheduleScreen));
const TabSalary = inTabs(page("TeacherSalary", SalaryScreen));
const TabMore = inTabs(MoreScreen);

const Slots = page("TeacherSlots", TeachingSlotsScreen);
const MonthlyReport = page("TeacherMonthlyReport", MonthlyReportScreen);
const Students = page("TeacherStudents", StudentsScreen);
const Trials = page("TeacherTrials", TrialsScreen);
const LearningMaterials = page("TeacherLearningMaterials", LearningMaterialsScreen);
const Helpdesk = page("TeacherHelpdesk", HelpdeskScreen);
const CeoRequest = page("TeacherCeoRequest", CeoRequestScreen);
const Feedback = page("TeacherFeedback", FeedbackScreen);
const Leaderboard = page("TeacherLeaderboard", LeaderboardScreen);
const Announcements = page("TeacherAnnouncements", AnnouncementsScreen);
const Settings = page("TeacherSettings", SettingsScreen);

function TeacherTabs() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  useReminderSync(loadTeacherReminderPlan);
  return (
    <Tab.Navigator screenOptions={tabBarOptions(c, insets.bottom)} screenListeners={tabListeners} backBehavior="firstRoute">
      <Tab.Screen name="TeacherDashboard" component={TabDashboard} options={tabOptions("TeacherDashboard", "home", "Home", c)} />
      <Tab.Screen name="TeacherClasses" component={TabClasses} options={tabOptions("TeacherClasses", "video", "Classes", c)} />
      <Tab.Screen name="TeacherSchedule" component={TabSchedule} options={tabOptions("TeacherSchedule", "calendar", "Schedule", c)} />
      <Tab.Screen name="TeacherSalary" component={TabSalary} options={tabOptions("TeacherSalary", "wallet", "Salary", c)} />
      <Tab.Screen name="TeacherMore" component={TabMore} options={tabOptions("TeacherMore", "squares-four", "More", c)} />
    </Tab.Navigator>
  );
}

const pushed = (route: RouteName): NativeStackNavigationOptions => ({ header: ({ options }) => <AppHeader title={ROUTE_TITLES[route]} canGoBack right={options.headerRight?.({ canGoBack: true })} /> });

/** The teacher portal: five tabs, plus the pages reached from More, the home page and notifications */
export default function TeacherNavigator() {
  const stackOptions = useStackOptions();
  return (
    <TeacherProvider>
      <TeacherShellProvider>
        <NotificationsProvider>
          <Stack.Navigator screenOptions={stackOptions}>
            <Stack.Screen name={TEACHER_TABS_HOST} component={TeacherTabs} options={{ headerShown: false }} />
            <Stack.Screen name="TeacherSlots" component={Slots} options={pushed("TeacherSlots")} />
            <Stack.Screen name="TeacherMonthlyReport" component={MonthlyReport} options={pushed("TeacherMonthlyReport")} />
            <Stack.Screen name="TeacherStudents" component={Students} options={pushed("TeacherStudents")} />
            <Stack.Screen name="TeacherTrials" component={Trials} options={pushed("TeacherTrials")} />
            <Stack.Screen name="TeacherLearningMaterials" component={LearningMaterials} options={pushed("TeacherLearningMaterials")} />
            <Stack.Screen name="TeacherHelpdesk" component={Helpdesk} options={pushed("TeacherHelpdesk")} />
            <Stack.Screen name="TeacherCeoRequest" component={CeoRequest} options={pushed("TeacherCeoRequest")} />
            <Stack.Screen name="TeacherFeedback" component={Feedback} options={pushed("TeacherFeedback")} />
            <Stack.Screen name="TeacherLeaderboard" component={Leaderboard} options={pushed("TeacherLeaderboard")} />
            <Stack.Screen name="TeacherAnnouncements" component={Announcements} options={pushed("TeacherAnnouncements")} />
            <Stack.Screen name="TeacherSettings" component={Settings} options={pushed("TeacherSettings")} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} options={pushed("Notifications")} />
          </Stack.Navigator>
          <TeacherNoticeModal />
        </NotificationsProvider>
      </TeacherShellProvider>
    </TeacherProvider>
  );
}
