import React, { useState } from "react";
import { Text, View } from "react-native";
import Feather from "@expo/vector-icons/Feather";
import Constants from "expo-constants";

import { useAuth } from "@/auth/AuthContext";
import { callPhone, openWhatsApp, tapFeedback } from "@/lib/device";
import { useNav } from "@/navigation/nav";
import type { RouteName } from "@/navigation/routes";
import { useTheme, type ThemeMode } from "@/theme/ThemeContext";
import { radius, type Tone } from "@/theme/palette";
import { Avatar, Button, Card, IconChip, PressScale, ProgressRing, Row, Screen, Segmented, T, TileGrid, confirmAsync, type IconName } from "@/ui";

export interface MoreItem {
  route: RouteName;
  label: string;
  icon: IconName;
  tone: Tone;
  /** A lock on the tile (teacher pages closed until "Get Started" is finished) */
  locked?: boolean;
}

export interface MoreSection {
  /** Left out when the menu has only one group */
  title?: string;
  items: MoreItem[];
}

interface MoreMenuProps {
  /** The line under the name: student ID or teacher ID */
  idLine?: string;
  /** Extra content inside the profile card (the teacher's gems pill) */
  profileExtra?: React.ReactNode;
  /** A score ring around the avatar with the number on a pill (the teacher's performance score, out of 100) */
  avatarRing?: { percent: number; color: string; textColor: string; label: string };
  settingsRoute: RouteName;
  sections: MoreSection[];
  /** Between the pages and "Appearance" (the instructors' WhatsApp group) */
  footer?: React.ReactNode;
  onRefresh?: () => Promise<void>;
}

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: IconName }[] = [
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
  { value: "system", label: "Auto", icon: "smartphone" },
];

/** The "More" tab of both portals: profile card, the rest of the pages, appearance, support and sign-out */
export function MoreMenu({ idLine, profileExtra, avatarRing, settingsRoute, sections, footer, onRefresh }: MoreMenuProps) {
  const { c } = useTheme();
  const { mode, setMode } = useTheme();
  const { user, signOut } = useAuth();
  const nav = useNav();
  const [signingOut, setSigningOut] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleSignOut = async () => {
    const yes = await confirmAsync({ title: "Log out?", message: "You will need your password to sign in again.", confirmText: "Log out", destructive: true });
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

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <Card onPress={() => nav.go(settingsRoute)} padding={14}>
        <Row gap={14}>
          {avatarRing ? (
            <View accessible accessibilityLabel={avatarRing.label} style={{ paddingBottom: 4 }}>
              <ProgressRing percent={avatarRing.percent} size={62} strokeWidth={5} color={avatarRing.color}>
                <Avatar uri={user?.avatar} name={user?.fullName} size={44} />
              </ProgressRing>
              <View style={{ position: "absolute", bottom: -2, alignSelf: "center", paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999, backgroundColor: avatarRing.color, borderWidth: 2, borderColor: c.surface }}>
                <Text style={{ color: avatarRing.textColor, fontSize: 10, fontWeight: "900" }}>{Math.round(avatarRing.percent)}</Text>
              </View>
            </View>
          ) : (
            <Avatar uri={user?.avatar} name={user?.fullName} size={52} square />
          )}
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <T variant="title" numberOfLines={1}>
              {user?.fullName || (user?.role === "teacher" ? "Instructor" : "Student")}
            </T>
            {idLine ? (
              <T variant="mono" color="muted" numberOfLines={1}>
                {idLine}
              </T>
            ) : null}
            {profileExtra}
          </View>
          <Feather name="chevron-right" size={18} color={c.textFaint} />
        </Row>
      </Card>

      {sections.map((section, index) => (
        <View key={section.title ?? index} style={{ gap: 8 }}>
          {section.title ? (
            <T variant="label" color="faint" accessibilityRole="header">
              {section.title}
            </T>
          ) : null}
          <TileGrid>
            {section.items.map((item) => (
              <MenuTile key={item.route} item={item} />
            ))}
          </TileGrid>
        </View>
      ))}

      {footer}

      <View style={{ gap: 8 }}>
        <T variant="label" color="faint">
          Appearance
        </T>
        <Segmented
          value={mode}
          onChange={(next) => {
            tapFeedback();
            setMode(next);
          }}
          options={THEME_OPTIONS}
        />
      </View>

      <View style={{ gap: 8 }}>
        <T variant="label" color="faint">
          Need help?
        </T>
        <Row>
          <Button title="WhatsApp" icon="message-circle" variant="secondary" style={{ flex: 1 }} block onPress={() => void openWhatsApp("8801641028312", "Hello Fajr Academy Support, I need assistance with the Fajr Academy app.")} />
          <Button title="Call support" icon="phone" variant="secondary" style={{ flex: 1 }} block onPress={() => void callPhone("01857381244")} />
        </Row>
      </View>

      <Button title={signingOut ? "Signing out…" : "Log Out"} icon="log-out" variant="dangerSoft" size="lg" block loading={signingOut} onPress={() => void handleSignOut()} />

      <T variant="caption" color="faint" center>
        Fajr Academy · version {Constants.expoConfig?.version ?? "2.0.0"}
      </T>
    </Screen>
  );
}

function MenuTile({ item }: { item: MoreItem }) {
  const { c } = useTheme();
  const nav = useNav();
  return (
    <PressScale
      scaleTo={0.96}
      onPress={() => {
        tapFeedback();
        nav.go(item.route);
      }}
      accessibilityRole="button"
      accessibilityLabel={item.locked ? `${item.label}, locked until Get Started is finished` : item.label}
      android_ripple={{ color: c.border }}
      style={{ minHeight: 88, justifyContent: "space-between", padding: 14, borderRadius: radius.lg, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, overflow: "hidden" }}
    >
      {/* The dimming sits on the content: the press animation owns the tile's own opacity */}
      <View style={{ flex: 1, justifyContent: "space-between", opacity: item.locked ? 0.6 : 1 }}>
        <Row justify="space-between">
          <IconChip icon={item.icon} tone={item.tone} size={36} />
          {item.locked ? <Feather name="lock" size={14} color={c.textFaint} /> : null}
        </Row>
        <Text numberOfLines={1} style={{ color: c.text, fontSize: 14, fontWeight: "600" }}>
          {item.label}
        </Text>
      </View>
    </PressScale>
  );
}
