import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tapFeedback } from "@/lib/device";
import { RankRow, avatarUri } from "@/screens/student/leaderboard/parts";
import { SORT_COLUMNS, sortValue, type SortColumn } from "@/screens/student/leaderboard/shared";
import { useLeaderboard } from "@/screens/student/leaderboard/useLeaderboard";
import { useStudent } from "@/screens/student/StudentContext";
import { useTheme } from "@/theme/ThemeContext";
import { Chip, EmptyState, ErrorState, InfoRow, ListGroup, ListItem, PAGE, Podium, Row, Screen, SearchBar, Section, Skeleton, SkeletonList, T } from "@/ui";

/** Student Leaderboard: students ranked by attendance rate, session presence and performance score */
export default function StudentLeaderboardScreen() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { leaderboard, totalStudents, loading, refreshing, error, refresh, retry } = useLeaderboard();
  const { student } = useStudent();
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortColumn>("score");
  const [sortDir, setSortDir] = useState<"desc" | "asc">("desc");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const term = search.toLowerCase();
    // "desc" puts the highest first; equal values keep the server's ranking order
    const dir = sortDir === "desc" ? 1 : -1;
    return leaderboard
      .filter((e) => (e.fullName || "").toLowerCase().includes(term) || (e.studentId || "").toLowerCase().includes(term) || (e.course || "").toLowerCase().includes(term))
      .sort((a, b) => (sortValue(b, sortBy) - sortValue(a, sortBy)) * dir);
  }, [leaderboard, search, sortBy, sortDir]);

  const toggleSort = (col: SortColumn) => {
    tapFeedback();
    if (sortBy === col) setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else {
      setSortBy(col);
      setSortDir("desc");
    }
  };

  if (loading) {
    return (
      <Screen>
        <Skeleton height={200} rounded={18} />
        <SkeletonList count={5} />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen onRefresh={retry}>
        <ErrorState message={error} onRetry={retry} />
      </Screen>
    );
  }

  const average = leaderboard.length > 0 ? Math.round(leaderboard.reduce((sum, entry) => sum + entry.score, 0) / leaderboard.length) : 0;
  const hasStudents = leaderboard.length > 0;

  const header = hasStudents ? (
    <View style={{ gap: 18, paddingBottom: 12 }}>
      <Podium places={leaderboard.slice(0, 3).map((entry) => ({ key: entry._id, name: entry.fullName, label: entry._id === student?._id ? "You" : undefined, avatar: avatarUri(entry), score: String(entry.score) }))} />
      <T variant="small" color="muted" center>
        {totalStudents} students this month, average score {average}
      </T>
      <SearchBar value={search} onChangeText={setSearch} placeholder="Name, student ID or course" />
      <Row gap={8} wrap>
        {SORT_COLUMNS.map((col) => (
          <Chip key={col.key} label={col.label} selected={sortBy === col.key} icon={sortBy === col.key ? (sortDir === "desc" ? "arrow-down" : "arrow-up") : undefined} onPress={() => toggleSort(col.key)} />
        ))}
      </Row>
    </View>
  ) : (
    <EmptyState icon="users" title="No students yet" message="Students appear here once this month's attendance is recorded." />
  );

  const footer = hasStudents ? (
    <Section title="How the score works" style={{ marginTop: 22 }}>
      <ListGroup inset={16}>
        <InfoRow label="Attendance rate" value="60%" sub="Classes you were present in" />
        <InfoRow label="Session presence" value="40%" sub="Marked when a class ends" />
        <ListItem title="Bonus points" subtitle="5 for active students, 5 more from 90% attendance or 2 from 80%" />
      </ListGroup>
    </Section>
  ) : undefined;

  return (
    <Screen scroll={false} padded={false}>
      <FlatList
        data={hasStudents ? filtered : []}
        keyExtractor={(entry) => entry._id}
        extraData={expandedId}
        renderItem={({ item, index }) => (
          <RankRow entry={item} me={item._id === student?._id} first={index === 0} last={index === filtered.length - 1} expanded={expandedId === item._id} onToggle={() => setExpandedId((id) => (id === item._id ? null : item._id))} />
        )}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={
          hasStudents ? (
            <EmptyState icon="search" compact title="No student matches your search" />
          ) : undefined
        }
        contentContainerStyle={{ paddingHorizontal: PAGE, paddingTop: 10, paddingBottom: 24 + insets.bottom }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} colors={[c.primary]} tintColor={c.primary} progressBackgroundColor={c.surface} />}
      />
    </Screen>
  );
}
