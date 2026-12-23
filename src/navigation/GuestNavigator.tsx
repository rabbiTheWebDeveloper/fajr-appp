import React from "react";
import { createBottomTabNavigator, type BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { StackActions, useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GuestHeader } from "@/navigation/GuestHeader";
import { useNav } from "@/navigation/nav";
import { GUEST_TABS_HOST, type GuestRouteName } from "@/navigation/routes";
import { inTabs, tabBarOptions, tabListeners, tabOptions } from "@/navigation/shared";
import LoginScreen from "@/screens/auth/LoginScreen";
import WelcomeScreen from "@/screens/auth/WelcomeScreen";
import GuestHomeScreen from "@/screens/guest/GuestHomeScreen";
import { GuestLangProvider, useGuestLang } from "@/screens/guest/GuestLang";
import { GuestDuasScreen, GuestPrayerScreen, GuestQuranScreen } from "@/screens/guest/GuestToolScreens";
import TrialSignupScreen from "@/screens/guest/TrialSignupScreen";
import { useTheme } from "@/theme/ThemeContext";
import type { IconName } from "@/ui";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const TabHome = inTabs(GuestHomeScreen);
const TabPrayer = inTabs(GuestPrayerScreen);
const TabQuran = inTabs(GuestQuranScreen);
const TabDuas = inTabs(GuestDuasScreen);

function GuestTabs() {
  const { c, isDark } = useTheme();
  const { tr } = useGuestLang();
  const insets = useSafeAreaInsets();
  const options = (route: GuestRouteName, icon: IconName, label: string, title = label): BottomTabNavigationOptions => ({
    ...tabOptions(route, icon, label, c, isDark),
    tabBarAccessibilityLabel: title,
    header: () => <GuestHeader title={title} />,
  });
  return (
    <Tab.Navigator screenOptions={tabBarOptions(c, isDark, insets.bottom)} screenListeners={tabListeners} backBehavior="firstRoute">
      <Tab.Screen name="GuestHome" component={TabHome} options={options("GuestHome", "home", tr("হোম", "Home"), tr("ফজর একাডেমি", "Fajr Academy"))} />
      <Tab.Screen name="GuestPrayer" component={TabPrayer} options={options("GuestPrayer", "clock", tr("নামাজ", "Prayer"), tr("নামাজের সময়", "Prayer times"))} />
      <Tab.Screen name="GuestQuran" component={TabQuran} options={options("GuestQuran", "book-open", tr("কুরআন", "Qur'an"), tr("কুরআন তেলাওয়াত", "Qur'an"))} />
      <Tab.Screen name="GuestDuas" component={TabDuas} options={options("GuestDuas", "star", tr("দোয়া ও মাসলা", "Du'a & Masala"))} />
    </Tab.Navigator>
  );
}

function Welcome() {
  const navigation = useNavigation<any>();
  const nav = useNav();
  const { lang, setLang } = useGuestLang();
  return (
    <WelcomeScreen
      lang={lang}
      onLang={setLang}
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
  return <LoginScreen onBack={nav.back} onSignUp={() => navigation.dispatch(StackActions.popTo("GuestTrial", { mode: "account" }))} />;
}

function TrialHeader() {
  const { tr } = useGuestLang();
  return <GuestHeader title={tr("ফ্রি ট্রায়াল", "Free trial")} canGoBack />;
}

/**
 * What the app shows before sign-in: the welcome slider, the free Islamic tools (prayer times, Qur'an, du'as and
 * masala), the trial sign-up and the login page. Nothing here needs an account.
 */
export default function GuestNavigator() {
  const { c } = useTheme();
  return (
    <GuestLangProvider>
      <Stack.Navigator initialRouteName="GuestWelcome" screenOptions={{ contentStyle: { backgroundColor: c.bg }, animation: "slide_from_right", headerShown: false }}>
        <Stack.Screen name="GuestWelcome" component={Welcome} />
        <Stack.Screen name={GUEST_TABS_HOST} component={GuestTabs} />
        <Stack.Screen name="GuestTrial" component={TrialSignupScreen} options={{ headerShown: true, header: () => <TrialHeader /> }} />
        <Stack.Screen name="GuestLogin" component={Login} />
      </Stack.Navigator>
    </GuestLangProvider>
  );
}
