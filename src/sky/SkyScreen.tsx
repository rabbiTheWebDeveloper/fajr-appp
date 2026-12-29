import React, { useState } from "react";
import { Pressable, View } from "react-native";

import { useNow } from "@/lib/hooks";
import { calculatePrayerTimes } from "@/lib/islamic-data";
import { useAuth } from "@/auth/AuthContext";
import { useNav } from "@/navigation/nav";
import type { RouteName } from "@/navigation/routes";
import { useNotifications } from "@/notifications/NotificationsContext";
import { skyAt } from "@/sky/prayer-sky";
import { PrayerArc } from "@/sky/PrayerArc";
import { PrayerSheet } from "@/sky/PrayerSheet";
import { SkyPage } from "@/sky/SkyPage";
import { usePrayerCity } from "@/sky/usePrayerCity";
import { Avatar, Icon, type IconName, PAGE, T } from "@/ui";

/** How far the page's leading card reaches up over the horizon */
const OVERLAP = 98;

/** A round button on the sky */
export function SkyButton({ icon, label, onPress, badge, weight }: { icon: IconName; label: string; onPress: () => void; badge?: number; weight?: "regular" | "bold" | "fill" }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? "rgba(255,255,255,0.28)" : "rgba(255,255,255,0.16)" })}>
      <Icon name={icon} size={22} color="#FFFFFF" weight={weight} />
      {badge ? <Count value={badge} /> : null}
    </Pressable>
  );
}

/** The number on a bell */
export function Count({ value }: { value: number }) {
  return (
    <View style={{ position: "absolute", top: -2, right: -2, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: "#C2343C", alignItems: "center", justifyContent: "center" }}>
      <T variant="caption" color="#FFFFFF" weight="700">
        {value > 9 ? "9+" : value}
      </T>
    </View>
  );
}

/** Bell and profile picture: what every signed-in home page has at the top right */
export function HomeActions({ profile }: { profile: RouteName }) {
  const { user } = useAuth();
  const nav = useNav();
  const { unread, hidden } = useNotifications();
  return (
    <>
      {hidden ? null : <SkyButton icon="bell" label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} badge={unread} onPress={() => nav.go("Notifications")} />}
      <Pressable onPress={() => nav.go(profile)} hitSlop={6} accessibilityRole="button" accessibilityLabel="Profile and settings">
        <Avatar uri={user?.avatar} name={user?.fullName} size={44} />
      </Pressable>
    </>
  );
}

interface SkyScreenProps {
  greeting?: string;
  title?: string;
  /** Instead of the greeting and the name (the guest home shows the logo) */
  heading?: React.ReactNode;
  /** Round buttons at the top right */
  actions?: React.ReactNode;
  /** Between the name and the arc: a line or a few chips */
  under?: React.ReactNode;
  /** The card that rests on the horizon: the one thing this page is about */
  lead?: React.ReactNode;
  bangla?: boolean;
  onRefresh?: () => void | Promise<void>;
  refreshing?: boolean;
  children?: React.ReactNode;
}

/**
 * A home page: the sky as it is outside right now, the five prayers on their arc, and the leading card resting on
 * the horizon. The rest of the page follows on the plain page colour.
 */
export function SkyScreen({ greeting, title, heading, actions, under, lead, bangla, onRefresh, refreshing = false, children }: SkyScreenProps) {
  const now = useNow(30_000);
  const city = usePrayerCity();
  const [prayersOpen, setPrayersOpen] = useState(false);

  const schedule = calculatePrayerTimes(city.lat, city.lng, now);
  const state = skyAt(schedule, now);

  return (
    <SkyPage
      sky={state.sky}
      overlap={lead ? OVERLAP : 0}
      bangla={bangla}
      onRefresh={onRefresh}
      refreshing={refreshing}
      over={<PrayerSheet visible={prayersOpen} onClose={() => setPrayersOpen(false)} bangla={bangla} />}
      header={
        <>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: PAGE }}>
            {heading ?? (
              <View style={{ flex: 1, minWidth: 0 }}>
                {greeting ? (
                  <T color="onDarkMuted" numberOfLines={1}>
                    {greeting}
                  </T>
                ) : null}
                <T variant="h1" color="onDark" numberOfLines={1} accessibilityRole="header">
                  {title}
                </T>
              </View>
            )}
            {actions}
          </View>
          {under ? <View style={{ paddingHorizontal: PAGE, marginTop: 8 }}>{under}</View> : null}
          <View style={{ marginTop: 8 }}>
            <PrayerArc schedule={schedule} state={state} lang={bangla ? "bn" : "en"} onPress={() => setPrayersOpen(true)} />
          </View>
        </>
      }
    >
      {lead}
      {children}
    </SkyPage>
  );
}
