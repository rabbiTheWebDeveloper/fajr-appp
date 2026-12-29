import React, { useEffect } from "react";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthProvider } from "@/auth/AuthContext";
import RootNavigator from "@/navigation/RootNavigator";
import UpdatePrompt from "@/navigation/UpdatePrompt";
import { useAppFonts } from "@/theme/fonts";
import { ThemeProvider, useTheme } from "@/theme/ThemeContext";
import { ToastHost } from "@/ui";

// The launch picture stays until the typefaces are in place, so no page is ever seen in the wrong letters
SplashScreen.preventAutoHideAsync().catch(() => {});

/** Dark status bar text on the light pages and light text on the dark ones. Pages with the sky ask for white themselves. */
function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? "light" : "dark"} />;
}

export default function App() {
  const fontsReady = useAppFonts();

  useEffect(() => {
    if (fontsReady) SplashScreen.hideAsync().catch(() => {});
  }, [fontsReady]);

  if (!fontsReady) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ThemedStatusBar />
          <RootNavigator />
          <UpdatePrompt />
          <ToastHost />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
