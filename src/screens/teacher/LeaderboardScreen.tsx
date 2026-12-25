import React, { useState } from "react";
import { View } from "react-native";

import { useFetch } from "@/lib/hooks";
import type { Timeframe } from "@/lib/teacher-leaderboard";
import { MyRankCard } from "@/screens/teacher/leaderboard/MyRankCard";
import { PeriodCard } from "@/screens/teacher/leaderboard/parts";
import { Podium } from "@/screens/teacher/leaderboard/Podium";
import { RankingList } from "@/screens/teacher/leaderboard/RankingList";
import { ScoreGuide } from "@/screens/teacher/leaderboard/ScoreGuide";
import { LEADERBOARD_PATH, phraseOf, timeframeIndex, type LeaderboardReply } from "@/screens/teacher/leaderboard/timeframes";
import { useTheme } from "@/theme/ThemeContext";
import { Card, EmptyState, ErrorState, MIcon, Row, Screen, SkeletonCard, SkeletonList, SwitchView, T } from "@/ui";

/** Teacher › Leaderboard: the instructors ranked by their score, today, in the last 7 days, this month or last month */
export default function TeacherLeaderboardScreen() {
  const { c } = useTheme();
  const [timeframe, setTimeframe] = useState<Timeframe>("today");
  const { data: reply, loading, refreshing, error, refresh, retry } = useFetch<LeaderboardReply>(LEADERBOARD_PATH, { timeframe });

  // While another period is loading the previous one's result is still in hand: never show it under the new tab
  const data = reply?.success && reply.data?.timeframe === timeframe ? reply.data : null;
  const classes = (count: number) => (count === 1 ? "class" : "classes");

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <Row gap={12}>
        <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: c.warningSoft }}>
          <MIcon name="trophy" size={22} color={c.warning} />
        </View>
        <View style={{ flex: 1 }}>
          <T variant="h2" accessibilityRole="header">
            Instructor Leaderboard
          </T>
          <T variant="small" color="muted">
            Top 10 instructors {phraseOf(timeframe)}
          </T>
        </View>
      </Row>

      <PeriodCard value={timeframe} onChange={setTimeframe} data={data} />

      <ScoreGuide />

      <SwitchView index={timeframeIndex(timeframe)}>
        {data ? (
          <>
            <MyRankCard data={data} />
            {data.rows.length > 0 ? (
              <>
                <Podium data={data} />
                {/* Its own search and sort for each period */}
                <RankingList key={timeframe} data={data} />
                <T variant="small" color="muted" center>
                  {data.rankedTeachers} of {data.totalTeachers} instructors have a rank. It takes {data.minClasses} completed {classes(data.minClasses)}
                  {data.state === "running" ? " so far." : "."}
                </T>
              </>
            ) : (
              <Card padding={0}>
                <EmptyState
                  mIcon="trophy"
                  tone="warning"
                  title={`Nobody has a rank ${phraseOf(timeframe)}`}
                  message={
                    data.state === "running"
                      ? `The first instructor to complete ${data.minClasses} ${classes(data.minClasses)} appears here.`
                      : `A rank needed ${data.minClasses} completed ${classes(data.minClasses)}.`
                  }
                />
              </Card>
            )}
          </>
        ) : loading ? (
          <>
            <SkeletonCard lines={5} />
            <SkeletonList count={4} />
          </>
        ) : (
          <Card padding={0}>
            <ErrorState message={error || reply?.message || "The leaderboard could not be loaded. Check your internet connection and try again."} onRetry={retry} />
          </Card>
        )}
      </SwitchView>
    </Screen>
  );
}
