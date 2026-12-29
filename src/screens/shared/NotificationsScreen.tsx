import React, { useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/auth/AuthContext";
import { academyDateKey, timeAgo } from "@/lib/format";
import { useNav } from "@/navigation/nav";
import { useNotifications, type InboxItem } from "@/notifications/NotificationsContext";
import { useTheme } from "@/theme/ThemeContext";
import { radius, toneColors, type Tone } from "@/theme/palette";
import { Button, Divider, EmptyState, ErrorState, Icon, type IconName, PAGE, PressScale, Row, SkeletonList, T } from "@/ui";

const CATEGORY_LOOK: Record<InboxItem["category"], { icon: IconName; tone: Tone }> = {
  class: { icon: "video", tone: "primary" },
  notice: { icon: "megaphone", tone: "gold" },
  payment: { icon: "wallet", tone: "success" },
  support: { icon: "life-buoy", tone: "primary" },
  system: { icon: "info", tone: "neutral" },
};

type Line = { heading: string } | { item: InboxItem; first: boolean; last: boolean };

/** Today's alerts first, the rest under "Earlier"; each group is one surface */
function linesOf(items: InboxItem[]): Line[] {
  const today = academyDateKey();
  const groups = [
    { heading: "Today", items: items.filter((item) => academyDateKey(new Date(item.createdAt)) === today) },
    { heading: "Earlier", items: items.filter((item) => academyDateKey(new Date(item.createdAt)) !== today) },
  ];
  return groups.flatMap((group) => (group.items.length ? [{ heading: group.heading }, ...group.items.map((item, i) => ({ item, first: i === 0, last: i === group.items.length - 1 }))] : []));
}

/** The student's or teacher's own notifications: class alerts and notices from the academy */
export default function NotificationsScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const nav = useNav();
  const { user } = useAuth();
  const { items, unread, loading, failed, hasMore, reload, loadMore, markRead, markAllRead } = useNotifications();
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const open = (item: InboxItem) => {
    if (!item.read) markRead([item._id]);
    nav.openPath(item.url);
  };

  if (loading && items.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingHorizontal: PAGE, paddingTop: 6 }}>
        <SkeletonList count={5} />
      </View>
    );
  }

  if (failed && items.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <ErrorState title="Could not load your notifications" message="Check your internet connection and try again." onRetry={() => void refresh()} />
      </View>
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ paddingHorizontal: PAGE, paddingBottom: insets.bottom + 24, flexGrow: 1 }}
      data={linesOf(items)}
      keyExtractor={(line) => ("heading" in line ? line.heading : line.item._id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} colors={[c.primary]} tintColor={c.primary} progressBackgroundColor={c.surface} />}
      ListHeaderComponent={
        items.length > 0 ? (
          <Row justify="space-between" style={{ paddingLeft: 2 }}>
            <T variant="smallStrong" color="muted">
              {unread > 0 ? `${unread} unread` : "All caught up"}
            </T>
            <Row gap={4}>
              {unread > 0 ? <Button title="Mark all read" icon="checks" variant="ghost" size="sm" onPress={markAllRead} /> : null}
              <Button
                title="Settings"
                variant="ghost"
                size="sm"
                onPress={() =>
                  user?.role === "trial" ? nav.go("TrialProfile", { section: "notifications" }) : nav.go(user?.role === "teacher" ? "TeacherSettings" : "StudentSettings", { tab: "notifications" })
                }
              />
            </Row>
          </Row>
        ) : undefined
      }
      ListEmptyComponent={<EmptyState icon="bell" title="You are all caught up" message="Class alerts and notices from the academy will show up here." />}
      renderItem={({ item: line }) => {
        if ("heading" in line) {
          return (
            <T variant="title" accessibilityRole="header" style={{ marginTop: 12, marginBottom: 10, marginLeft: 2 }}>
              {line.heading}
            </T>
          );
        }
        const { item, first, last } = line;
        const look = CATEGORY_LOOK[item.category] ?? CATEGORY_LOOK.system;
        return (
          <View style={{ backgroundColor: c.surface, borderTopLeftRadius: first ? radius.lg : 0, borderTopRightRadius: first ? radius.lg : 0, borderBottomLeftRadius: last ? radius.lg : 0, borderBottomRightRadius: last ? radius.lg : 0 }}>
            {first ? null : <Divider inset={54} />}
            <PressScale onPress={() => open(item)} scaleTo={0.985} accessibilityRole="button" accessibilityLabel={`${item.read ? "" : "Unread. "}${item.title}. ${item.body}`} style={{ flexDirection: "row", gap: 14, paddingHorizontal: 16, paddingVertical: 14 }}>
              <Icon name={look.icon} size={24} weight="fill" color={toneColors(c, look.tone).fg} />
              <View style={{ flex: 1, gap: 2 }}>
                <T variant={item.read ? "body" : "bodyStrong"}>{item.title}</T>
                {item.body ? (
                  <T variant="small" color="muted" numberOfLines={3}>
                    {item.body}
                  </T>
                ) : null}
                <T variant="small" color="faint">
                  {timeAgo(item.createdAt)}
                </T>
              </View>
              {!item.read ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.primary, marginTop: 6 }} /> : null}
            </PressScale>
          </View>
        );
      }}
      ListFooterComponent={
        hasMore ? (
          <View style={{ padding: 16, alignItems: "center" }}>
            <Button
              title="Load older"
              variant="secondary"
              size="sm"
              loading={loadingMore}
              style={{ alignSelf: "center" }}
              onPress={async () => {
                setLoadingMore(true);
                await loadMore();
                setLoadingMore(false);
              }}
            />
          </View>
        ) : undefined
      }
    />
  );
}
