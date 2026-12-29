import React, { useMemo } from "react";
import { ActivityIndicator, Image, View } from "react-native";
import Constants from "expo-constants";
import { StatusBar } from "expo-status-bar";
import { DarkTheme, DefaultTheme, NavigationContainer, type Theme } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/auth/AuthContext";
import GuestNavigator from "@/navigation/GuestNavigator";
import StudentNavigator from "@/navigation/StudentNavigator";
import TeacherNavigator from "@/navigation/TeacherNavigator";
import TrialNavigator from "@/navigation/TrialNavigator";
import ChangeDefaultPasswordScreen from "@/screens/auth/ChangeDefaultPasswordScreen";
import { SkyGround } from "@/sky/SkyGround";
import { useTheme } from "@/theme/ThemeContext";
import { FadeIn, T } from "@/ui";

const NAVY = "#0B1A45";

/** Dawn, while the saved session is read: it takes over from the phone's own launch picture */
function Splash() {
  const insets = useSafeAreaInsets();
  const version = Constants.expoConfig?.version ?? "2.0.0";
  return (
    <SkyGround sky="fajr" style={{ flex: 1, alignItems: "center", justifyContent: "space-between", paddingTop: insets.top + 48, paddingBottom: Math.max(insets.bottom, 24), paddingHorizontal: 28 }}>
      <StatusBar style="light" />
      <View />
      <View style={{ alignItems: "center", gap: 22 }}>
        <Image source={require("../../assets/logo-white.png")} resizeMode="contain" accessibilityLabel="Fajr Academy" style={{ width: 190, height: 88 }} />
        <T variant="title" color="onDark" center style={{ lineHeight: 28 }}>
          ফজর একাডেমি অ্যাপে শেখার যাত্রায়{"\n"}আপনাকে স্বাগতম!
        </T>
      </View>
      <View style={{ alignItems: "center", gap: 14 }}>
        <ActivityIndicator size="large" color={NAVY} />
        <T variant="small" color={NAVY}>
          Version {version}
        </T>
      </View>
    </SkyGround>
  );
}

/** A whole part of the app (before sign-in, a portal) fading in instead of a hard cut */
function Part({ children }: { children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <FadeIn style={{ flex: 1 }}>{children}</FadeIn>
    </View>
  );
}

/** Decides what the app shows: the splash while the saved session is read, the pages open to everyone, or the right portal */
export default function RootNavigator() {
  const { status, user, mustChangePassword } = useAuth();
  const { c, isDark } = useTheme();

  const navTheme = useMemo<Theme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, primary: c.primary, background: c.bg, card: c.surface, text: c.text, border: c.border, notification: c.danger } };
  }, [c, isDark]);

  if (status === "loading") return <Splash />;
  if (status === "signedOut" || !user) {
    return (
      <Part key="guest">
        <NavigationContainer theme={navTheme}>
          <GuestNavigator />
        </NavigationContainer>
      </Part>
    );
  }

  // Signed in with the default password: a new password comes before the portal
  if (mustChangePassword) {
    return (
      <Part key="new-password">
        <ChangeDefaultPasswordScreen />
      </Part>
    );
  }

  // A new container per account, so one person's screens never linger for the next (also when a trial student
  // pays admission and the same person carries on as a student)
  return (
    <Part key={`${user.role}:${user._id}`}>
      <NavigationContainer theme={navTheme}>{user.role === "teacher" ? <TeacherNavigator /> : user.role === "trial" ? <TrialNavigator /> : <StudentNavigator />}</NavigationContainer>
    </Part>
  );
}
