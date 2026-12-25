import React from "react";
import { Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import type { LeaderboardData, Timeframe } from "@/lib/teacher-leaderboard";
import { tapFeedback } from "@/lib/device";
import { TIMEFRAME_TABS } from "@/screens/teacher/leaderboard/timeframes";
import { useTheme } from "@/theme/ThemeContext";
import { darkPalette, radius } from "@/theme/palette";
import { Card, MIcon, PressScale, ProgressRing, T } from "@/ui";

/** Gold, silver and bronze: the same on the light and the dark theme */
const MEDALS: Record<number, { colors: readonly [string, string]; text: string }> = {
  1: { colors: ["#fde047", "#f59e0b"], text: "#451a03" },
  2: { colors: ["#e2e8f0", "#94a3b8"], text: "#18181b" },
  3: { colors: ["#fdba74", "#b45309"], text: "#451a03" },
};

export function RankBadge({ rank, size = 34 }: { rank: number; size?: number }) {
  const { c } = useTheme();
  const medal = MEDALS[rank];
  const box = { width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center" } as const;
  const number = <Text style={{ color: medal ? medal.text : c.textMuted, fontSize: rank > 99 ? 11 : 13.5, fontWeight: "900" }}>{rank}</Text>;
  if (!medal) return <View style={[box, { backgroundColor: c.surfaceAlt }]}>{number}</View>;
  return (
    <LinearGradient colors={[medal.colors[0], medal.colors[1]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={box}>
      {number}
    </LinearGradient>
  );
}

/** The score out of 100 in a ring: green from 85, amber from 70, blue from 50, red below. `onDark` is for the navy cards. */
export function ScoreRing({ score, size = 46, onDark }: { score: number; size?: number; onDark?: boolean }) {
  const { c } = useTheme();
  // On the navy cards the brighter dark-theme tones stay readable in both themes
  const p = onDark ? darkPalette : c;
  const color = score >= 85 ? p.success : score >= 70 ? p.warning : score >= 50 ? p.info : p.danger;
  return (
    <ProgressRing percent={score} size={size} strokeWidth={5} color={color} trackColor={onDark ? "rgba(255,255,255,0.15)" : undefined}>
      <Text style={{ color: onDark ? "#ffffff" : c.text, fontSize: Math.round(size * 0.29), fontWeight: "800" }}>{score}</Text>
    </ProgressRing>
  );
}

export function YouTag() {
  return (
    <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: "#4f46e5" }}>
      <Text style={{ color: "#ffffff", fontSize: 9, fontWeight: "900" }}>YOU</Text>
    </View>
  );
}

/** The four periods, two by two so every name fits, with the period on show and how final its numbers are underneath */
export function PeriodCard({ value, onChange, data }: { value: Timeframe; onChange: (next: Timeframe) => void; data: LeaderboardData | null }) {
  const { c } = useTheme();
  const rows = [TIMEFRAME_TABS.slice(0, 2), TIMEFRAME_TABS.slice(2)];
  return (
    <Card padding={8}>
      <View accessibilityRole="tablist" style={{ gap: 6 }}>
        {rows.map((row, index) => (
          <View key={index} style={{ flexDirection: "row", gap: 6 }}>
            {row.map((tab) => {
              const active = tab.key === value;
              return (
                <PressScale
                  key={tab.key}
                  scaleTo={0.96}
                  onPress={() => {
                    if (active) return;
                    tapFeedback();
                    onChange(tab.key);
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={tab.label}
                  style={{ flex: 1, minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 8, paddingVertical: 6, borderRadius: radius.md, backgroundColor: active ? tab.color : c.surfaceAlt }}
                >
                  <MIcon name={tab.icon} size={18} color={active ? "#ffffff" : c.textMuted} />
                  <View style={{ flexShrink: 1 }}>
                    <Text numberOfLines={1} style={{ color: active ? "#ffffff" : c.text, fontSize: 13, lineHeight: 17, fontWeight: "700" }}>
                      {tab.label}
                    </Text>
                    <Text numberOfLines={1} style={{ color: active ? "#ffffff" : c.textMuted, fontSize: 11, lineHeight: 17, fontWeight: "500" }}>
                      {tab.bangla}
                    </Text>
                  </View>
                </PressScale>
              );
            })}
          </View>
        ))}
      </View>
      {/* Its line keeps its place while another period loads, so nothing below jumps */}
      <T variant="small" color="muted" style={{ minHeight: 17, marginTop: 10, marginBottom: 2, marginHorizontal: 6 }}>
        {data ? (
          <>
            <T variant="smallStrong">{data.label}</T>
            {data.state === "running" ? ": counted up to now." : data.state === "provisional" ? `: may still change, final on ${data.finalFrom}.` : ": final result."}
          </>
        ) : (
          " "
        )}
      </T>
    </Card>
  );
}
