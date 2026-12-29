import React from "react";
import { View } from "react-native";

import { MONTH_SHORT } from "@/lib/format";
import { useFetch } from "@/lib/hooks";
import { Stars } from "@/screens/trial/parts";
import { formatDay, type TrialReviewsData } from "@/screens/trial/shared";
import { Card, EmptyState, ErrorState, ListGroup, Row, Screen, Section, Skeleton, SkeletonList, T } from "@/ui";

/** "2026-03" → "Mar 2026" */
function monthLabel(ym: string): string {
  const match = /^(\d{4})-(\d{2})/.exec(ym || "");
  if (!match) return "";
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? `${MONTH_SHORT[month - 1]} ${match[1]}` : "";
}

function Review({ rating, text, by, when }: { rating: number; text?: string; by: string; when: string }) {
  return (
    <View style={{ gap: 6, padding: 16 }}>
      <Row justify="space-between" gap={12}>
        <T variant="bodyStrong" style={{ flex: 1 }}>
          {by}
        </T>
        <Stars value={rating} />
      </Row>
      {text ? <T color="muted">{text}</T> : null}
      {when ? (
        <T variant="small" color="faint">
          {when}
        </T>
      ) : null}
    </View>
  );
}

/** What students and trial families say: the overall rating, the trial student's own reviews, and the rest */
export default function TrialReviewsScreen() {
  const { data, loading, refreshing, error, refresh, retry } = useFetch<TrialReviewsData>("/api/trial-portal/reviews");

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      {!data && loading ? (
        <>
          <Skeleton height={92} rounded={18} />
          <SkeletonList count={3} />
        </>
      ) : !data && error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : data ? (
        <>
          <Card padding={18}>
            <Row gap={16}>
              <T style={{ fontSize: 48, lineHeight: 56, fontWeight: "700" }}>{data.summary.count ? data.summary.average.toFixed(1) : "—"}</T>
              <View style={{ flex: 1, gap: 4 }}>
                <Stars value={data.summary.average} size={20} />
                <T variant="small" color="muted">
                  {data.summary.count ? `Average of ${data.summary.count.toLocaleString("en-US")} ratings from students and trial families` : "No ratings yet"}
                </T>
                {data.summary.recommendPercent !== null ? (
                  <T variant="small" color="muted">
                    {data.summary.recommendPercent}% of students would recommend us
                  </T>
                ) : null}
              </View>
            </Row>
          </Card>

          {data.mine.length > 0 ? (
            <Section title="Your reviews">
              <ListGroup inset={16}>
                {data.mine.map((review) => (
                  <Review key={review._id} rating={review.rating} text={review.comment} by={[review.course ? `${review.course} trial` : "Trial class", review.teacher ? `with ${review.teacher}` : ""].filter(Boolean).join(" ")} when={review.scheduledAt ? formatDay(review.scheduledAt) : ""} />
                ))}
              </ListGroup>
            </Section>
          ) : null}

          {data.items.length === 0 ? (
            <EmptyState compact icon="message-square" title="No reviews yet" message="Reviews from our students will appear here." />
          ) : (
            <Section title="From our learners">
              <ListGroup inset={16}>
                {data.items.map((review) => (
                  <Review key={review._id} rating={review.rating} text={review.text} by={review.kind === "trial" ? "Trial family" : "Student"} when={[review.course, monthLabel(review.at)].filter(Boolean).join(", ")} />
                ))}
              </ListGroup>
            </Section>
          )}
        </>
      ) : null}
    </Screen>
  );
}
