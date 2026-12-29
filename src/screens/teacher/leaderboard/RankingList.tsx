import React, { useState } from "react";
import { View } from "react-native";

import { tapFeedback } from "@/lib/device";
import { formatNumber } from "@/lib/format";
import type { LeaderboardData, LeaderboardRow } from "@/lib/teacher-leaderboard";
import { plural } from "@/screens/teacher/leaderboard/timeframes";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Avatar, Chip, EmptyState, ListGroup, PressScale, Row, SearchBar, T } from "@/ui";

type SortKey = "score" | "classes";
const SORTS: { key: SortKey; label: string }[] = [
  { key: "score", label: "Score" },
  { key: "classes", label: "Classes" },
];

/** The top ten (and everyone who shares the tenth place), to search and sort */
export function RankingList({ data }: { data: LeaderboardData }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "score", desc: true });
  const [openId, setOpenId] = useState<string | null>(null);

  const wanted = search.trim().toLowerCase();
  const direction = sort.desc ? 1 : -1;
  const rows = data.rows
    .filter((row) => [row.fullName, row.teacherId, row.designation].some((text) => (text || "").toLowerCase().includes(wanted)))
    .sort((a, b) => (sort.key === "score" ? a.rank - b.rank : b.doneClasses - a.doneClasses || a.rank - b.rank) * direction);

  return (
    <View style={{ gap: 14 }}>
      <SearchBar value={search} onChangeText={setSearch} placeholder="Search a name or ID" />
      <Row gap={8}>
        {SORTS.map(({ key, label }) => {
          const active = sort.key === key;
          return (
            <Chip
              key={key}
              label={label}
              selected={active}
              icon={active ? (sort.desc ? "arrow-down" : "arrow-up") : undefined}
              onPress={() => {
                tapFeedback();
                // The sort in use turns round; the other one starts with the highest first
                setSort({ key, desc: active ? !sort.desc : true });
              }}
            />
          );
        })}
      </Row>
      {rows.length === 0 ? (
        <EmptyState icon="search" compact title="Nobody found" message="Only the top ten are listed here." />
      ) : (
        <ListGroup inset={16}>
          {rows.map((row) => (
            <RankRow key={row._id} row={row} open={openId === row._id} onToggle={() => setOpenId((id) => (id === row._id ? null : row._id))} />
          ))}
        </ListGroup>
      )}
    </View>
  );
}

/** One teacher in the ranking. A tap opens the figures behind the score. */
function RankRow({ row, open, onToggle }: { row: LeaderboardRow; open: boolean; onToggle: () => void }) {
  const { c } = useTheme();
  const name = row.isMe ? "You" : row.fullName;
  const figures: [string, string][] = [
    ["Routine classes done", row.classPct === null ? "None due yet" : `${row.countedClasses} of ${row.dueClasses} (${row.classPct}%)`],
    ["On time", row.onTimePct === null ? "Not counted" : `${row.onTimePct}%`],
    ["Students", String(row.students)],
    ["Gems", `${formatNumber(row.totalGems)}${row.tierLabel ? ` (${row.tierLabel})` : ""}`],
  ];
  return (
    <View style={row.isMe ? { backgroundColor: c.primarySoft, borderRadius: radius.lg } : undefined}>
      <PressScale onPress={onToggle} scaleTo={0.985} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`Number ${row.rank}, ${name}, score ${row.score}`} style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, paddingHorizontal: 16 }}>
        <T variant="bodyStrong" color="muted" style={{ minWidth: 24 }}>
          {row.rank}
        </T>
        <Avatar name={row.fullName} size={40} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="bodyStrong" numberOfLines={1}>
            {name}
          </T>
          <T variant="small" color="muted" numberOfLines={1}>
            {plural(row.doneClasses, "class")}
            {row.onTimePct === null ? "" : `, ${row.onTimePct}% on time`}
          </T>
        </View>
        <T variant="title">{row.score}</T>
      </PressScale>
      {open ? (
        <View style={{ gap: 8, paddingHorizontal: 16, paddingBottom: 16 }}>
          {figures.map(([label, value]) => (
            <Row key={label} justify="space-between" gap={12}>
              <T variant="small" color="muted">
                {label}
              </T>
              <T variant="smallStrong">{value}</T>
            </Row>
          ))}
          <T variant="small" color="faint" selectable>
            {[row.teacherId, row.designation].filter(Boolean).join(", ")}
          </T>
        </View>
      ) : null}
    </View>
  );
}
