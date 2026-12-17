import React from "react";
import { Pressable, View } from "react-native";

import { formatDate, formatMonthKey } from "@/lib/format";
import { RATING_CRITERIA, academyPeriod, type FeedbackHistoryItem } from "@/lib/student-feedback";
import { useTheme } from "@/theme/ThemeContext";
import { radius } from "@/theme/palette";
import { Divider, Icon, IconChip, Row, StarRating, T } from "@/ui";

function Comment({ label, text, danger }: { label: string; text: string; danger?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <T variant="label" color={danger ? "danger" : "muted"}>
        {label}
      </T>
      <View style={{ padding: 10, borderRadius: radius.sm, backgroundColor: danger ? c.dangerSoft : c.surfaceAlt }}>
        <T variant="small" color={danger ? "danger" : "text"} selectable>
          {text}
        </T>
      </View>
    </View>
  );
}

/** One past evaluation in the history list; "View details" opens every score and written answer */
export function HistoryCard({ feedback, expanded, onToggle }: { feedback: FeedbackHistoryItem; expanded: boolean; onToggle: () => void }) {
  const { c } = useTheme();
  // Only an explicit "No" counts as not recommending (older evaluations have no answer)
  const recommends = feedback.recommend !== false;
  const month = feedback.period || academyPeriod(new Date(feedback.createdAt));
  const hasComments = !!(feedback.likeMost || feedback.couldImprove || feedback.issuesConcerns);

  return (
    <View style={{ padding: 14, borderRadius: radius.md, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, gap: 10 }}>
      <Row gap={10} align="flex-start">
        <IconChip icon="book-open" size={34} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <T variant="label" color="primary">
            {formatMonthKey(month)}
          </T>
          <T variant="bodyStrong" numberOfLines={2}>
            {feedback.course?.title || "Course removed"}
          </T>
          <Row gap={5}>
            <Icon name="user" size={12} color={c.textFaint} />
            <T variant="small" color="muted" numberOfLines={1} style={{ flex: 1 }}>
              {feedback.teacher?.fullName || "—"}
            </T>
          </Row>
        </View>
        <View style={{ alignItems: "flex-end", gap: 4 }}>
          <View accessibilityLabel={`Overall satisfaction ${feedback.rating} out of 5`}>
            <StarRating value={feedback.rating} size={14} readOnly />
          </View>
          <T variant="caption" color="faint">
            Sent {formatDate(feedback.createdAt)}
          </T>
        </View>
      </Row>

      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded }} hitSlop={6} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 40 }}>
        <T variant="smallStrong" color="primary">
          {expanded ? "Hide details" : "View details"}
        </T>
        <Icon name={expanded ? "chevron-up" : "chevron-down"} size={16} color={c.primaryText} />
      </Pressable>

      {expanded ? (
        <View style={{ gap: 12 }}>
          <Divider />
          <View style={{ padding: 10, borderRadius: radius.sm, backgroundColor: c.surfaceAlt, gap: 5 }}>
            {RATING_CRITERIA.map((criterion) => (
              <Row key={criterion.key} justify="space-between">
                <T variant="small" color="muted">
                  {criterion.label}
                </T>
                <T variant="smallStrong">{feedback[criterion.key] ?? "—"}/5</T>
              </Row>
            ))}
            <Divider style={{ marginVertical: 4 }} />
            <Row justify="space-between">
              <T variant="small" color="muted">
                Would recommend
              </T>
              <Row gap={5}>
                <Icon name={recommends ? "thumbs-up" : "thumbs-down"} size={13} color={recommends ? c.successText : c.dangerText} />
                <T variant="smallStrong" color={recommends ? "success" : "danger"}>
                  {recommends ? "Yes" : "No"}
                </T>
              </Row>
            </Row>
          </View>

          {hasComments ? (
            <>
              {feedback.likeMost ? <Comment label="Liked most" text={feedback.likeMost} /> : null}
              {feedback.couldImprove ? <Comment label="Could improve" text={feedback.couldImprove} /> : null}
              {feedback.issuesConcerns ? <Comment label="Reported issues" text={feedback.issuesConcerns} danger /> : null}
            </>
          ) : (
            <T variant="small" color="faint" style={{ fontStyle: "italic" }}>
              No written comments.
            </T>
          )}
        </View>
      ) : null}
    </View>
  );
}
