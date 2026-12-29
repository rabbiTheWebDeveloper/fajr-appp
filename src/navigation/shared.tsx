import React, { useLayoutEffect, useState } from "react";
import { Animated, I18nManager, Platform, View } from "react-native";
import type { BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { useNavigationState, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationOptions } from "@react-navigation/native-stack";

import { tapFeedback } from "@/lib/device";
import { AppHeader } from "@/navigation/AppHeader";
import { ROUTE_TITLES, type RouteName } from "@/navigation/routes";
import type { Palette } from "@/theme/palette";
import { useTheme } from "@/theme/ThemeContext";
import { DURATION, EASE, FORWARD, Icon, type IconName, InTabsContext, isReduceMotion, markSlide, Text, useReduceMotion } from "@/ui";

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

/** Look and behaviour shared by every portal's bottom tab bar */
export function tabBarOptions(c: Palette, bottomInset: number): BottomTabNavigationOptions {
  return {
    tabBarActiveTintColor: c.primaryText,
    tabBarInactiveTintColor: c.textFaint,
    // Room for the icon and the label, plus the phone's gesture bar underneath
    tabBarStyle: { backgroundColor: c.tabBar, borderTopColor: c.border, borderTopWidth: 1, elevation: 0, height: TAB_BAR + bottomInset, paddingTop: 8, paddingBottom: bottomInset + 4 },
    tabBarHideOnKeyboard: true,
    sceneStyle: { backgroundColor: c.bg },
  };
}

/** The height of the tab bar without the phone's gesture bar */
export const TAB_BAR = 62;

// Android marks the open tab with a pill behind its icon; on iPhone the filled icon and its colour are enough
const PILLS = Platform.OS === "android";
const PILL = { width: 56, height: 30, alignItems: "center", justifyContent: "center" } as const;

/** The icon of the open tab: filled, and on Android with the pill that opens out behind it when the tab is chosen */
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
      {PILLS ? <Animated.View style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, borderRadius: 15, backgroundColor: pillColor, opacity: open, transform: [{ scaleX: open.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }} /> : null}
      <Icon name={icon} size={25} color={color} weight="fill" />
    </View>
  );
}

/** One tab's options: the page's title (none on a home page, which opens with the sky), its icon and a short label */
export function tabOptions(route: RouteName, icon: IconName, label: string, c: Palette): BottomTabNavigationOptions {
  return {
    title: label,
    headerShown: !HOME_TABS.has(route),
    header: ({ options }) => <AppHeader title={ROUTE_TITLES[route]} right={options.headerRight?.({ canGoBack: false })} />,
    tabBarAccessibilityLabel: ROUTE_TITLES[route],
    tabBarIcon: ({ focused, color }) =>
      focused ? (
        <ActiveTabIcon icon={icon} color={color} pillColor={c.primarySoft} />
      ) : (
        <View style={PILL}>
          <Icon name={icon} size={25} color={color} weight="regular" />
        </View>
      ),
    tabBarLabel: ({ focused, color, children }) => (
      <Text numberOfLines={1} maxFontSizeMultiplier={1.15} style={{ color, fontSize: 12, lineHeight: 16, fontWeight: focused ? "700" : "500" }}>
        {children}
      </Text>
    ),
  };
}

/** Pages that paint their own top: the sky */
const HOME_TABS: ReadonlySet<RouteName> = new Set<RouteName>(["StudentDashboard", "TeacherDashboard", "TrialHome", "GuestHome", "StudentTools", "GuestPrayer"]);

/** A light tick each time a tab is pressed */
export const tabListeners = { tabPress: () => tapFeedback() };
