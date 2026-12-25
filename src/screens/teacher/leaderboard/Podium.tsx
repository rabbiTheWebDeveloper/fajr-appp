import React from "react";
import { Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import type { LeaderboardData, LeaderboardRow } from "@/lib/teacher-leaderboard";
import { RankBadge, ScoreRing, YouTag } from "@/screens/teacher/leaderboard/parts";
import { phraseOf } from "@/screens/teacher/leaderboard/timeframes";
import { useTheme } from "@/theme/ThemeContext";
import { Avatar, GradientCard, MIcon, Reveal, Row, T } from "@/ui";

const STANDS: Record<number, { height: number; colors: readonly [string, string]; ring: string }> = {
  1: { height: 78, colors: ["#facc15", "#f59e0b"], ring: "#facc15" },
  2: { height: 58, colors: ["#cbd5e1", "#64748b"], ring: "#cbd5e1" },
  3: { height: 44, colors: ["#d97706", "#9a3412"], ring: "#d97706" },
};

/** The first three instructors of the list. Those who share a place stand equally high. */
export function Podium({ data }: { data: LeaderboardData }) {
  const { c } = useTheme();
  const winners = data.rows.slice(0, 3);
  const sharing = data.rows.filter((row) => row.rank <= 3).length - winners.length;

  return (
    <GradientCard gradient="navyDeep" padding={14} style={{ paddingTop: 18, paddingBottom: 0 }}>
      <Row gap={8} justify="center">
        <MIcon name="trophy" size={19} color={c.gold} />
        <Text accessibilityRole="header" style={{ flexShrink: 1, color: c.gold, fontSize: 16, lineHeight: 21, fontWeight: "900" }}>
          Top instructors {phraseOf(data.timeframe)}
        </Text>
      </Row>
      <T variant="small" color="onDarkMuted" center style={{ marginTop: 3, marginBottom: 18 }}>
        {data.label}
        {sharing > 0 ? `. ${sharing} more ${sharing === 1 ? "instructor shares" : "instructors share"} these places, see the list.` : ""}
      </T>
      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 8 }}>
        {winners.map((row, index) => (
          <Reveal key={row._id} index={index} style={{ flex: 1, maxWidth: 150 }}>
            <Place row={row} />
          </Reveal>
        ))}
      </View>
    </GradientCard>
  );
}

function Place({ row }: { row: LeaderboardRow }) {
  const { c } = useTheme();
  const stand = STANDS[row.rank] ?? STANDS[3];
  return (
    <View accessible accessibilityLabel={`Number ${row.rank}: ${row.fullName}, score ${row.score}`} style={{ alignItems: "center", gap: 8 }}>
      <View style={{ alignSelf: "stretch", alignItems: "center", gap: 6, paddingVertical: 12, paddingHorizontal: 6, borderRadius: 14, borderWidth: 1, borderColor: row.isMe ? c.gold : "rgba(255,255,255,0.18)", backgroundColor: "rgba(255,255,255,0.08)" }}>
        <Avatar name={row.fullName} size={row.rank === 1 ? 50 : 44} style={{ borderWidth: 2, borderColor: stand.ring }} />
        {/* Two lines for every name, so the cards of one place are equally high */}
        <T variant="caption" color="onDark" weight="800" center numberOfLines={2} style={{ minHeight: 30 }}>
          {row.fullName}
        </T>
        {row.isMe ? <YouTag /> : null}
        <Text numberOfLines={1} style={{ color: c.onDarkMuted, fontSize: 9.5, fontWeight: "500" }}>
          {row.teacherId || " "}
        </Text>
        <ScoreRing score={row.score} size={42} onDark />
      </View>
      <LinearGradient colors={[stand.colors[0], stand.colors[1]]} style={{ alignSelf: "stretch", height: stand.height, borderTopLeftRadius: 12, borderTopRightRadius: 12, alignItems: "center", justifyContent: "center" }}>
        <View style={{ borderRadius: 20, borderWidth: 2, borderColor: "rgba(255,255,255,0.6)" }}>
          <RankBadge rank={row.rank} size={30} />
        </View>
      </LinearGradient>
    </View>
  );
}
