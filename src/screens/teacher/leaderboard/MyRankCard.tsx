import React from "react";
import { View } from "react-native";

import { formatNumber } from "@/lib/format";
import { MIN_ANONYMOUS_REVIEWS } from "@/lib/student-feedback";
import { FEEDBACK_MONTHS, SCORE_WEIGHTS, type LeaderboardData, type MyLeaderboardResult, type ScorePartKey } from "@/lib/teacher-leaderboard";
import { plural } from "@/screens/teacher/leaderboard/timeframes";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Card, ProgressBar, Row, T } from "@/ui";

const PART_LABELS: Record<ScorePartKey, string> = {
  classes: "Routine classes",
  onTime: "On time",
  feedback: "Student feedback",
  improvement: "Improvement",
};

/** What stands behind a part's points, or why it is not counted */
function partDetail(key: ScorePartKey, me: MyLeaderboardResult, timeframe: LeaderboardData["timeframe"]): string {
  switch (key) {
    case "classes":
      return me.classPct === null ? "No routine class due yet" : `${me.countedClasses} of ${me.dueClasses} done (${me.classPct}%)`;
    case "onTime":
      return me.onTimePct === null ? "No class with a start time yet" : `${me.onTimeClasses} of ${plural(me.timedClasses, "class")}`;
    case "feedback":
      return me.feedbackCount < MIN_ANONYMOUS_REVIEWS || me.feedbackAverage === null
        ? `${me.feedbackCount} of ${MIN_ANONYMOUS_REVIEWS} reviews in ${FEEDBACK_MONTHS} months`
        : `${me.feedbackAverage.toFixed(1)} out of 5 from ${plural(me.feedbackCount, "review")}`;
    case "improvement":
      if (timeframe === "today") return "Not used for a single day";
      return me.previousPct === null || me.classPct === null ? "Nothing to compare with yet" : `${me.previousPct}% before, ${me.classPct}% now`;
  }
}

/** The one thing that would help most: what is missing for a rank, or how far the next place is */
function nextStep(me: MyLeaderboardResult, data: LeaderboardData): string {
  const over = data.state !== "running";
  if (me.unrankedReason === "few-classes") {
    return over
      ? `A rank needed ${plural(data.minClasses, "completed class")}. You completed ${me.doneClasses}.`
      : `Complete ${me.classesNeeded} more ${me.classesNeeded === 1 ? "class" : "classes"} to get a rank.`;
  }
  if (me.unrankedReason === "no-routine") return "Your completed classes are not in a weekly routine, so the class percentage cannot be worked out.";
  if (!me.next) return over ? "First place" : "You are in first place";
  if (me.next.points === 0) return `Same score as number ${me.next.rank}: the teacher with more completed classes goes first.`;
  return `${plural(me.next.points, "point")} behind number ${me.next.rank}.`;
}

/** The signed-in teacher's own result, with how it was worked out */
export function MyRankCard({ data }: { data: LeaderboardData }) {
  const { c } = useTheme();
  const { me } = data;

  if (!me) {
    return (
      <Card>
        <T color="muted">
          You have no result for {data.label}: you were not on the teacher list then.
        </T>
      </Card>
    );
  }

  const leftOut = me.parts.some((part) => part.points === null);
  return (
    <Card padding={18} style={{ gap: 16 }}>
      <Row gap={14}>
        <View accessible accessibilityLabel={me.rank === null ? "Not ranked yet" : `Your rank: number ${me.rank} of ${data.rankedTeachers}`} style={{ minWidth: 58, height: 58, paddingHorizontal: 8, borderRadius: radius.lg, alignItems: "center", justifyContent: "center", backgroundColor: me.rank === null ? c.surfaceAlt : c.gold }}>
          <T variant="h1" color={me.rank === null ? "faint" : c.navy}>
            {me.rank ?? "–"}
          </T>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <T variant="h2">{me.score === null ? "No rank yet" : `Score ${me.score} of 100`}</T>
          <T variant="small" color="muted">
            {nextStep(me, data)}
          </T>
        </View>
      </Row>

      <View style={{ gap: 14 }}>
        {me.parts.map((part) => (
          <View key={part.key} style={{ gap: 5 }}>
            <Row justify="space-between" gap={12}>
              <T variant="small" style={{ flex: 1 }}>
                {PART_LABELS[part.key]}
              </T>
              <T variant="smallStrong" color={part.points === null ? "faint" : "text"}>
                {part.points === null ? "Not counted" : `${part.points} of ${part.max}`}
              </T>
            </Row>
            <ProgressBar value={part.points ?? 0} max={SCORE_WEIGHTS[part.key]} />
            <T variant="small" color="muted">
              {partDetail(part.key, me, data.timeframe)}
            </T>
          </View>
        ))}
      </View>

      <T variant="small" color="faint">
        {leftOut && me.score !== null ? "A part that is not counted does not lower your score. " : ""}
        You have {formatNumber(me.totalGems)} gems{me.tierLabel ? ` (${me.tierLabel})` : ""}. Gems do not change the rank.
      </T>
    </Card>
  );
}
