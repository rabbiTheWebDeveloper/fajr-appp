import React from "react";
import { View } from "react-native";

import { formatDate, formatMonthKey } from "@/lib/format";
import { RATING_CRITERIA, academyPeriod, type FeedbackHistoryItem } from "@/lib/student-feedback";
import { useTheme } from "@/theme/ThemeContext";
import { Icon, KeyValue, ListItem, Row, StarRating, T } from "@/ui";

function Comment({ label, text }: { label: string; text: string }) {
  return (
    <View style={{ gap: 2 }}>
      <T variant="smallStrong" color="muted">
        {label}
      </T>
      <T selectable>{text}</T>
    </View>
  );
}

/** One past evaluation; a tap opens every score and written answer */
export function HistoryCard({ feedback, expanded, onToggle }: { feedback: FeedbackHistoryItem; expanded: boolean; onToggle: () => void }) {
  const { c } = useTheme();
  // Only an explicit "No" counts as not recommending (older evaluations have no answer)
  const recommends = feedback.recommend !== false;
  const month = feedback.period || academyPeriod(new Date(feedback.createdAt));

  return (
    <View>
      <ListItem
        title={formatMonthKey(month)}
        subtitle={`${feedback.course?.title || "Course removed"}, ${feedback.teacher?.fullName || "teacher"}`}
        onPress={onToggle}
        accessibilityLabel={`${formatMonthKey(month)}, overall ${feedback.rating} out of 5. ${expanded ? "Hide" : "Show"} details`}
        right={
          <Row gap={8}>
            <StarRating value={feedback.rating} size={15} readOnly />
            <Icon name={expanded ? "chevron-up" : "chevron-down"} size={16} color={c.textFaint} />
          </Row>
        }
      />
      {expanded ? (
        <View style={{ gap: 14, paddingHorizontal: 16, paddingBottom: 16 }}>
          <View>
            {RATING_CRITERIA.map((criterion) => (
              <KeyValue key={criterion.key} label={criterion.label} value={`${feedback[criterion.key] ?? "—"} of 5`} style={{ paddingVertical: 4 }} />
            ))}
            <KeyValue label="Would recommend" value={recommends ? "Yes" : "No"} valueColor={recommends ? "success" : "danger"} style={{ paddingVertical: 4 }} />
            <KeyValue label="Sent" value={formatDate(feedback.createdAt)} style={{ paddingVertical: 4 }} />
          </View>
          {feedback.likeMost ? <Comment label="Liked most" text={feedback.likeMost} /> : null}
          {feedback.couldImprove ? <Comment label="Could improve" text={feedback.couldImprove} /> : null}
          {feedback.issuesConcerns ? <Comment label="Reported to management" text={feedback.issuesConcerns} /> : null}
        </View>
      ) : null}
    </View>
  );
}
