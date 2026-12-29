import React, { useState } from "react";
import { View } from "react-native";
import Constants from "expo-constants";

import { useAuth } from "@/auth/AuthContext";
import { tapFeedback } from "@/lib/device";
import { useNav } from "@/navigation/nav";
import type { RouteName, RouteParams } from "@/navigation/routes";
import { useNotifications } from "@/notifications/NotificationsContext";
import { AppearanceSheet, themeModeLabel } from "@/screens/shared/AppearanceSheet";
import { HelpSheet, type HelpDesk } from "@/screens/shared/HelpSheet";
import { useTheme } from "@/theme/ThemeContext";
import type { Tone } from "@/theme/palette";
import { Avatar, Badge, Button, confirmAsync, Icon, type IconName, ListGroup, ListItem, Screen, Section, T } from "@/ui";

export interface MoreItem {
  route: RouteName;
  params?: RouteParams;
  label: string;
  icon: IconName;
  /** A short value on the right ("18", "Number 5") */
  value?: string;
  /** Something that asks for attention ("Due 5 Jan") */
  badge?: { label: string; tone: Tone };
  /** Teacher pages closed until "Get Started" is finished */
  locked?: boolean;
}

export interface MoreSection {
  title?: string;
  items: MoreItem[];
}

interface MoreMenuProps {
  /** Under the name: the ID, and what else is worth a glance */
  about?: string;
  settingsRoute: RouteName;
  sections: MoreSection[];
  help: { desks: HelpDesk[]; message: string };
  /** More rows for the "App" group (the teachers' WhatsApp group) */
  appRows?: React.ReactNode;
  onRefresh?: () => Promise<void>;
}

/** The "More" tab of both portals: who is signed in, the rest of the pages, appearance, help and log out */
export function MoreMenu({ about, settingsRoute, sections, help, appRows, onRefresh }: MoreMenuProps) {
  const { c, mode } = useTheme();
  const { user, signOut } = useAuth();
  const { unread, hidden } = useNotifications();
  const nav = useNav();
  const [signingOut, setSigningOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sheet, setSheet] = useState<"appearance" | "help" | null>(null);

  const handleSignOut = async () => {
    const yes = await confirmAsync({ title: "Log out?", message: "You will need your password to log in again.", confirmText: "Log out", destructive: true });
    if (!yes) return;
    setSigningOut(true);
    await signOut();
  };

  const refresh = onRefresh
    ? async () => {
        setRefreshing(true);
        await onRefresh();
        setRefreshing(false);
      }
    : undefined;

  const go = (route: RouteName, params?: RouteParams) => {
    tapFeedback();
    nav.go(route, params);
  };

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <ListGroup>
        <ListItem
          left={<Avatar uri={user?.avatar} name={user?.fullName} size={56} />}
          title={user?.fullName || (user?.role === "teacher" ? "Teacher" : "Student")}
          subtitle={about}
          accessibilityLabel={`${user?.fullName ?? ""}. Profile and settings`}
          onPress={() => go(settingsRoute)}
        />
      </ListGroup>

      {sections.map((section, index) => {
        const rows = (
          <ListGroup>
            {section.items.map((item) => (
              <ListItem
                key={item.label}
                icon={item.icon}
                iconTone={item.locked ? "neutral" : "primary"}
                title={item.label}
                accessibilityLabel={item.locked ? `${item.label}, locked until Get Started is finished` : [item.label, item.value, item.badge?.label].filter(Boolean).join(", ")}
                onPress={() => go(item.route, item.params)}
                chevron={!item.locked}
                right={item.locked ? <Icon name="lock" size={17} color={c.textFaint} /> : item.badge ? <Badge label={item.badge.label} tone={item.badge.tone} /> : item.value ? <T color="muted">{item.value}</T> : null}
              />
            ))}
          </ListGroup>
        );
        return section.title ? (
          <Section key={section.title} title={section.title}>
            {rows}
          </Section>
        ) : (
          <View key={index}>{rows}</View>
        );
      })}

      <Section title="App">
        <ListGroup>
          {hidden ? null : <ListItem icon="bell" title="Notifications" chevron right={unread > 0 ? <Badge label={`${unread} new`} tone="primary" /> : null} onPress={() => go("Notifications")} />}
          <ListItem icon="moon" title="Appearance" chevron right={<T color="muted">{themeModeLabel(mode)}</T>} onPress={() => setSheet("appearance")} />
          <ListItem icon="whatsapp" title="Help on WhatsApp" onPress={() => setSheet("help")} />
          {appRows}
        </ListGroup>
      </Section>

      <Button title={signingOut ? "Logging out…" : "Log out"} icon="log-out" variant="dangerSoft" size="lg" block loading={signingOut} onPress={() => void handleSignOut()} />

      <T variant="small" color="faint" center>
        Fajr Academy {Constants.expoConfig?.version ?? ""}
      </T>

      <AppearanceSheet visible={sheet === "appearance"} onClose={() => setSheet(null)} />
      <HelpSheet visible={sheet === "help"} onClose={() => setSheet(null)} desks={help.desks} message={help.message} />
    </Screen>
  );
}
