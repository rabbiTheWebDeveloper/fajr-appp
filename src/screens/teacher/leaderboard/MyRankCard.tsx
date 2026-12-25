import React from "react";
import { Text, View } from "react-native";

import { formatNumber } from "@/lib/format";
import { MIN_ANONYMOUS_REVIEWS } from "@/lib/student-feedback";
import { FEEDBACK_MONTHS, SCORE_WEIGHTS, type LeaderboardData, type MyLeaderboardResult, type ScorePartKey } from "@/lib/teacher-leaderboard";
import { ScoreRing } from "@/screens/teacher/leaderboard/parts";
import { phraseOf, plural } from "@/screens/teacher/leaderboard/timeframes";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Avatar, Card, GradientCard, MIcon, ProgressBar, Row, T } from "@/ui";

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
  if (!me.next) return over ? "First place. Congratulations!" : "You are in first place. Keep it up!";
  if (me.next.points === 0) return `Same score as number ${me.next.rank}: the instructor with more completed classes goes first.`;
  return `${plural(me.next.points, "point")} behind number ${me.next.rank}.`;
}

/** The signed-in instructor's own result, with how it was worked out */
export function MyRankCard({ data }: { data: LeaderboardData }) {
  const { c } = useTheme();
  const { me } = data;

  if (!me) {
    return (
      <Card>
        <T variant="small" color="muted">
          You have no result for {data.label}: you were not on the instructor list then.
        </T>
      </Card>
    );
  }

  const leftOut = me.parts.some((part) => part.points === null);
  return (
    <GradientCard gradient="navy">
      <Row gap={12}>
        <Avatar name={me.fullName} size={46} style={{ borderWidth: 2, borderColor: "rgba(255,255,255,0.35)" }} />
        <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
          <T variant="caption" color="onDarkMuted" weight="600">
            Your rank {phraseOf(data.timeframe)}
          </T>
          <T variant="title" color="onDark" numberOfLines={1}>
            {me.fullName}
          </T>
          <T variant="caption" color="onDarkMuted" numberOfLines={1}>
            {me.tierEmoji} {me.tierLabel}, {formatNumber(me.totalGems)} gems
          </T>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          {me.rank === null ? (
            <Text style={{ maxWidth: 88, color: c.gold, fontSize: 13.5, lineHeight: 18, fontWeight: "800", textAlign: "right" }}>Not ranked yet</Text>
          ) : (
            <>
              <Text style={{ color: c.gold, fontSize: 30, lineHeight: 35, fontWeight: "900" }}>#{me.rank}</Text>
              <T variant="caption" color="onDarkMuted">
                of {data.rankedTeachers} ranked
              </T>
            </>
          )}
        </View>
      </Row>

      <Row gap={12} style={{ marginTop: 14, paddingHorizontal: 12, paddingVertical: 10, borderRadius: radius.md, backgroundColor: "rgba(255,255,255,0.09)" }}>
        {me.score !== null ? (
          <View accessible accessibilityLabel={`Score ${me.score} out of 100`}>
            <ScoreRing score={me.score} size={50} onDark />
          </View>
        ) : (
          <MIcon name="target" size={20} color={c.gold} />
        )}
        <T variant="smallStrong" color="onDark" style={{ flex: 1, lineHeight: 18 }}>
          {nextStep(me, data)}
        </T>
      </Row>

      <View style={{ marginTop: 16, gap: 14 }}>
        {me.parts.map((part) => (
          <View key={part.key}>
            <Row justify="space-between" align="baseline">
              <T variant="smallStrong" color="onDark" style={{ flex: 1 }}>
                {PART_LABELS[part.key]}
              </T>
              {part.points === null ? (
                <T variant="caption" color="onDarkMuted">
                  Not counted
                </T>
              ) : (
                <T variant="smallStrong" color="onDark" weight="800">
                  {part.points} / {part.max}
                </T>
              )}
            </Row>
            <ProgressBar value={part.points ?? 0} max={SCORE_WEIGHTS[part.key]} height={6} color="#fbbf24" style={{ marginTop: 6, backgroundColor: "rgba(255,255,255,0.15)" }} />
            <T variant="caption" color="onDarkMuted" style={{ marginTop: 4 }}>
              {partDetail(part.key, me, data.timeframe)}
            </T>
          </View>
        ))}
      </View>

      {leftOut && me.score !== null ? (
        <T variant="caption" color="onDarkMuted" style={{ marginTop: 14 }}>
          Parts that are not counted do not lower your score: the others are scaled up to 100.
        </T>
      ) : null}
    </GradientCard>
  );
}
