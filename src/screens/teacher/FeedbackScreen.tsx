import React, { useState } from "react";
import { View } from "react-native";

import { MONTH_SHORT, formatMonthKey } from "@/lib/format";
import { useFetch, useLoadedFor } from "@/lib/hooks";
import { CRITERIA_SHORT, MIN_ANONYMOUS_REVIEWS, RATING_CRITERIA, SCALE_LABELS, type FeedbackSummary, type TeacherFeedbackSummary } from "@/lib/student-feedback";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import {
  BarChart,
  Card,
  EmptyState,
  ErrorState,
  GradientCard,
  HorizontalBars,
  Icon,
  IconChip,
  LineChart,
  Row,
  Screen,
  Segmented,
  SkeletonTiles,
  SkeletonList,
  SwitchView,
  T,
  TileGrid,
  type IconName,
} from "@/ui";
import type { Tone } from "@/theme/palette";

/** GET /api/teacher-portal/feedback?range=3|6|12|all */
interface FeedbackReply {
  success?: boolean;
  message?: string;
  data?: TeacherFeedbackSummary;
}

type RangeId = "3" | "6" | "12" | "all";

const RANGES: { value: RangeId; label: string }[] = [
  { value: "3", label: "3 mo" },
  { value: "6", label: "6 mo" },
  { value: "12", label: "12 mo" },
  { value: "all", label: "All" },
];

/** "Oct 2026 – Dec 2026", one month, or "All time" (the website's wording, without the phone's date settings) */
function rangeText(from: string | null, to: string | null): string {
  if (!from && !to) return "All time";
  if (from && to && from === to) return formatMonthKey(from);
  if (from && to) return `${formatMonthKey(from)} – ${formatMonthKey(to)}`;
  return from ? `From ${formatMonthKey(from)}` : `Until ${formatMonthKey(to as string)}`;
}

/** "Dec 26": short enough for a chart axis */
function axisMonth(period: string): string {
  const [year, month] = period.split("-").map(Number);
  return year && month ? `${MONTH_SHORT[month - 1]} ${String(year).slice(2)}` : period;
}

function Kpi({ label, value, note, icon, tone }: { label: string; value: string; note: string; icon: IconName; tone: Tone }) {
  return (
    <Card padding={14} style={{ gap: 6, minHeight: 108 }}>
      <Row justify="space-between" align="flex-start">
        <T variant="label" color="muted" style={{ flex: 1 }} numberOfLines={2}>
          {label}
        </T>
        <IconChip icon={icon} tone={tone} size={30} />
      </Row>
      <T variant="h1" numberOfLines={1}>
        {value}
      </T>
      <T variant="caption" color="muted" numberOfLines={1}>
        {note}
      </T>
    </Card>
  );
}

function Kpis({ summary }: { summary: FeedbackSummary }) {
  const avg = summary.averages.rating;
  return (
    <TileGrid>
      <Kpi label="Evaluations" value={String(summary.count)} note={`${summary.students} students`} icon="bar-chart-2" tone="primary" />
      <Kpi label="Overall rating" value={avg === null ? "—" : avg.toFixed(2)} note={avg === null ? "No ratings yet" : `of 5 · ${SCALE_LABELS[Math.round(avg)]}`} icon="star" tone="warning" />
      <Kpi label="Would recommend" value={summary.recommendRate === null ? "—" : `${summary.recommendRate}%`} note="of evaluations" icon="thumbs-up" tone="success" />
      <Kpi label="Students reached" value={String(summary.students)} note="gave feedback" icon="users" tone="violet" />
    </TileGrid>
  );
}

function ChartCard({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <Card style={{ gap: 12 }}>
      <View>
        <T variant="title">{title}</T>
        <T variant="caption" color="muted">
          {note}
        </T>
      </View>
      {children}
    </Card>
  );
}

function CommentList({ title, icon, tone, items }: { title: string; icon: IconName; tone: Tone; items: string[] }) {
  const { c } = useTheme();
  return (
    <Card padding={0}>
      <Row gap={10} style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: c.border }}>
        <IconChip icon={icon} tone={tone} size={32} />
        <T variant="title" style={{ flex: 1 }}>
          {title}
        </T>
        <T variant="smallStrong" color="muted">
          {items.length}
        </T>
      </Row>
      {items.length === 0 ? (
        <T variant="small" color="muted" center style={{ paddingVertical: 24, paddingHorizontal: 14 }}>
          No written comments in this period.
        </T>
      ) : (
        <View style={{ padding: 12, gap: 8 }}>
          {items.map((text, i) => (
            <View key={`${i}-${text.slice(0, 20)}`} style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, backgroundColor: c.surfaceAlt }}>
              <T variant="body" selectable>
                “{text}”
              </T>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

/** The teacher's own student-feedback summary: averages, trend and anonymous comments. The phone version of /teacher/feedback. */
export default function TeacherFeedbackScreen() {
  const { c } = useTheme();
  const [range, setRange] = useState<RangeId>("6");
  const { data: reply, loading, refreshing, error, refresh, retry } = useFetch<FeedbackReply>("/api/teacher-portal/feedback", { range });
  const data = reply?.success ? (reply.data ?? null) : null;
  // The numbers of the period left behind stay, dimmed, until the new ones arrive
  const shownRange = useLoadedFor(reply, range);

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <GradientCard gradient="navyDeep" padding={18}>
        <Row gap={14}>
          <View style={{ width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(37,99,235,0.3)", borderWidth: 1, borderColor: "rgba(96,165,250,0.2)" }}>
            <Icon name="heart" size={22} color="#93c5fd" />
          </View>
          <View style={{ flex: 1 }}>
            <T variant="h2" color="onDark">
              Student Feedback
            </T>
            <T variant="small" color="onDarkMuted">
              What your students say about your classes, every month
            </T>
          </View>
        </Row>
      </GradientCard>

      <Segmented value={range} onChange={setRange} options={RANGES} />

      <Row gap={8} align="flex-start" style={{ padding: 12, borderRadius: radius.md, backgroundColor: c.successSoft }}>
        <Icon name="lock" size={13} color={c.successText} style={{ marginTop: 2 }} />
        <T variant="caption" color="success" style={{ flex: 1, lineHeight: 16 }}>
          This summary is anonymous: you see averages and comments, never who wrote them. It appears once at least {MIN_ANONYMOUS_REVIEWS} students have rated you in the chosen
          period. Problems students report go to the academy management, who may talk to you about them.
        </T>
      </Row>

      <SwitchView index={RANGES.findIndex((option) => option.value === shownRange)}>
        {loading && !data ? (
          <View style={{ gap: 12 }} accessibilityLabel="Loading your feedback">
            <SkeletonTiles count={4} />
            <SkeletonList count={2} lines={4} />
          </View>
        ) : !data ? (
          <Card padding={0}>
            <ErrorState title="We could not load your feedback" message={error || reply?.message || "Please check your connection and try again."} onRetry={retry} />
          </Card>
        ) : !data.enough || !data.summary ? (
          <Card>
            <EmptyState
              icon="heart"
              title="Not enough evaluations yet"
              message={`${
                data.count === 0
                  ? `No student has rated you in ${rangeText(data.range.from, data.range.to)} yet.`
                  : `${data.count} of ${MIN_ANONYMOUS_REVIEWS} evaluations so far in ${rangeText(data.range.from, data.range.to)}.`
              } Your summary appears once ${MIN_ANONYMOUS_REVIEWS} or more students have rated you, so their answers stay anonymous. Try a longer period above.`}
            />
          </Card>
        ) : (
          <View style={{ gap: 14, opacity: loading ? 0.6 : 1 }}>
            <Kpis summary={data.summary} />

            <ChartCard title="Overall rating by month" note="Average overall score (1–5)">
              {data.trend.length === 0 ? (
                <T variant="small" color="muted" center style={{ paddingVertical: 16 }}>
                  No month had {MIN_ANONYMOUS_REVIEWS} or more evaluations yet.
                </T>
              ) : data.trend.length === 1 ? (
                <BarChart data={data.trend.map((p) => ({ label: axisMonth(p.period), value: Math.round(p.avgRating * 100) / 100 }))} formatValue={(v) => v.toFixed(2)} height={120} />
              ) : (
                <LineChart data={data.trend.map((p) => ({ label: axisMonth(p.period), value: p.avgRating }))} labelEvery={data.trend.length > 6 ? 2 : 1} />
              )}
              {data.trend.length > 0 ? (
                <View style={{ gap: 4 }}>
                  {data.trend
                    .slice()
                    .reverse()
                    .map((p) => (
                      <Row key={p.period} justify="space-between">
                        <T variant="caption" color="muted">
                          {formatMonthKey(p.period)}
                        </T>
                        <T variant="caption" weight="700">
                          {p.avgRating.toFixed(2)} / 5 · {p.count} evaluations · {p.recommendRate}% recommend
                        </T>
                      </Row>
                    ))}
                </View>
              ) : null}
            </ChartCard>

            <ChartCard title="Average by area" note="Out of 5">
              <HorizontalBars
                max={5}
                data={RATING_CRITERIA.map((criterion) => ({ label: criterion.key === "rating" ? criterion.label : CRITERIA_SHORT[criterion.key], value: data.summary?.averages[criterion.key] ?? 0 }))}
                formatValue={(v) => v.toFixed(2)}
              />
            </ChartCard>

            <ChartCard title="Score spread" note="Evaluations per overall score">
              <HorizontalBars
                color={c.warning}
                data={[5, 4, 3, 2, 1].map((score) => ({ label: `${score}★  ${SCALE_LABELS[score]}`, value: data.distribution[score - 1] ?? 0 }))}
              />
            </ChartCard>

            <T variant="caption" color="muted">
              Covers {rangeText(data.range.from, data.range.to)}. Months with fewer than {MIN_ANONYMOUS_REVIEWS} evaluations are left out of the monthly chart.
            </T>

            <CommentList title="What students liked most" icon="thumbs-up" tone="success" items={data.comments.likeMost} />
            <CommentList title="What could be improved" icon="zap" tone="warning" items={data.comments.couldImprove} />
          </View>
        )}
      </SwitchView>
    </Screen>
  );
}
