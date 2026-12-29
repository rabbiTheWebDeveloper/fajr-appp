import React, { useLayoutEffect, useRef } from "react";
import { Platform, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { OfflineBar } from "@/navigation/OfflineBar";
import { useNav } from "@/navigation/nav";
import { useNotifications } from "@/notifications/NotificationsContext";
import { Count } from "@/sky/SkyScreen";
import { useTheme } from "@/theme/ThemeContext";
import { Icon, type IconName, PAGE, PressScale, T } from "@/ui";

/** A round button in a page's title line */
export function HeaderButton({ icon, label, onPress, badge }: { icon: IconName; label: string; onPress: () => void; badge?: number }) {
  const { c } = useTheme();
  return (
    <PressScale onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={label} style={{ width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", backgroundColor: c.surface }}>
      <Icon name={icon} size={21} color={c.text} />
      {badge ? <Count value={badge} /> : null}
    </PressScale>
  );
}

/** Puts a round button of the page itself into its title line: "New class", "Save as PDF" */
export function useHeaderAction(icon: IconName, label: string, onPress: () => void, shown = true) {
  const navigation = useNavigation();
  const press = useRef(onPress);
  press.current = onPress;
  useLayoutEffect(() => {
    navigation.setOptions({ headerRight: shown ? () => <HeaderButton icon={icon} label={label} onPress={() => press.current()} /> : undefined } as never);
  }, [navigation, icon, label, shown]);
}

/** The frame of a page's title: the page colour, room for the status bar, and the no-internet strip */
export function TitleFrame({ children, bangla }: { children: React.ReactNode; bangla?: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: c.bg, paddingTop: insets.top + 4 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, paddingHorizontal: PAGE }}>{children}</View>
      <OfflineBar bangla={bangla} />
    </View>
  );
}

/** Back: a chevron on iPhone, an arrow on Android, as people know them */
export const BACK_ICON: IconName = Platform.OS === "ios" ? "chevron-left" : "arrow-left";

interface AppHeaderProps {
  title: string;
  /** Pages opened on top of another have a back button and a smaller title */
  canGoBack?: boolean;
  /** The page's own round buttons (see useHeaderAction) */
  right?: React.ReactNode;
}

/** The title of every signed-in page but the home pages: large on a tab, with a back button on the pages opened from it */
export function AppHeader({ title, canGoBack, right }: AppHeaderProps) {
  const nav = useNav();
  const { unread, hidden } = useNotifications();
  return (
    <TitleFrame>
      {canGoBack ? <HeaderButton icon={BACK_ICON} label="Back" onPress={nav.back} /> : null}
      <T variant={canGoBack ? "h2" : "h1"} numberOfLines={1} accessibilityRole="header" style={{ flex: 1 }}>
        {title}
      </T>
      {right}
      {canGoBack || hidden ? null : <HeaderButton icon="bell" label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} badge={unread} onPress={() => nav.go("Notifications")} />}
    </TitleFrame>
  );
}
