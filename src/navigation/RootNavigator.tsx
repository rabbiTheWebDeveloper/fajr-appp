import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Text, View } from "react-native";
import Constants from "expo-constants";
import { DarkTheme, DefaultTheme, NavigationContainer, type Theme } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/auth/AuthContext";
import StudentNavigator from "@/navigation/StudentNavigator";
import TeacherNavigator from "@/navigation/TeacherNavigator";
import TrialNavigator from "@/navigation/TrialNavigator";
import ChangeDefaultPasswordScreen from "@/screens/auth/ChangeDefaultPasswordScreen";
import LoginScreen from "@/screens/auth/LoginScreen";
import WelcomeScreen from "@/screens/auth/WelcomeScreen";
import { useTheme } from "@/theme/ThemeContext";

function Splash() {
  const insets = useSafeAreaInsets();
  const version = Constants.expoConfig?.version ?? "2.0.0";
  return (
    <View style={{ flex: 1, backgroundColor: "#0B1A45", alignItems: "center", justifyContent: "space-between", paddingTop: insets.top + 48, paddingBottom: Math.max(insets.bottom, 24), paddingHorizontal: 28 }}>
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

/** Decides what the app shows: the splash while the saved session is read, the login screen, or the right portal */
export default function RootNavigator() {
  const { status, user, mustChangePassword } = useAuth();
  const { c, isDark } = useTheme();
  // The welcome slider comes first; its button opens the sign-in page
  const [showLogin, setShowLogin] = useState(false);
  useEffect(() => {
    if (status === "signedOut") setShowLogin(false);
  }, [status]);

  const navTheme = useMemo<Theme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return { ...base, colors: { ...base.colors, primary: c.primary, background: c.bg, card: c.surface, text: c.text, border: c.border, notification: c.danger } };
  }, [c, isDark]);

  if (status === "loading") return <Splash />;
  if (status === "signedOut" || !user) return showLogin ? <LoginScreen onBack={() => setShowLogin(false)} /> : <WelcomeScreen onLogin={() => setShowLogin(true)} />;

  // Signed in with the default password: a new password comes before the portal
  if (mustChangePassword) return <ChangeDefaultPasswordScreen />;

  // A new container per account, so one person's screens never linger for the next (also when a trial student
  // pays admission and the same person carries on as a student)
  return (
    <NavigationContainer key={`${user.role}:${user._id}`} theme={navTheme}>
      {user.role === "teacher" ? <TeacherNavigator /> : user.role === "trial" ? <TrialNavigator /> : <StudentNavigator />}
    </NavigationContainer>
  );
}
