import React, { useState } from "react";
import { ScrollView } from "react-native";

import { useFetch } from "@/lib/hooks";
import type { Timeframe } from "@/lib/teacher-leaderboard";
import { useHeaderAction } from "@/navigation/AppHeader";
import { MyRankCard } from "@/screens/teacher/leaderboard/MyRankCard";
import { RankingList } from "@/screens/teacher/leaderboard/RankingList";
import { ScoreGuide } from "@/screens/teacher/leaderboard/ScoreGuide";
import { LEADERBOARD_PATH, TIMEFRAME_TABS, phraseOf, plural, timeframeIndex, type LeaderboardReply } from "@/screens/teacher/leaderboard/timeframes";
import { Card, Chip, EmptyState, ErrorState, PAGE, Podium, Screen, SkeletonCard, SkeletonList, SwitchView, T } from "@/ui";

/** Teacher "Leaderboard": the teachers ranked by their score, today, in the last 7 days, this month or last month */
export default function TeacherLeaderboardScreen() {
  const [timeframe, setTimeframe] = useState<Timeframe>("thisMonth");
  const [guide, setGuide] = useState(false);
  const { data: reply, loading, refreshing, error, refresh, retry } = useFetch<LeaderboardReply>(LEADERBOARD_PATH, { timeframe });
  useHeaderAction("help-circle", "How the score works", () => setGuide(true));

  // While another period is loading the previous one's result is still in hand: never show it under the new tab
  const data = reply?.success && reply.data?.timeframe === timeframe ? reply.data : null;
  const state = data ? (data.state === "running" ? "counted up to now" : data.state === "provisional" ? `may still change, final on ${data.finalFrom}` : "final result") : "";

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAGE }} contentContainerStyle={{ paddingHorizontal: PAGE, gap: 8 }}>
        {TIMEFRAME_TABS.map((tab) => (
          <Chip key={tab.key} label={tab.label} selected={tab.key === timeframe} onPress={() => setTimeframe(tab.key)} />
        ))}
      </ScrollView>

      <SwitchView index={timeframeIndex(timeframe)} style={{ gap: 22 }}>
        {data ? (
          <>
            <MyRankCard data={data} />
            {data.rows.length > 0 ? (
              <>
                <Podium places={data.rows.slice(0, 3).map((row) => ({ key: row._id, name: row.fullName, label: row.isMe ? "You" : undefined, score: String(row.score), rank: row.rank }))} />
                {/* Its own search and sort for each period */}
                <RankingList key={timeframe} data={data} />
              </>
            ) : (
              <Card padding={0}>
                <EmptyState icon="trophy" title={`Nobody has a rank ${phraseOf(timeframe)}`} message={data.state === "running" ? `It takes ${plural(data.minClasses, "completed class")}.` : `It took ${plural(data.minClasses, "completed class")}.`} />
              </Card>
            )}
            <T variant="small" color="muted" center>
              {data.label}, {state}. {data.rankedTeachers} of {plural(data.totalTeachers, "teacher")} have a rank, which takes {plural(data.minClasses, "completed class")}.
            </T>
          </>
        ) : loading ? (
          <>
            <SkeletonCard lines={5} />
            <SkeletonList count={4} />
          </>
        ) : (
          <Card padding={0}>
            <ErrorState message={error || reply?.message} onRetry={retry} />
          </Card>
        )}
      </SwitchView>

      <ScoreGuide visible={guide} onClose={() => setGuide(false)} />
    </Screen>
  );
}
