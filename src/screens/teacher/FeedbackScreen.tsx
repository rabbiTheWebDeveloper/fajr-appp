import React, { useState } from "react";
import { ScrollView, View } from "react-native";

import { MONTH_SHORT, formatMonthKey } from "@/lib/format";
import { useFetch, useLoadedFor } from "@/lib/hooks";
import { MIN_ANONYMOUS_REVIEWS, RATING_CRITERIA, SCALE_LABELS, type FeedbackSummary, type TeacherFeedbackSummary } from "@/lib/student-feedback";
import { useTheme } from "@/theme/ThemeContext";
import { Banner, BarChart, Card, Chip, EmptyState, ErrorState, HorizontalBars, LineChart, ListGroup, PAGE, Row, Screen, Section, Skeleton, SkeletonList, StarRating, SwitchView, T } from "@/ui";

/** GET /api/teacher-portal/feedback?range=3|6|12|all */
interface FeedbackReply {
  success?: boolean;
  message?: string;
  data?: TeacherFeedbackSummary;
}

type RangeId = "3" | "6" | "12" | "all";

const RANGES: { value: RangeId; label: string }[] = [
  { value: "3", label: "3 months" },
  { value: "6", label: "6 months" },
  { value: "12", label: "12 months" },
  { value: "all", label: "All time" },
];

/** "October 2026 to December 2026", one month, or "all time" */
function rangeText(from: string | null, to: string | null): string {
  if (!from && !to) return "all time";
  if (from && to && from === to) return formatMonthKey(from);
  if (from && to) return `${formatMonthKey(from)} to ${formatMonthKey(to)}`;
  return from ? `the time from ${formatMonthKey(from)}` : `the time until ${formatMonthKey(to as string)}`;
}

/** "Dec 26": short enough for a chart axis */
function axisMonth(period: string): string {
  return MONTH_SHORT[Number(period.split("-")[1]) - 1] ?? period;
}

/** The one figure that sums it up, and how many answers stand behind it */
function ScoreCard({ summary }: { summary: FeedbackSummary }) {
  const average = summary.averages.rating;
  return (
    <Card padding={18}>
      <Row gap={16}>
        <T variant="display" style={{ fontSize: 48, lineHeight: 58 }}>
          {average === null ? "–" : average.toFixed(1)}
        </T>
        <View style={{ flex: 1, gap: 4 }}>
          {average === null ? null : <StarRating value={Math.round(average)} size={20} readOnly />}
          <T variant="small" color="muted">
            {summary.count} {summary.count === 1 ? "evaluation" : "evaluations"} from {summary.students} {summary.students === 1 ? "student" : "students"}
            {summary.recommendRate === null ? "" : `, ${summary.recommendRate}% would recommend you`}
          </T>
        </View>
      </Row>
    </Card>
  );
}

function Comments({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <Section title={title}>
      <ListGroup inset={16}>
        {items.map((text, i) => (
          <T key={`${i}-${text.slice(0, 20)}`} color="muted" selectable style={{ paddingVertical: 14, paddingHorizontal: 16 }}>
            “{text}”
          </T>
        ))}
      </ListGroup>
    </Section>
  );
}

/** The teacher's own student-feedback summary: averages, trend and anonymous comments */
export default function TeacherFeedbackScreen() {
  const { c } = useTheme();
  const [range, setRange] = useState<RangeId>("6");
  const { data: reply, loading, refreshing, error, refresh, retry } = useFetch<FeedbackReply>("/api/teacher-portal/feedback", { range });
  const data = reply?.success ? (reply.data ?? null) : null;
  // The numbers of the period left behind stay, dimmed, until the new ones arrive
  const shownRange = useLoadedFor(reply, range);

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -PAGE }} contentContainerStyle={{ paddingHorizontal: PAGE, gap: 8 }}>
        {RANGES.map((option) => (
          <Chip key={option.value} label={option.label} selected={range === option.value} onPress={() => setRange(option.value)} />
        ))}
      </ScrollView>

      <SwitchView index={RANGES.findIndex((option) => option.value === shownRange)}>
        {loading && !data ? (
          <View style={{ gap: 20 }} accessibilityLabel="Loading your feedback">
            <Skeleton height={94} rounded={18} />
            <SkeletonList count={2} lines={4} />
          </View>
        ) : !data ? (
          <Card padding={0}>
            <ErrorState title="We could not load your feedback" message={error || reply?.message} onRetry={retry} />
          </Card>
        ) : !data.enough || !data.summary ? (
          <Card padding={0}>
            <EmptyState
              icon="star"
              title="Not enough evaluations yet"
              message={`${
                data.count === 0 ? `No student has rated you in ${rangeText(data.range.from, data.range.to)}.` : `${data.count} of ${MIN_ANONYMOUS_REVIEWS} so far in ${rangeText(data.range.from, data.range.to)}.`
              } Your summary opens from ${MIN_ANONYMOUS_REVIEWS} students on, so nobody can be recognised. Try a longer time.`}
            />
          </Card>
        ) : (
          <View style={{ gap: 24, opacity: loading ? 0.6 : 1 }}>
            <ScoreCard summary={data.summary} />

            <Section title="Average by area">
              <Card>
                <HorizontalBars
                  max={5}
                  data={RATING_CRITERIA.map((criterion) => ({ label: criterion.label, value: data.summary?.averages[criterion.key] ?? 0 }))}
                  formatValue={(v) => (v ? v.toFixed(1) : "–")}
                  style={{ gap: 14 }}
                />
              </Card>
            </Section>

            {data.trend.length > 0 ? (
              <Section title="Month by month">
                <Card style={{ gap: 14 }}>
                  {data.trend.length === 1 ? (
                    <BarChart data={data.trend.map((p) => ({ label: axisMonth(p.period), value: Math.round(p.avgRating * 100) / 100 }))} formatValue={(v) => v.toFixed(1)} height={120} />
                  ) : (
                    <LineChart data={data.trend.map((p) => ({ label: axisMonth(p.period), value: p.avgRating }))} labelEvery={data.trend.length > 6 ? 2 : 1} />
                  )}
                  <View style={{ gap: 8 }}>
                    {[...data.trend].reverse().map((p) => (
                      <Row key={p.period} justify="space-between" gap={12}>
                        <T variant="small" color="muted" style={{ flex: 1 }}>
                          {formatMonthKey(p.period)}, {p.count} {p.count === 1 ? "evaluation" : "evaluations"}
                        </T>
                        <T variant="smallStrong">
                          {p.avgRating.toFixed(1)}, {p.recommendRate}% recommend
                        </T>
                      </Row>
                    ))}
                  </View>
                  <T variant="small" color="faint">
                    Months with fewer than {MIN_ANONYMOUS_REVIEWS} evaluations are left out.
                  </T>
                </Card>
              </Section>
            ) : null}

            <Section title="How the scores are spread">
              <Card>
                <HorizontalBars color={c.gold} data={[5, 4, 3, 2, 1].map((score) => ({ label: `${score}, ${SCALE_LABELS[score].toLowerCase()}`, value: data.distribution[score - 1] ?? 0 }))} />
              </Card>
            </Section>

            <Comments title="What students liked" items={data.comments.likeMost} />
            <Comments title="What could be better" items={data.comments.couldImprove} />
          </View>
        )}
      </SwitchView>

      <Banner tone="info" icon="lock" message="You see averages and comments, never who wrote them. Problems a student reports go to the academy, who may talk to you about them." />
    </Screen>
  );
}
