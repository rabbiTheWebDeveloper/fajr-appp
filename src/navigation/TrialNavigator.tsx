import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppHeader } from "@/navigation/AppHeader";
import { ROUTE_TITLES, TRIAL_TABS_HOST } from "@/navigation/routes";
import { inTabs, tabBarOptions, tabListeners, tabOptions, useStackOptions } from "@/navigation/shared";
import { NotificationsProvider } from "@/notifications/NotificationsContext";
import { useReminderSync } from "@/notifications/useReminderSync";
import NotificationsScreen from "@/screens/shared/NotificationsScreen";
import AdmissionScreen from "@/screens/trial/AdmissionScreen";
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
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  // The phone's own reminders for scheduled trials (10 minutes before and at the start)
  useReminderSync(loadTrialReminderPlan);
  return (
    <Tab.Navigator screenOptions={tabBarOptions(c, insets.bottom)} screenListeners={tabListeners} backBehavior="firstRoute">
      <Tab.Screen name="TrialHome" component={TabHome} options={tabOptions("TrialHome", "home", "Home", c)} />
      <Tab.Screen name="TrialTrials" component={TabTrials} options={tabOptions("TrialTrials", "calendar-check", "My trials", c)} />
      <Tab.Screen name="TrialCourses" component={TabCourses} options={tabOptions("TrialCourses", "books", "Courses", c)} />
      <Tab.Screen name="TrialReviews" component={TabReviews} options={tabOptions("TrialReviews", "star", "Reviews", c)} />
      <Tab.Screen name="TrialProfile" component={TabProfile} options={tabOptions("TrialProfile", "user-circle", "Profile", c)} />
    </Tab.Navigator>
  );
}

/**
 * The trial portal, for people booked in for a free trial class: five tabs (home, their trials, courses, reviews,
 * profile), the admission page and the notifications page. Paying admission turns the account into a student
 * account, and the app switches to the student portal.
 */
export default function TrialNavigator() {
  const stackOptions = useStackOptions();
  return (
    <TrialProvider>
      <NotificationsProvider>
        <Stack.Navigator screenOptions={stackOptions}>
          <Stack.Screen name={TRIAL_TABS_HOST} component={TrialTabs} options={{ headerShown: false }} />
          <Stack.Screen name="TrialAdmission" component={AdmissionScreen} options={{ header: () => <AppHeader title={ROUTE_TITLES.TrialAdmission} canGoBack /> }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ header: () => <AppHeader title={ROUTE_TITLES.Notifications} canGoBack /> }} />
        </Stack.Navigator>
      </NotificationsProvider>
    </TrialProvider>
  );
}
