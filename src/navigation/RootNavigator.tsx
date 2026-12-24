import React, { useMemo } from "react";
import { ActivityIndicator, Image, Text, View } from "react-native";
import Constants from "expo-constants";
import { DarkTheme, DefaultTheme, NavigationContainer, type Theme } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/auth/AuthContext";
import GuestNavigator from "@/navigation/GuestNavigator";
import StudentNavigator from "@/navigation/StudentNavigator";
import TeacherNavigator from "@/navigation/TeacherNavigator";
import TrialNavigator from "@/navigation/TrialNavigator";
import ChangeDefaultPasswordScreen from "@/screens/auth/ChangeDefaultPasswordScreen";
import { useTheme } from "@/theme/ThemeContext";
import { FadeIn } from "@/ui";

const NAVY = "#0B1A45";

function Splash() {
  const insets = useSafeAreaInsets();
  const version = Constants.expoConfig?.version ?? "2.0.0";
  return (
    <View style={{ flex: 1, backgroundColor: NAVY, alignItems: "center", justifyContent: "space-between", paddingTop: insets.top + 48, paddingBottom: Math.max(insets.bottom, 24), paddingHorizontal: 28 }}>
      <View />
      <View style={{ alignItems: "center", gap: 18 }}>
        <Image source={require("../../assets/logo.png")} resizeMode="contain" style={{ width: 156, height: 156, borderRadius: 28 }} />
        <Text style={{ color: "#FFFFFF", fontSize: 16, fontWeight: "600", textAlign: "center", lineHeight: 24 }}>
          ফজর একাডেমি অ্যাপে শেখার যাত্রায়{"\n"}আপনাকে স্বাগতম!
        </Text>
      </View>
      <View style={{ alignItems: "center", gap: 16 }}>
        <ActivityIndicator size="large" color="#DFB76C" />
        <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: 13.5 }}>
          Version: <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>{version}</Text>
        </Text>
      </View>
    </View>
  );
}

/** A whole part of the app (before sign-in, a portal) fading in over the splash's navy, instead of a hard cut */
function Part({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: NAVY }}>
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
