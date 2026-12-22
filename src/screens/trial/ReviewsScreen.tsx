import React from "react";
import { View } from "react-native";

import { MONTH_SHORT } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import { Stars } from "@/screens/trial/parts";
import { formatDay, type TrialReviewsData } from "@/screens/trial/shared";
import { useTheme } from "@/theme/ThemeContext";
import { Card, EmptyState, ErrorState, GradientCard, Icon, Row, Screen, SectionHeader, SkeletonList, SkeletonTiles, T } from "@/ui";

/** "2026-03" → "Mar 2026" */
function monthLabel(ym: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(ym || "");
  if (!match) return "";
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? `${MONTH_SHORT[month - 1]} ${match[1]}` : "";
}

/** What students and trial families say: the overall rating, the trial student's own reviews, and the rest */
export default function TrialReviewsScreen() {
  const { c } = useTheme();
  const { data, loading, refreshing, error, refresh, retry } = useFetch<TrialReviewsData>("/api/trial-portal/reviews");

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <View style={{ gap: 4 }}>
        <T variant="h1">Reviews</T>
        <T variant="small" color="muted">
          What our students and trial families say about learning at Fajr Academy.
        </T>
      </View>

      {!data && loading ? (
        <>
          <SkeletonTiles count={2} />
          <SkeletonList count={3} />
        </>
      ) : !data && error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : data ? (
        <>
          <GradientCard gradient="amber" padding={18}>
            <Row gap={16}>
              <T style={{ color: "#ffffff", fontSize: 46, lineHeight: 52, fontWeight: "900" }}>{data.summary.count ? data.summary.average.toFixed(1) : "—"}</T>
              <View style={{ flex: 1, gap: 4 }}>
                <Stars value={data.summary.average} size={16} />
                <T variant="small" color="onDark">
                  {data.summary.count ? `Average of ${data.summary.count.toLocaleString("en-US")} ratings from students and trial families` : "No ratings yet"}
                </T>
              </View>
            </Row>
          </GradientCard>
          <GradientCard gradient="emerald" padding={16}>
            <Row gap={12}>
              <Icon name="thumbs-up" size={30} color="#ffffff" />
              <View style={{ flex: 1 }}>
                <T style={{ color: "#ffffff", fontSize: 28, lineHeight: 34, fontWeight: "800" }}>{data.summary.recommendPercent !== null ? `${data.summary.recommendPercent}%` : "—"}</T>
                <T variant="caption" color="onDark">
                  of students would recommend us
                </T>
              </View>
            </Row>
          </GradientCard>

          {data.mine.length > 0 ? (
            <View style={{ gap: 10 }}>
              <SectionHeader title="Your reviews" />
              {data.mine.map((review) => (
                <Card key={review._id} tone="warning">
                  <View style={{ gap: 8 }}>
                    <Row justify="space-between" gap={8}>
                      <Stars value={review.rating} />
                      {review.scheduledAt ? (
                        <T variant="caption" color="muted">
                          {formatDay(review.scheduledAt)}
                        </T>
                      ) : null}
                    </Row>
                    {review.comment ? <T variant="body">{review.comment}</T> : null}
                    <T variant="caption" color="muted">
                      Trial{review.teacher ? ` with ${review.teacher}` : ""}
                      {review.course ? ` · ${review.course}` : ""}
                    </T>
                  </View>
                </Card>
              ))}
            </View>
          ) : null}

          <View style={{ gap: 10 }}>
            <SectionHeader title="From our learners" />
            {data.items.length === 0 ? (
              <Card>
                <EmptyState compact icon="message-square" title="No reviews yet" message="Reviews from our students will appear here." />
              </Card>
            ) : (
              data.items.map((review) => (
                <Card key={review._id}>
                  <View style={{ gap: 8 }}>
                    <Icon name="message-circle" size={18} color={c.gold} />
                    <T variant="body">{review.text}</T>
                    <Row justify="space-between" gap={8} wrap style={{ borderTopWidth: 1, borderTopColor: c.border, paddingTop: 10 }}>
                      <Row gap={5}>
                        <Icon name="star" size={13} color={c.warning} />
                        <T variant="smallStrong">{review.rating}/5</T>
                        <T variant="caption" color="muted">
                          · {review.kind === "trial" ? "Trial family" : "Student"}
                        </T>
                      </Row>
                      <T variant="caption" color="muted" style={{ flexShrink: 1 }}>
                        {[review.course, monthLabel(review.at)].filter(Boolean).join(" · ")}
                      </T>
                    </Row>
                  </View>
                </Card>
              ))
            )}
          </View>
        </>
      ) : null}
    </Screen>
  );
}
