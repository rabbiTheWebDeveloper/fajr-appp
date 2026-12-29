import React, { useContext } from "react";
import { NavigationContext, useIsFocused } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";

function WhileFocused() {
  return useIsFocused() ? <StatusBar style="light" /> : null;
}

/**
 * White status bar text while this page is on show and has the sky (or another dark ground) behind the clock.
 * Everywhere else the app's own status bar in App.tsx follows the theme.
 */
export function LightStatusBar({ when = true }: { when?: boolean }) {
  // The new-password page stands on its own, outside any navigator: it is always the one on show
  const inNavigator = useContext(NavigationContext) !== undefined;
  if (!when) return null;
  return inNavigator ? <WhileFocused /> : <StatusBar style="light" />;
}
