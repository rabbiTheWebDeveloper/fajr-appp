import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

import { tapFeedback } from "@/lib/device";
import { formatNumber } from "@/lib/format";
import type { LeaderboardData, LeaderboardRow } from "@/lib/teacher-leaderboard";
import { RankBadge, ScoreRing, YouTag } from "@/screens/teacher/leaderboard/parts";
import { phraseOf } from "@/screens/teacher/leaderboard/timeframes";
import { useTheme } from "@/theme/ThemeContext";
import type { Palette } from "@/theme/palette";
import { Avatar, Card, Chip, Row, SearchBar, T } from "@/ui";

type SortKey = "score" | "classes";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "score", label: "Score" },
  { key: "classes", label: "Classes" },
];

const pct = (value: number | null) => (value === null ? "–" : `${value}%`);

/** Gold, silver and bronze rows, and the instructor's own */
function rowTint(row: LeaderboardRow, c: Palette): string {
  if (row.isMe) return c.primarySoft;
  if (row.rank === 1) return c.warningSoft;
  if (row.rank === 2) return c.neutralSoft;
  if (row.rank === 3) return "rgba(234,88,12,0.10)";
  return "transparent";
}

/** The top ten (and everyone who shares the tenth place), to search and sort */
export function RankingList({ data }: { data: LeaderboardData }) {
  const { c } = useTheme();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "score", desc: true });

  const wanted = search.trim().toLowerCase();
  const direction = sort.desc ? 1 : -1;
  const rows = data.rows
    .filter((row) => [row.fullName, row.teacherId, row.designation].some((text) => (text || "").toLowerCase().includes(wanted)))
    .sort((a, b) => (sort.key === "score" ? a.rank - b.rank : b.doneClasses - a.doneClasses || a.rank - b.rank) * direction);

  return (
    <Card padding={0} style={{ overflow: "hidden" }}>
      <View style={{ padding: 14, gap: 12 }}>
        <View style={{ gap: 2 }}>
          <T variant="title" accessibilityRole="header">
            Top 10 {phraseOf(data.timeframe)}
          </T>
          <T variant="caption" color="muted">
            Gems are a separate reward and do not change the rank.
          </T>
        </View>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search name or ID" />
        <Row gap={8}>
          <T variant="smallStrong" color="muted">
            Sort:
          </T>
          {SORTS.map(({ key, label }) => {
            const active = sort.key === key;
            return (
              <Chip
                key={key}
                label={label}
                selected={active}
                icon={active ? (sort.desc ? "chevron-down" : "chevron-up") : undefined}
                onPress={() => {
                  tapFeedback();
                  // The sort in use turns round; the other one starts with the highest first
                  setSort({ key, desc: active ? !sort.desc : true });
                }}
              />
            );
          })}
        </Row>
      </View>

      {rows.length === 0 ? (
        <T variant="small" color="muted" center style={{ paddingHorizontal: 20, paddingVertical: 32, borderTopWidth: 1, borderTopColor: c.border }}>
          No instructor in this list matches “{search.trim()}”.
        </T>
      ) : (
        rows.map((row) => <RankRow key={row._id} row={row} />)
      )}
    </Card>
  );
}

function RankRow({ row }: { row: LeaderboardRow }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 10, paddingVertical: 13, paddingRight: 14, paddingLeft: row.isMe ? 10 : 14, borderLeftWidth: row.isMe ? 4 : 0, borderLeftColor: c.primary, borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: c.border, backgroundColor: rowTint(row, c) }}>
      <Row gap={10}>
        <RankBadge rank={row.rank} />
        <Avatar name={row.fullName} size={36} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Row gap={6}>
            <T variant="bodyStrong" numberOfLines={2} style={{ flexShrink: 1 }}>
              {row.fullName}
            </T>
            {row.isMe ? <YouTag /> : null}
          </Row>
          <T variant="caption" color="muted" numberOfLines={1}>
            {[row.teacherId, row.designation].filter(Boolean).join(", ")}
          </T>
        </View>
        <View accessible accessibilityLabel={`Score ${row.score}`}>
          <ScoreRing score={row.score} />
        </View>
      </Row>
      <Row gap={6} align="flex-start">
        <Stat label="Classes" value={pct(row.classPct)} note={`${row.countedClasses}/${row.dueClasses}`} />
        <Stat label="On time" value={pct(row.onTimePct)} />
        <Stat label="Students" value={String(row.students)} />
        <Stat label="Gems" value={formatNumber(row.totalGems)} note={(row.tierLabel || "").split(" ")[0]} />
      </Row>
    </View>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <View accessible style={{ flex: 1, minWidth: 0, alignItems: "center" }}>
      <T variant="caption" color="muted" numberOfLines={1}>
        {label}
      </T>
      <T variant="bodyStrong" weight="700" numberOfLines={1}>
        {value}
      </T>
      {note ? (
        <T variant="caption" color="muted" numberOfLines={1}>
          {note}
        </T>
      ) : null}
    </View>
  );
}
