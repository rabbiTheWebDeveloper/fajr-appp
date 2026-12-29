import React from "react";
import { View } from "react-native";

import { absoluteUrl } from "@/api/client";
import { attendanceColor, statusTone, type LeaderboardEntry } from "@/screens/student/leaderboard/shared";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Avatar, Badge, Divider, PressScale, ProgressBar, Row, T } from "@/ui";

export function avatarUri(entry: LeaderboardEntry): string | null {
  return entry.avatar ? absoluteUrl(entry.avatar) : null;
}

function Metric({ label, rate, color, detail }: { label: string; rate: number; color: string; detail: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Row justify="space-between">
        <T variant="small">{label}</T>
        <T variant="smallStrong">{rate}%</T>
      </Row>
      <ProgressBar value={rate} color={color} />
      <T variant="small" color="muted">
        {detail}
      </T>
    </View>
  );
}

interface RankRowProps {
  entry: LeaderboardEntry;
  /** The signed-in student */
  me: boolean;
  first: boolean;
  last: boolean;
  expanded: boolean;
  onToggle: () => void;
}

/** One student in the ranking. A tap opens the attendance, session and status figures behind the score. */
export function RankRow({ entry, me, first, last, expanded, onToggle }: RankRowProps) {
  const { c } = useTheme();
  const top = first ? radius.lg : 0;
  const bottom = last ? radius.lg : 0;
  return (
    <View style={{ backgroundColor: c.surface, borderTopLeftRadius: top, borderTopRightRadius: top, borderBottomLeftRadius: bottom, borderBottomRightRadius: bottom }}>
      {first ? null : <Divider inset={16} />}
      <View style={me ? { backgroundColor: c.primarySoft, borderRadius: radius.lg } : undefined}>
        <PressScale onPress={onToggle} scaleTo={0.985} accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`Number ${entry.rank}, ${me ? "you" : entry.fullName}, score ${entry.score}`} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 16 }}>
          <T variant="bodyStrong" color="muted" style={{ minWidth: 24 }}>
            {entry.rank}
          </T>
          <Avatar uri={avatarUri(entry)} name={entry.fullName} size={40} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <T variant="bodyStrong" numberOfLines={1}>
              {me ? "You" : entry.fullName}
            </T>
            <T variant="small" color="muted" numberOfLines={1}>
              {entry.attendanceRate}% attendance{entry.course ? `, ${entry.course}` : ""}
            </T>
          </View>
          <T variant="title">{entry.score}</T>
        </PressScale>
        {expanded ? (
          <View style={{ gap: 14, paddingHorizontal: 16, paddingBottom: 16, paddingTop: 2 }}>
            <Metric label="Attendance" rate={entry.attendanceRate} color={attendanceColor(c, entry.attendanceRate)} detail={`Present in ${entry.presentCount} of ${entry.totalAttendance} classes`} />
            <Metric label="Session presence" rate={entry.sessionRate} color={c.primary} detail={`${entry.sessionPresent} of ${entry.totalSessions} sessions`} />
            <Row justify="space-between">
              <T variant="small" color="muted" selectable>
                {entry.studentId || entry.studentNumber || ""}
              </T>
              {entry.status ? <Badge label={entry.status.charAt(0).toUpperCase() + entry.status.slice(1).replace("-", " ")} tone={statusTone(entry.status)} /> : null}
            </Row>
          </View>
        ) : null}
      </View>
    </View>
  );
}
