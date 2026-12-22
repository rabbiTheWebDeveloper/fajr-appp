import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppHeader } from "@/navigation/AppHeader";
import { ROUTE_TITLES, TRIAL_TABS_HOST } from "@/navigation/routes";
import { inTabs, tabBarOptions, tabListeners, tabOptions } from "@/navigation/shared";
import { NotificationsProvider } from "@/notifications/NotificationsContext";
import { useReminderSync } from "@/notifications/useReminderSync";
import NotificationsScreen from "@/screens/shared/NotificationsScreen";
import CoursesScreen from "@/screens/trial/CoursesScreen";
import HomeScreen from "@/screens/trial/HomeScreen";
import ProfileScreen from "@/screens/trial/ProfileScreen";
import ReviewsScreen from "@/screens/trial/ReviewsScreen";
import { loadTrialReminderPlan } from "@/screens/trial/shared";
import { TrialProvider } from "@/screens/trial/TrialContext";
import TrialsScreen from "@/screens/trial/TrialsScreen";
import { useTheme } from "@/theme/ThemeContext";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const TabHome = inTabs(HomeScreen);
const TabTrials = inTabs(TrialsScreen);
const TabCourses = inTabs(CoursesScreen);
const TabReviews = inTabs(ReviewsScreen);
const TabProfile = inTabs(ProfileScreen);

function TrialTabs() {
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  // The phone's own reminders for scheduled trials (10 minutes before and at the start)
  useReminderSync(loadTrialReminderPlan);
  return (
    <Tab.Navigator screenOptions={tabBarOptions(c, isDark, insets.bottom)} screenListeners={tabListeners} backBehavior="firstRoute">
      <Tab.Screen name="TrialHome" component={TabHome} options={tabOptions("TrialHome", "home", "Home", c, isDark)} />
      <Tab.Screen name="TrialTrials" component={TabTrials} options={tabOptions("TrialTrials", "calendar", "My Trials", c, isDark)} />
      <Tab.Screen name="TrialCourses" component={TabCourses} options={tabOptions("TrialCourses", "book-open", "Courses", c, isDark)} />
      <Tab.Screen name="TrialReviews" component={TabReviews} options={tabOptions("TrialReviews", "message-square", "Reviews", c, isDark)} />
      <Tab.Screen name="TrialProfile" component={TabProfile} options={tabOptions("TrialProfile", "user", "Profile", c, isDark)} />
    </Tab.Navigator>
  );
}

/**
 * The trial portal, for people booked in for a free trial class: five tabs (home, their trials, courses, reviews,
 * profile) and the notifications page. Paying admission from the home tab turns the account into a student
 * account, and the app switches to the student portal.
 */
export default function TrialNavigator() {
  const { c } = useTheme();
  return (
    <TrialProvider>
      <NotificationsProvider>
        <Stack.Navigator screenOptions={{ contentStyle: { backgroundColor: c.bg }, animation: "slide_from_right" }}>
          <Stack.Screen name={TRIAL_TABS_HOST} component={TrialTabs} options={{ headerShown: false }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ header: () => <AppHeader title={ROUTE_TITLES.Notifications} canGoBack hideBell /> }} />
        </Stack.Navigator>
      </NotificationsProvider>
    </TrialProvider>
  );
}
