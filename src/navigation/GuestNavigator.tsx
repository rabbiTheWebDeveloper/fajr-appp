import React from "react";
import { createBottomTabNavigator, type BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { StackActions, useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GuestHeader } from "@/navigation/GuestHeader";
import { useNav, useRouteParams } from "@/navigation/nav";
import { GUEST_TABS_HOST, type GuestRouteName } from "@/navigation/routes";
import { inTabs, tabBarOptions, tabListeners, tabOptions, useStackOptions } from "@/navigation/shared";
import LoginScreen from "@/screens/auth/LoginScreen";
import PasswordResetScreen from "@/screens/auth/PasswordResetScreen";
import WelcomeScreen from "@/screens/auth/WelcomeScreen";
import GuestHomeScreen from "@/screens/guest/GuestHomeScreen";
import { GuestLangProvider, useGuestLang } from "@/screens/guest/GuestLang";
import { GuestDuasScreen, GuestPrayerScreen, GuestQuranScreen } from "@/screens/guest/GuestToolScreens";
import TeachersScreen from "@/screens/guest/TeachersScreen";
import TrialSignupScreen from "@/screens/guest/TrialSignupScreen";
import VerifyScreen from "@/screens/guest/VerifyScreen";
import { useTheme } from "@/theme/ThemeContext";
import type { IconName } from "@/ui";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const TabHome = inTabs(GuestHomeScreen);
const TabPrayer = inTabs(GuestPrayerScreen);
const TabQuran = inTabs(GuestQuranScreen);
const TabDuas = inTabs(GuestDuasScreen);

function GuestTabs() {
  const { c } = useTheme();
  const { tr } = useGuestLang();
  const insets = useSafeAreaInsets();
  const options = (route: GuestRouteName, icon: IconName, label: string, title = label): BottomTabNavigationOptions => ({
    ...tabOptions(route, icon, label, c),
    tabBarAccessibilityLabel: title,
    header: () => <GuestHeader title={title} />,
  });
  return (
    <Tab.Navigator screenOptions={tabBarOptions(c, insets.bottom)} screenListeners={tabListeners} backBehavior="firstRoute">
      <Tab.Screen name="GuestHome" component={TabHome} options={options("GuestHome", "home", tr("হোম", "Home"), tr("ফজর একাডেমি", "Fajr Academy"))} />
      <Tab.Screen name="GuestPrayer" component={TabPrayer} options={options("GuestPrayer", "mosque", tr("নামাজ", "Prayer"), tr("নামাজের সময়", "Prayer times"))} />
      <Tab.Screen name="GuestQuran" component={TabQuran} options={options("GuestQuran", "book-open", tr("কুরআন", "Qur'an"), tr("কুরআন", "Qur'an"))} />
      <Tab.Screen name="GuestDuas" component={TabDuas} options={options("GuestDuas", "hands-praying", tr("দোয়া ও মাসলা", "Du'a and masala"))} />
    </Tab.Navigator>
  );
}

function Welcome() {
  const navigation = useNavigation<any>();
  const nav = useNav();
  const { lang } = useGuestLang();
  return (
    <WelcomeScreen
      lang={lang}
      onLogin={() => nav.go("GuestLogin")}
      onTrial={() => nav.go("GuestTrial", { mode: "book" })}
      // Not nav.go: the tabs open on top of this page, so Back returns to it
      onExplore={() => navigation.navigate(GUEST_TABS_HOST)}
    />
  );
}

function Login() {
  const navigation = useNavigation();
  const nav = useNav();
  const { email, passwordChanged } = useRouteParams<{ email: string; passwordChanged: boolean }>();
  return (
    <LoginScreen
      onBack={nav.back}
      onSignUp={() => navigation.dispatch(StackActions.popTo("GuestTrial", { mode: "book" }))}
      onForgot={(typed) => nav.go("GuestReset", { email: typed })}
      onVerify={() => nav.go("GuestVerify")}
      newPasswordFor={passwordChanged ? (email ?? "") : undefined}
    />
  );
}

function PageHeader({ bn, en }: { bn: string; en: string }) {
  const { tr } = useGuestLang();
  return <GuestHeader title={tr(bn, en)} canGoBack />;
}

const page = (bn: string, en: string) => ({ headerShown: true, header: () => <PageHeader bn={bn} en={en} /> });

/**
 * What the app shows before sign-in: the welcome slider, the free Islamic tools (prayer times, Qur'an, du'as and
 * masala), the teachers, the ID check, the trial sign-up and the login page. Nothing here needs an account.
 */
export default function GuestNavigator() {
  const stackOptions = useStackOptions();
  return (
    <GuestLangProvider>
      <Stack.Navigator initialRouteName="GuestWelcome" screenOptions={{ ...stackOptions, headerShown: false }}>
        <Stack.Screen name="GuestWelcome" component={Welcome} />
        <Stack.Screen name={GUEST_TABS_HOST} component={GuestTabs} />
        <Stack.Screen name="GuestTrial" component={TrialSignupScreen} />
        <Stack.Screen name="GuestLogin" component={Login} />
        <Stack.Screen name="GuestReset" component={PasswordResetScreen} />
        <Stack.Screen name="GuestVerify" component={VerifyScreen} options={page("আইডি যাচাই", "Check an ID")} />
        <Stack.Screen name="GuestTeachers" component={TeachersScreen} options={page("আমাদের শিক্ষক", "Our teachers")} />
      </Stack.Navigator>
    </GuestLangProvider>
  );
}
