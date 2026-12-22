import React from "react";
import { Pressable, View } from "react-native";

import { academyDateKey, formatClock, formatDate } from "@/lib/format";
import { dhakaDayKey, relativeFromNow } from "@/lib/trial-config";
import { useNav } from "@/navigation/nav";
import type { TeacherTrialsData } from "@/screens/teacher/TrialsScreen";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Icon, Row, T } from "@/ui";

/**
 * The teacher dashboard's trial card: the next few trial classes and any waiting for a report. It shows nothing
 * while loading, on an error (the Trial Classes page has the full view) and when the teacher has no trials.
 */
export function TrialClassesCard({ data, now }: { data: TeacherTrialsData | null; now: number }) {
  const { c, isDark } = useTheme();
  const nav = useNav();
  if (!data?.counts || (data.counts.upcoming === 0 && data.counts.awaitingReport === 0)) return null;

  const today = academyDateKey(now);
  const next = (data.items ?? []).slice(0, 3);
  const open = () => nav.go("TeacherTrials");
  const indigo = isDark ? "#a5b4fc" : "#4338ca";

  return (
    <View
      style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: isDark ? "rgba(99,102,241,0.25)" : "#c7d2fe", backgroundColor: isDark ? "rgba(49,46,129,0.25)" : "#eef2ff", overflow: "hidden" }}
    >
      <Row justify="space-between" gap={10} style={{ paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: isDark ? "rgba(99,102,241,0.15)" : "#e0e7ff" }}>
        <Row gap={8} style={{ flexShrink: 1 }}>
          <Icon name="zap" size={18} color={indigo} />
          <T variant="title">Trial classes</T>
          {data.counts.today > 0 ? (
            <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: "#4f46e5" }}>
              <T variant="caption" color="#ffffff" weight="700">
                {data.counts.today} today
              </T>
            </View>
          ) : null}
        </Row>
        <Pressable onPress={open} hitSlop={8} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <T variant="smallStrong" color={indigo}>
            View all
          </T>
          <Icon name="arrow-right" size={14} color={indigo} />
        </Pressable>
      </Row>

      {next.map((session, index) => {
        const isToday = session.scheduledAt ? dhakaDayKey(session.scheduledAt) === today : false;
        return (
          <Pressable
            key={session._id}
            onPress={open}
            accessibilityRole="button"
            android_ripple={{ color: c.border }}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingHorizontal: 14,
              paddingVertical: 11,
              borderTopWidth: index === 0 ? 0 : 1,
              borderTopColor: isDark ? "rgba(255,255,255,0.05)" : "#e0e7ff",
            }}
          >
            <T variant="bodyStrong" style={{ width: 70 }}>
              {formatClock(session.scheduledAt)}
            </T>
            <View style={{ flex: 1, minWidth: 0 }}>
              <T variant="smallStrong" numberOfLines={1}>
                {session.trialUser?.fullName ?? "Trial student"}
              </T>
              <T variant="caption" color="muted" numberOfLines={1}>
                {isToday ? "Today" : formatDate(session.scheduledAt, "dayMonth")}
                {session.course ? ` · ${session.course.title}` : ""}
              </T>
            </View>
            <T variant="caption" color={indigo} weight="700">
              {relativeFromNow(session.scheduledAt, now)}
            </T>
          </Pressable>
        );
      })}

      {data.counts.awaitingReport > 0 ? (
        <Pressable
          onPress={open}
          accessibilityRole="button"
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderTopWidth: 1,
            borderTopColor: isDark ? "rgba(245,158,11,0.2)" : "#fde68a",
            backgroundColor: c.warningSoft,
          }}
        >
          <Icon name="alert-triangle" size={15} color={c.warning} />
          <T variant="small" color="warning" style={{ flex: 1 }}>
            {data.counts.awaitingReport} trial{data.counts.awaitingReport === 1 ? "" : "s"} waiting for your report
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}
