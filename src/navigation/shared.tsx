import React, { useLayoutEffect, useState } from "react";
import { Animated, I18nManager, Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import type { BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { useNavigationState, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";

import { tapFeedback } from "@/lib/device";
import { AppHeader } from "@/navigation/AppHeader";
import { ROUTE_TITLES, type RouteName } from "@/navigation/routes";
import type { Palette } from "@/theme/palette";
import { useTheme } from "@/theme/ThemeContext";
import { DURATION, EASE, FORWARD, InTabsContext, isReduceMotion, markSlide, useReduceMotion, type IconName } from "@/ui";

/**
 * Pages opened on top of each other: the new one comes in from the leading side while the one below moves part of
 * the way off, and Back plays it in reverse. Where movement is unwanted they fade.
 */
export function useStackOptions(): NativeStackNavigationOptions {
  const { c } = useTheme();
  const reduced = useReduceMotion();
  return { contentStyle: { backgroundColor: c.bg }, animation: reduced ? "fade" : I18nManager.isRTL ? "ios_from_left" : "ios_from_right" };
}

// The tab last on show and the tab bar it belongs to: tells the next one which side to come in from
let lastTab: { navigator: string; index: number } | null = null;

/** The page of one tab. It slides in from the side its tab lies on, seen from the tab left behind; the app bar stays still. */
function TabScene({ children }: { children: React.ReactNode }) {
  const routeKey = useRoute().key;
  const navigator = useNavigationState((state) => state.key);
  const index = useNavigationState((state) => state.routes.findIndex((route) => route.key === routeKey));
  // Not useIsFocused: a page opened on top of the tabs must not count as leaving the tab
  const active = useNavigationState((state) => state.routes[state.index]?.key === routeKey);

  const [opacity] = useState(() => new Animated.Value(lastTab?.navigator === navigator ? 0 : 1));
  const [x] = useState(() => new Animated.Value(0));

  useLayoutEffect(() => {
    if (!active) {
      // Out of sight now, and ready to fade in without showing its old place first
      opacity.setValue(0);
      return;
    }
    const from = lastTab?.navigator === navigator ? lastTab.index : index;
    lastTab = { navigator, index };
    if (from === index) {
      opacity.setValue(1);
      return;
    }
    markSlide();
    x.setValue(isReduceMotion() ? 0 : Math.sign(index - from) * FORWARD * 32);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: DURATION.slide, easing: EASE.out, useNativeDriver: true }),
      Animated.timing(x, { toValue: 0, duration: DURATION.slide, easing: EASE.out, useNativeDriver: true }),
    ]).start();
  }, [active, index, navigator, opacity, x]);

  return <Animated.View style={{ flex: 1, opacity, transform: [{ translateX: x }] }}>{children}</Animated.View>;
}

/** Marks a screen as living inside the tab bar */
export function inTabs<P extends object>(Component: React.ComponentType<P>): React.ComponentType<P> {
  function TabScreen(props: P) {
    return (
      <InTabsContext.Provider value={true}>
        <TabScene>
          <Component {...props} />
        </TabScene>
      </InTabsContext.Provider>
    );
  }
  TabScreen.displayName = `InTabs(${Component.displayName || Component.name || "Screen"})`;
  return TabScreen;
}

/** Look and behaviour shared by both portals' bottom tab bars */
export function tabBarOptions(c: Palette, isDark: boolean, bottomInset: number): BottomTabNavigationOptions {
  return {
    tabBarActiveTintColor: isDark ? c.gold : c.navy,
    tabBarInactiveTintColor: c.textFaint,
    // Room for the icon pill and the label, plus the phone's gesture bar underneath
    tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.border, borderTopWidth: 1, elevation: 12, height: 64 + bottomInset, paddingTop: 6, paddingBottom: bottomInset + 6 },
    tabBarLabelStyle: { fontSize: 10.5, fontWeight: "700", marginBottom: 2 },
    tabBarHideOnKeyboard: true,
    sceneStyle: { backgroundColor: c.bg },
  };
}

/** The highlighted icon of the open tab: the pill opens out behind it when the tab is chosen */
function ActiveTabIcon({ icon, color, pillColor }: { icon: IconName; color: string; pillColor: string }) {
  // The tab bar keeps this copy of the icon mounted for every tab and only shows it for the open one
  const routeKey = useRoute().key;
  const active = useNavigationState((state) => state.routes[state.index]?.key === routeKey);
  const [open] = useState(() => new Animated.Value(active ? 1 : 0));

  useLayoutEffect(() => {
    if (!active || isReduceMotion()) open.setValue(active ? 1 : 0);
    else Animated.timing(open, { toValue: 1, duration: DURATION.slide, easing: EASE.out, useNativeDriver: true }).start();
  }, [active, open]);

  return (
    <View style={PILL}>
      <Animated.View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, borderRadius: 14, backgroundColor: pillColor, opacity: open, transform: [{ scaleX: open.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }} />
      <Feather name={icon} size={20} color={color} />
    </View>
  );
}

const PILL = { width: 46, height: 28, alignItems: "center", justifyContent: "center" } as const;

/** One tab's options: title in the app bar, icon with the active pill, short label */
export function tabOptions(route: RouteName, icon: IconName, label: string, c: Palette, isDark: boolean): BottomTabNavigationOptions {
  return {
    title: label,
    header: () => <AppHeader title={ROUTE_TITLES[route]} />,
    tabBarAccessibilityLabel: ROUTE_TITLES[route],
    tabBarIcon: ({ focused, color }) =>
      focused ? (
        <ActiveTabIcon icon={icon} color={color} pillColor={isDark ? "rgba(223,183,108,0.14)" : "rgba(11,26,69,0.08)"} />
      ) : (
        <View style={PILL}>
          <Feather name={icon} size={20} color={color} />
        </View>
      ),
    tabBarLabel: ({ color, children }) => (
      <Text numberOfLines={1} style={{ color, fontSize: 10.5, fontWeight: "700" }}>
        {children}
      </Text>
    ),
  };
}

/** A light tick each time a tab is pressed */
export const tabListeners = { tabPress: () => tapFeedback() };
